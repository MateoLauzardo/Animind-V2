import os
import threading
import time

import pytest
import redis

from app.upload_counter import PAUSE_SECONDS, InMemoryUploadCounter, RedisUploadCounter


# nothing listens on port 1, so every command fails to connect
CLOSED_URL = "redis://127.0.0.1:1/0"


##SECTION - some of these tests need a REAL Redis, so skip them if REDIS_URL isn't set
needs_redis = pytest.mark.skipif(
    not os.getenv("REDIS_URL"),
    reason="REDIS_URL is not set, so there is no Redis to test against",
)


##SECTION - a fake clock, so tests can jump forward in time without sleeping
@pytest.fixture
def clock(monkeypatch):
    fake_clock = {"now": 1000}

    def fake_monotonic():
        return fake_clock["now"]

    monkeypatch.setattr("app.upload_counter.time.monotonic", fake_monotonic)

    return fake_clock


##SECTION - gives the test an empty REAL Redis database to work in
#NOTE - flushdb wipes the database in REDIS_URL, so point it at a TEST database (like /1)
@pytest.fixture
def real_client():
    client = redis.Redis.from_url(os.getenv("REDIS_URL"))
    client.flushdb()
    return client


# 50 uploads from one address at the same moment, returns every count that came back
def add_50_at_once(counter):
    counts = []

    def upload():
        count, seconds_left = counter.add("1.1.1.1", 3600)
        counts.append(count)

    threads = []
    for _ in range(50):
        threads.append(threading.Thread(target=upload))

    for t in threads:
        t.start()
    for t in threads:
        t.join()

    return counts



#! IN MEMORY COUNTER TEST

##SECTION - counts up, and says how long until it starts again
def test_add_counts_up(clock):
    counter = InMemoryUploadCounter()

    assert counter.add("1.1.1.1", 3600) == (1, 3600)

    clock["now"] += 600
    assert counter.add("1.1.1.1", 3600) == (2, 3000)


##SECTION - every address has its own count
def test_addresses_are_counted_separately(clock):
    counter = InMemoryUploadCounter()
    counter.add("1.1.1.1", 3600)
    counter.add("1.1.1.1", 3600)

    assert counter.add("2.2.2.2", 3600) == (1, 3600)


##SECTION - the count starts again when the period is over, not one second earlier
def test_count_starts_again_after_period(clock):
    counter = InMemoryUploadCounter()
    counter.add("1.1.1.1", 3600)

    clock["now"] += 3599
    assert counter.add("1.1.1.1", 3600) == (2, 1)

    clock["now"] += 1
    assert counter.add("1.1.1.1", 3600) == (1, 3600)


##SECTION - 50 uploads at the same moment are all counted
def test_in_memory_counter_is_thread_safe():

    assert sorted(add_50_at_once(InMemoryUploadCounter())) == list(range(1, 51))



#! REDIS IS DOWN TEST (no Redis needed)

##SECTION - it doesn't raise, and 0 means nobody is over the limit
def test_redis_down_counts_nothing(clock):
    counter = RedisUploadCounter(CLOSED_URL)

    assert counter.add("1.1.1.1", 3600) == (0, 0)


##SECTION - after a failure it leaves Redis alone, and tries again when the pause is over
# only a real try is logged, so the number of warnings is the number of tries
def test_redis_down_pauses(clock, caplog):
    counter = RedisUploadCounter(CLOSED_URL)

    for turn in range(3):
        counter.add("1.1.1.1", 3600)
    assert len(caplog.records) == 1

    clock["now"] += PAUSE_SECONDS
    counter.add("1.1.1.1", 3600)
    assert len(caplog.records) == 2



#! REDIS COUNTER TEST (real Redis)

##SECTION - counts up for each address, and Redis knows when to delete the count
@needs_redis
def test_redis_counts_each_address(real_client):
    counter = RedisUploadCounter(os.getenv("REDIS_URL"))

    first, seconds_left = counter.add("1.1.1.1", 3600)
    second, seconds_left = counter.add("1.1.1.1", 3600)
    other, other_seconds_left = counter.add("2.2.2.2", 3600)

    assert first == 1
    assert second == 2
    assert other == 1

    # a little time may have passed, so it can be just under an hour
    assert 3590 <= seconds_left <= 3600


##SECTION - a later upload doesn't move the end of the period
@needs_redis
def test_redis_later_upload_keeps_end_time(real_client):
    counter = RedisUploadCounter(os.getenv("REDIS_URL"))
    counter.add("1.1.1.1", 3600)

    # act like most of the hour has passed
    real_client.expire("uploads:1.1.1.1", 100)
    count, seconds_left = counter.add("1.1.1.1", 3600)

    assert count == 2
    assert seconds_left <= 100


##SECTION - the count starts again when the period is over
@needs_redis
def test_redis_count_starts_again(real_client):
    counter = RedisUploadCounter(os.getenv("REDIS_URL"))
    counter.add("1.1.1.1", 1)

    # Redis has its own clock, so here we really have to wait
    time.sleep(1.2)

    count, seconds_left = counter.add("1.1.1.1", 1)
    assert count == 1


##SECTION - 50 uploads at the same moment are all counted
@needs_redis
def test_redis_counter_is_safe_with_50_at_once(real_client):
    counter = RedisUploadCounter(os.getenv("REDIS_URL"))

    assert sorted(add_50_at_once(counter)) == list(range(1, 51))
