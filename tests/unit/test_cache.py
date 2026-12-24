import pytest

from app.cache import Cache, InMemoryCache


#! CACHE TEST (in memory)

##SECTION - Cache is abstract, so you can't create it directly
def test_cache_is_abstract():

    with pytest.raises(TypeError):
        Cache()


##SECTION - what we set is what we get back
def test_set_then_get_returns_value():
    cache = InMemoryCache()

    cache.set("shows:10:0", [{"slug": "naruto"}], 60)

    assert cache.get("shows:10:0") == [{"slug": "naruto"}]


##SECTION - a key we never set gives None, not an error
def test_get_missing_key_returns_none():
    cache = InMemoryCache()

    assert cache.get("nope") is None


##SECTION - a value is there until its time is up, then it's gone
def test_value_expires_after_ttl(monkeypatch):
    cache = InMemoryCache()

    # a fake clock, so the test can jump forward in time without sleeping
    clock = {"now": 1000}

    def fake_time():
        return clock["now"]

    monkeypatch.setattr("app.cache.time.time", fake_time)

    cache.set("shows:10:0", "value", 60)

    clock["now"] = 1059
    assert cache.get("shows:10:0") == "value"

    clock["now"] = 1060
    assert cache.get("shows:10:0") is None


##SECTION - delete removes the key
def test_delete_removes_key():
    cache = InMemoryCache()
    cache.set("shows:10:0", "value", 60)

    cache.delete("shows:10:0")

    assert cache.get("shows:10:0") is None


##SECTION - deleting a key that isn't there does not raise
def test_delete_missing_key_does_not_raise():
    cache = InMemoryCache()

    cache.delete("nope")

    assert cache.get("nope") is None


##SECTION - delete_prefix removes only the keys that start with the prefix
def test_delete_prefix_removes_only_matching_keys():
    cache = InMemoryCache()
    cache.set("shows:10:0", "first", 60)
    cache.set("shows:10:10", "second", 60)
    cache.set("clips:naruto:10:0", "third", 60)

    cache.delete_prefix("shows:")

    for key in ["shows:10:0", "shows:10:10"]:
        assert cache.get(key) is None

    assert cache.get("clips:naruto:10:0") == "third"
