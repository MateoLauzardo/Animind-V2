import io

import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage
from app.upload_counter import InMemoryUploadCounter, RedisUploadCounter


ADMIN_KEY = "test-admin-key"
ADMIN = {"X-Admin-Key": ADMIN_KEY}

# nothing listens on port 1, so every command fails to connect
CLOSED_URL = "redis://127.0.0.1:1/0"


##SECTION - a fake clock, so tests can jump forward in time without sleeping
@pytest.fixture
def clock(monkeypatch):
    fake_clock = {"now": 1000}

    def fake_monotonic():
        return fake_clock["now"]

    monkeypatch.setattr("app.upload_counter.time.monotonic", fake_monotonic)

    return fake_clock


# a client for a fresh service with a "naruto" show and the default limit (10 per hour)
def make_client(counter, **settings):
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage(),
                          upload_counter=counter, **settings)
    service.create_show("naruto", "Naruto")
    return create_app(service, ADMIN_KEY).test_client()


@pytest.fixture
def client(clock):
    return make_client(InMemoryUploadCounter())


# one upload, "forwarded" is the X-Forwarded-For header as our API receives it
def upload(client, forwarded="1.1.1.1", headers=None, filename="a.mp4"):
    all_headers = {"X-Forwarded-For": forwarded}
    all_headers.update(headers or {})

    return client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), filename)},
        content_type="multipart/form-data",
        headers=all_headers,
    )


# uses up all 10 uploads of one address
def upload_10_times(client, forwarded="1.1.1.1"):
    for turn in range(10):
        assert upload(client, forwarded).status_code == 201



#! UPLOAD LIMIT TEST (POST /shows/<slug>/clips)

##SECTION - the 10th upload works, the 11th gives 429 and creates nothing
def test_11th_upload_returns_429(client, clock):
    upload_10_times(client)
    clock["now"] += 600

    response = upload(client)

    assert response.status_code == 429
    assert response.headers["Retry-After"] == "3000"
    assert response.get_json() == {"error": "too many uploads, try again in 3000 seconds"}

    pending = client.get("/admin/clips/pending?limit=100", headers=ADMIN).get_json()
    assert len(pending) == 10


##SECTION - another address can still upload
def test_other_address_is_not_affected(client):
    upload_10_times(client)

    assert upload(client, "2.2.2.2").status_code == 201


##SECTION - after an hour the address can upload again, and blocked tries didn't make it longer
def test_can_upload_again_after_an_hour(client, clock):
    upload_10_times(client)

    clock["now"] += 3599
    assert upload(client).status_code == 429

    clock["now"] += 1
    assert upload(client).status_code == 201


##SECTION - a visitor who sends a fake X-Forwarded-For is still counted by the real address
# the load balancer adds the real address at the end, so only the part before it changes
def test_faked_header_does_not_help(client):
    for turn in range(10):
        assert upload(client, f"9.9.9.{turn}, 1.1.1.1").status_code == 201

    assert upload(client, "8.8.8.8, 1.1.1.1").status_code == 429
    assert upload(client, "1.1.1.1").status_code == 429


##SECTION - faking somebody else's address doesn't use up their uploads
def test_faked_header_does_not_block_others(client):
    upload_10_times(client, "2.2.2.2, 1.1.1.1")

    assert upload(client, "2.2.2.2").status_code == 201


##SECTION - without a load balancer there is no header, so the address of the connection counts
def test_no_header_uses_connection_address(client):
    upload_10_times(client, "")

    assert upload(client, "").status_code == 429
    assert upload(client, "1.1.1.1").status_code == 201


##SECTION - an upload that fails counts too
def test_failed_upload_counts(client):
    for turn in range(10):
        assert upload(client, filename="a.txt").status_code == 400

    assert upload(client).status_code == 429


##SECTION - an admin isn't limited, and doesn't use up the uploads of that address
def test_admin_is_not_limited(client):
    for turn in range(11):
        assert upload(client, headers=ADMIN).status_code == 201

    assert upload(client).status_code == 201


##SECTION - a wrong admin key is limited like everybody else
def test_wrong_key_is_limited(client):
    upload_10_times(client)

    assert upload(client, headers={"X-Admin-Key": "nope"}).status_code == 429


##SECTION - only uploads are limited, the rest of the API keeps working
def test_other_routes_are_not_limited(client):
    upload_10_times(client)
    assert upload(client).status_code == 429

    visitor = {"X-Forwarded-For": "1.1.1.1"}
    assert client.get("/shows", headers=visitor).status_code == 200
    assert client.get("/shows/naruto/clips", headers=visitor).status_code == 200


##SECTION - the number and the time can be changed
def test_limit_settings_are_used(clock):
    client = make_client(InMemoryUploadCounter(), upload_limit=2, upload_limit_seconds=60)
    upload(client)
    upload(client)

    assert upload(client).status_code == 429

    clock["now"] += 60
    assert upload(client).status_code == 201


##SECTION - 0 turns the limit off, for the number and for the time
def test_zero_turns_limit_off(clock):
    no_number = make_client(InMemoryUploadCounter(), upload_limit=0)
    no_time = make_client(InMemoryUploadCounter(), upload_limit_seconds=0)

    for turn in range(11):
        assert upload(no_number).status_code == 201
        assert upload(no_time).status_code == 201


##SECTION - Redis down, or not used at all: uploads work as before
def test_no_redis_does_not_block_anyone(clock):
    redis_down = make_client(RedisUploadCounter(CLOSED_URL))
    not_used = make_client(None)

    for turn in range(11):
        assert upload(redis_down).status_code == 201
        assert upload(not_used).status_code == 201
