import json
import logging
import threading
import time
from abc import ABC, abstractmethod

import redis
from redis.backoff import NoBackoff
from redis.retry import Retry


# used to write a warning when Redis has a problem
logger = logging.getLogger(__name__)

# how long we leave Redis alone after it fails
PAUSE_SECONDS = 30



##!SECTION - short-lived copies of answers we already worked out. In the real app they live in Redis.
# The in-memory version is the fake used for tests.

class Cache(ABC):

    # returns the stored value, or None if there is nothing there
    @abstractmethod
    def get(self, key):
        pass

    # keeps the value for ttl_seconds, after that it counts as gone
    @abstractmethod
    def set(self, key, value, ttl_seconds):
        pass

    @abstractmethod
    def delete(self, key):
        pass

    # deletes every key that starts with prefix
    @abstractmethod
    def delete_prefix(self, prefix):
        pass



# this is the fake / in memory version
class InMemoryCache(Cache):


    def __init__(self):
        self.hashmap = {} # key -> {"value": ..., "expires_at": ...}


    def get(self, key):

        if key not in self.hashmap:
            return None

        entry = self.hashmap[key]

        # too old, so throw it away and act like it was never there
        if time.time() >= entry["expires_at"]:
            del self.hashmap[key]
            return None

        return entry["value"]


    def set(self, key, value, ttl_seconds):

        self.hashmap[key] = {
            "value": value,
            "expires_at": time.time() + ttl_seconds
        }


    # deleting a key that isn't there is fine, the result is the same: it's gone
    def delete(self, key):

        if key in self.hashmap:
            del self.hashmap[key]


    def delete_prefix(self, prefix):

        # collect the keys first, because a dict can't change while we loop over it
        keys_to_delete = []

        for key in self.hashmap:
            if key.startswith(prefix):
                keys_to_delete.append(key)

        for key in keys_to_delete:
            del self.hashmap[key]



##SECTION - the real version, it talks to a Redis server
#NOTE - FAIL OPEN: the cache only makes things faster, so if Redis is down we log a warning
# and carry on as if the key wasn't there. A Redis problem must never break a request.
#NOTE - CIRCUIT BREAKER: finding out that Redis is down can take seconds. So after one failure
# we leave Redis alone for PAUSE_SECONDS, instead of making every request wait to find out again.
class RedisCache(Cache):


    def __init__(self, url):

        # from_url does not connect yet, the first real command does
        # the timeouts (in seconds) stop a dead Redis from hanging a request
        # no retries, because by default the library waits and tries again several times
        self.client = redis.Redis.from_url(
            url,
            socket_connect_timeout=1,
            socket_timeout=1,
            retry=Retry(NoBackoff(), 0),
        )

        # when the pause ends, or None if we are not paused
        self.paused_until = None

        # deletes that didn't happen because Redis was down, we do them when it comes back
        self.missed_keys = set()
        self.missed_prefixes = set()

        # one thread at a time, so when the pause ends only ONE request tests Redis
        # and nobody can read old data while the missed deletes are still being done
        self.lock = threading.Lock()


    def get(self, key):

        with self.lock:

            if not self.is_ready():
                return None

            try:
                text = self.client.get(key)
            except redis.exceptions.RedisError as error:
                self.start_pause(error)
                return None

            self.end_pause()

        if text is None:
            return None

        # Redis stores text, so turn the JSON back into lists and dicts
        return json.loads(text)


    def set(self, key, value, ttl_seconds):

        text = json.dumps(value)

        with self.lock:

            if not self.is_ready():
                return

            try:
                # ex = how many seconds until Redis deletes the key by itself
                self.client.set(key, text, ex=ttl_seconds)
            except redis.exceptions.RedisError as error:
                self.start_pause(error)
                return

            self.end_pause()


    def delete(self, key):

        with self.lock:

            # write it down first, it's only crossed off once Redis has really done it
            self.missed_keys.add(key)

            # is_ready does every delete that is written down, including this one
            if self.is_ready():
                self.end_pause()


    def delete_prefix(self, prefix):

        with self.lock:

            # same idea as delete
            self.missed_prefixes.add(prefix)

            if self.is_ready():
                self.end_pause()


    ##SECTION - helpers for the pause, only called while holding the lock

    # True if we may use Redis now. It does the missed deletes first,
    # so old data is gone before anybody can read it
    def is_ready(self):

        # still paused, so don't even try to connect
        if self.paused_until is not None and time.monotonic() < self.paused_until:
            return False

        try:
            self.do_missed_deletes()
        except redis.exceptions.RedisError as error:
            self.start_pause(error)
            return False

        return True


    # each one is crossed off AFTER it worked, so if Redis fails halfway the rest is still remembered
    def do_missed_deletes(self):

        # loop over a copy, because a set can't change while we loop over it
        for key in list(self.missed_keys):
            self.client.delete(key)
            self.missed_keys.remove(key)

        for prefix in list(self.missed_prefixes):

            # scan_iter walks through the matching keys bit by bit, so it doesn't block Redis
            for key in self.client.scan_iter(match=prefix + "*"):
                self.client.delete(key)

            self.missed_prefixes.remove(prefix)


    # monotonic is a clock that only goes forward, so changing the computer's time can't break the pause
    def start_pause(self, error):
        self.paused_until = time.monotonic() + PAUSE_SECONDS
        logger.warning("Redis failed, skipping the cache for %s seconds: %s", PAUSE_SECONDS, error)


    # called after Redis worked. Most of the time we weren't paused, so there is nothing to do
    def end_pause(self):

        if self.paused_until is not None:
            self.paused_until = None
            logger.warning("Redis is back, using the cache again")
