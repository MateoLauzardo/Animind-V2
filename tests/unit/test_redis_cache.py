import os
import time

import pytest
import redis

from app.cache import RedisCache


##SECTION - most of these tests need a REAL Redis, so skip them if REDIS_URL isn't set
# we put this on each test (not on the whole file) because the fail-open test must always run
needs_redis = pytest.mark.skipif(
    not os.getenv("REDIS_URL"),
    reason="REDIS_URL is not set, so there is no Redis to test against",
)


##SECTION - gives every test an empty Redis database to work in
#NOTE - flushdb wipes the database in REDIS_URL, so point it at a TEST database (like /1)
@pytest.fixture
def cache():
    url = os.getenv("REDIS_URL")

    client = redis.Redis.from_url(url)
    client.flushdb()

    return RedisCache(url)



#! REDIS CACHE TEST (real Redis)

##SECTION - a list of dicts comes back equal, even after being turned into JSON and back
@needs_redis
def test_set_then_get_returns_equal_list(cache):
    shows = [
        {"id": 1, "slug": "naruto", "title": "Naruto", "thumbnail_key": None},
        {"id": 2, "slug": "jjk", "title": "Jujutsu Kaisen", "thumbnail_key": "thumbs/jjk.jpg"},
    ]

    cache.set("shows:10:0", shows, 60)

    assert cache.get("shows:10:0") == shows


##SECTION - a key we never set gives None
@needs_redis
def test_get_missing_key_returns_none(cache):

    assert cache.get("nope") is None


##SECTION - Redis removes the value once its time is up
@needs_redis
def test_value_expires_after_ttl(cache):

    cache.set("shows:10:0", "value", 1)
    assert cache.get("shows:10:0") == "value"

    # Redis has its own clock, so here we really have to wait
    time.sleep(1.2)

    assert cache.get("shows:10:0") is None


##SECTION - delete removes the key
@needs_redis
def test_delete_removes_key(cache):
    cache.set("shows:10:0", "value", 60)

    cache.delete("shows:10:0")

    assert cache.get("shows:10:0") is None


##SECTION - delete_prefix removes only the keys that start with the prefix
@needs_redis
def test_delete_prefix_removes_only_matching_keys(cache):
    cache.set("shows:10:0", "first", 60)
    cache.set("shows:10:10", "second", 60)
    cache.set("clips:naruto:10:0", "third", 60)

    cache.delete_prefix("shows:")

    for key in ["shows:10:0", "shows:10:10"]:
        assert cache.get(key) is None

    assert cache.get("clips:naruto:10:0") == "third"



#! FAIL OPEN TEST (no Redis needed, always runs)

##SECTION - when Redis is down, get gives None and nothing raises
def test_redis_down_does_not_raise():

    # nothing listens on port 1, so every command fails to connect
    cache = RedisCache("redis://localhost:1/0")

    assert cache.get("shows:10:0") is None

    cache.set("shows:10:0", "value", 60)
    cache.delete("shows:10:0")
    cache.delete_prefix("shows:")
