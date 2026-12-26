import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - a fresh service with a "naruto" show, and a client for it
@pytest.fixture
def service():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())
    service.create_show("naruto", "Naruto")
    return service


@pytest.fixture
def client(service):
    return create_app(service, "test-admin-key").test_client()


##SECTION - uploads a clip AND approves it, because the public only sees approved clips
def upload_approved(service, title):
    clip = service.upload_clip("naruto", title, "a.mp4", b"video-bytes")
    return service.approve_clip(clip["id"])



#! POPULAR CLIPS ROUTE TEST (GET /clips/popular)

##SECTION - no clips returns 200 and an empty list
def test_popular_empty_returns_200(client):

    response = client.get("/clips/popular")

    assert response.status_code == 200
    assert response.get_json() == []


##SECTION - needs no key, most downloads first, and every field is there
def test_popular_returns_clips(client, service):
    upload_approved(service, "Chidori")
    rasengan = upload_approved(service, "Rasengan")

    # a real download through the API moves the clip to the top
    client.get(f"/clips/{rasengan['id']}/download-url")

    response = client.get("/clips/popular")

    assert response.status_code == 200

    body = response.get_json()
    assert len(body) == 2
    assert body[1]["title"] == "Chidori"
    assert body[0] == {
        "id": 2,
        "show_id": 1,
        "title": "Rasengan",
        "file_key": rasengan["file_key"],
        "size_bytes": 11,
        "duration_seconds": None,
        "download_count": 1,
        "status": "approved",
        "thumbnail_key": None,
        "thumbnail_url": None,
        "show_slug": "naruto",
        "show_title": "Naruto",
    }


##SECTION - a pending clip is not in the list
def test_popular_leaves_out_pending(client, service):
    service.upload_clip("naruto", "Pending", "a.mp4", b"video-bytes")

    assert client.get("/clips/popular").get_json() == []


##SECTION - limit and offset in the URL are respected
def test_popular_paginates(client, service):
    upload_approved(service, "First")
    upload_approved(service, "Second")
    upload_approved(service, "Third")

    body = client.get("/clips/popular?limit=1&offset=1").get_json()

    assert len(body) == 1
    assert body[0]["title"] == "Second"


##SECTION - without a limit, a page is 10 clips
def test_popular_default_limit_is_10(client, service):
    for number in range(11):
        upload_approved(service, f"Clip {number}")

    assert len(client.get("/clips/popular").get_json()) == 10


##SECTION - a bad limit or offset returns 400
def test_popular_bad_pagination_returns_400(client):

    bad_pages = ["limit=0", "limit=101", "offset=-1"]

    for page in bad_pages:
        response = client.get(f"/clips/popular?{page}")
        assert response.status_code == 400
        assert "error" in response.get_json()
