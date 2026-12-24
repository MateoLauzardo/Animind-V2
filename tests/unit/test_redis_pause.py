import os

import pytest
import redis

from app.cache import PAUSE_SECONDS, RedisCache


# nothing listens on port 1, so every command fails to connect
CLOSED_URL = "redis://127.0.0.1:1/0"


##SECTION - some of these tests need a REAL Redis, so skip them if REDIS_URL isn't set
needs_redis = pytest.mark.skipif(
    not os.getenv("REDIS_URL"),
    reason="REDIS_URL is not set, so there is no Redis to test against",
)


##SECTION - wraps a real Redis client and counts how many times it is used
class CountingClient:

    def __init__(self, client):
        self.client = client
        self.attempts = 0

    def get(self, key):
        self.attempts += 1
        return self.client.get(key)

    def set(self, key, value, ex=None):
        self.attempts += 1
        return self.client.set(key, value, ex=ex)

    def delete(self, key):
        self.attempts += 1
        return self.client.delete(key)

    def scan_iter(self, match=None):
        self.attempts += 1
        return self.client.scan_iter(match=match)


##SECTION - a fake clock, so tests can jump forward in time without sleeping
@pytest.fixture
def clock(monkeypatch):
    fake_clock = {"now": 1000}

    def fake_monotonic():
        return fake_clock["now"]

    monkeypatch.setattr("app.cache.time.monotonic", fake_monotonic)

    return fake_clock


##SECTION - a cache whose Redis is down, with a client that counts the attempts
@pytest.fixture
def broken_cache(clock):
    cache = RedisCache(CLOSED_URL)
    cache.client = CountingClient(cache.client)
    return cache


##SECTION - gives the test an empty REAL Redis database to work in
#NOTE - flushdb wipes the database in REDIS_URL, so point it at a TEST database (like /1)
@pytest.fixture
def real_client():
    client = redis.Redis.from_url(os.getenv("REDIS_URL"))
    client.flushdb()
    return client



#! PAUSE TEST (no Redis needed)

##SECTION - after one failure, no other call tries to connect
def test_calls_during_pause_do_not_connect(broken_cache):

    assert broken_cache.get("shows:10:0") is None
    assert broken_cache.client.attempts == 1

    assert broken_cache.get("shows:10:0") is None
    broken_cache.set("shows:10:0", "value", 60)
    broken_cache.delete("shows:10:0")
    broken_cache.delete_prefix("shows:")

    # still 1, so none of those four calls touched Redis
    assert broken_cache.client.attempts == 1


##SECTION - when the pause is over it tries again, and if that fails it pauses again
def test_tries_again_after_pause(broken_cache, clock):
    broken_cache.get("shows:10:0")

    # one second before the end: still paused
    clock["now"] += PAUSE_SECONDS - 1
    broken_cache.get("shows:10:0")
    assert broken_cache.client.attempts == 1

    # now the pause is over, so the first call tries and the second one is paused again
    clock["now"] += 1
    broken_cache.get("shows:10:0")
    broken_cache.get("shows:10:0")
    assert broken_cache.client.attempts == 2


##SECTION - every method can start the pause, not only get
def test_every_method_starts_the_pause(broken_cache, clock):

    broken_cache.set("shows:10:0", "value", 60)
    broken_cache.get("shows:10:0")
    assert broken_cache.client.attempts == 1

    clock["now"] += PAUSE_SECONDS
    broken_cache.delete("shows:10:0")
    broken_cache.get("shows:10:0")
    assert broken_cache.client.attempts == 2

    # a new cache, because this one would first retry the delete above
    other_cache = RedisCache(CLOSED_URL)
    other_cache.client = CountingClient(other_cache.client)
    other_cache.delete_prefix("shows:")
    other_cache.get("shows:10:0")
    assert other_cache.client.attempts == 1


##SECTION - only the start of the pause is logged, not every skipped call
# caplog is a pytest fixture that collects the log messages
def test_skipped_calls_are_not_logged(broken_cache, caplog):

    for turn in range(5):
        broken_cache.get("shows:10:0")

    assert len(caplog.records) == 1
    assert "skipping the cache" in caplog.records[0].getMessage()



#! MISSED DELETES TEST (real Redis)

##SECTION - a delete_prefix skipped during the pause is done when Redis comes back
@needs_redis
def test_skipped_delete_prefix_is_replayed(real_client, clock):
    cache = RedisCache(os.getenv("REDIS_URL"))
    cache.set("shows:10:0", "old", 60)
    cache.set("clips:naruto:10:0", "keep", 60)

    # make the cache think Redis just failed
    cache.paused_until = clock["now"] + PAUSE_SECONDS
    cache.delete_prefix("shows:")

    # it was really skipped, the old value is still in Redis
    assert real_client.get("shows:10:0") is not None

    clock["now"] += PAUSE_SECONDS

    assert cache.get("shows:10:0") is None
    assert cache.get("clips:naruto:10:0") == "keep"


##SECTION - same thing for deleting one key
@needs_redis
def test_skipped_delete_is_replayed(real_client, clock):
    cache = RedisCache(os.getenv("REDIS_URL"))
    cache.set("shows:10:0", "old", 60)

    cache.paused_until = clock["now"] + PAUSE_SECONDS
    cache.delete("shows:10:0")
    clock["now"] += PAUSE_SECONDS

    assert cache.get("shows:10:0") is None


##SECTION - a delete that FAILED is remembered too, even if trying it again also fails
@needs_redis
def test_failed_delete_prefix_is_replayed(real_client, broken_cache, clock):
    real_client.set("shows:10:0", '"old"', ex=60)

    # fails, then fails again after the pause
    broken_cache.delete_prefix("shows:")
    clock["now"] += PAUSE_SECONDS
    broken_cache.get("shows:10:0")
    assert broken_cache.client.attempts == 2

    # Redis comes back: swap the broken client for a working one
    broken_cache.client = real_client
    clock["now"] += PAUSE_SECONDS

    assert broken_cache.get("shows:10:0") is None


##SECTION - missed deletes run BEFORE a set, so they don't delete the new value
@needs_redis
def test_missed_deletes_run_before_set(real_client, clock):
    cache = RedisCache(os.getenv("REDIS_URL"))
    cache.set("shows:10:0", "old", 60)

    cache.paused_until = clock["now"] + PAUSE_SECONDS
    cache.delete_prefix("shows:")
    clock["now"] += PAUSE_SECONDS

    cache.set("shows:10:10", "new", 60)

    assert cache.get("shows:10:0") is None
    assert cache.get("shows:10:10") == "new"


##SECTION - when Redis comes back it is logged once
@needs_redis
def test_redis_back_is_logged_once(real_client, clock, caplog):
    cache = RedisCache(os.getenv("REDIS_URL"))
    cache.paused_until = clock["now"] + PAUSE_SECONDS
    clock["now"] += PAUSE_SECONDS

    for turn in range(3):
        cache.get("shows:10:0")

    assert len(caplog.records) == 1
    assert "Redis is back" in caplog.records[0].getMessage()
