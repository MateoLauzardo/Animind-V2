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



##!SECTION - counts how many uploads each address did. In the real app the counts live in Redis.
# The in-memory version is the fake used for tests.

class UploadCounter(ABC):

    # adds 1 for this address and returns two numbers: (its count, seconds until it starts again)
    # the period starts with the first upload and lasts period_seconds
    @abstractmethod
    def add(self, address, period_seconds):
        pass



# this is the fake / in memory version
class InMemoryUploadCounter(UploadCounter):


    def __init__(self):
        self.counts = {} # address -> {"count": ..., "ends_at": ...}
        self.lock = threading.Lock()


    def add(self, address, period_seconds):

        # one thread at a time, so two uploads at the same moment are both counted
        with self.lock:

            now = time.monotonic()

            # a new address, or its period is over, so start again
            if address not in self.counts or now >= self.counts[address]["ends_at"]:
                self.counts[address] = {"count": 0, "ends_at": now + period_seconds}

            entry = self.counts[address]
            entry["count"] += 1

            return entry["count"], max(int(entry["ends_at"] - now), 1)



##SECTION - the real version, it talks to a Redis server
#NOTE - FAIL OPEN: if Redis is down we log a warning and return (0, 0), so nobody is blocked.
#NOTE - after one failure we leave Redis alone for PAUSE_SECONDS, like the cache does,
# so uploads don't all wait to find out that it is still down.
class RedisUploadCounter(UploadCounter):


    def __init__(self, url):

        # same settings as the cache: give up after 1 second and don't retry
        self.client = redis.Redis.from_url(
            url,
            socket_connect_timeout=1,
            socket_timeout=1,
            retry=Retry(NoBackoff(), 0),
        )

        # when the pause ends, or None if we are not paused
        self.paused_until = None


    def add(self, address, period_seconds):

        if self.paused_until is not None and time.monotonic() < self.paused_until:
            return 0, 0

        key = f"uploads:{address}"

        try:
            # the three commands run as one step, so a count can never be left without an end time
            pipeline = self.client.pipeline(transaction=True)
            # nx = only if the key isn't there yet, ex = how many seconds until Redis deletes it by itself
            pipeline.set(key, 0, ex=period_seconds, nx=True)
            pipeline.incr(key)
            pipeline.ttl(key)
            was_created, count, seconds_left = pipeline.execute()

        except redis.exceptions.RedisError as error:
            self.paused_until = time.monotonic() + PAUSE_SECONDS
            logger.warning("Redis failed, no upload limit for %s seconds: %s", PAUSE_SECONDS, error)
            return 0, 0

        self.paused_until = None

        # Redis rounds the time, so the last moment can be 0. "Wait 0 seconds" makes no sense
        return count, max(seconds_left, 1)
