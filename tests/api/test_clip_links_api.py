import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


ADMIN_KEY = "test-admin-key"
ADMIN = {"X-Admin-Key": ADMIN_KEY}
WEBSITE = "https://example.com"
NEW_CLIP = {"show_slug": "naruto", "title": "Rasengan", "storage_key": "naruto/rasengan.mp4"}


##SECTION - a fresh service with a "naruto" show, and one file that is in storage but has no clip yet
@pytest.fixture
def service():
    storage = InMemoryFileStorage()
    storage.save("naruto/rasengan.mp4", b"video-bytes")
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), storage)
    service.create_show("naruto", "Naruto")
    return service


@pytest.fixture
def client(service):
    return create_app(service, ADMIN_KEY).test_client()


##SECTION - the same app, but WEBSITE is allowed to call it from a browser
@pytest.fixture
def cors_client(service):
    return create_app(service, ADMIN_KEY, [WEBSITE]).test_client()



#! REGISTER ROUTE TEST (POST /admin/clips/register)

##SECTION - the right key returns 201 and the approved clip
def test_register_returns_201(client):

    response = client.post("/admin/clips/register", json=NEW_CLIP, headers=ADMIN)

    assert response.status_code == 201
    assert response.get_json() == {
        "id": 1,
        "show_id": 1,
        "title": "Rasengan",
        "file_key": "naruto/rasengan.mp4",
        "size_bytes": 11,
        "duration_seconds": None,
        "download_count": 0,
        "status": "approved",
        "thumbnail_key": None,
    }
    assert len(client.get("/shows/naruto/clips").get_json()) == 1


##SECTION - no key or a wrong key returns 401, and no clip is made
def test_register_without_key_returns_401(client):

    no_key = client.post("/admin/clips/register", json=NEW_CLIP)
    wrong_key = client.post("/admin/clips/register", json=NEW_CLIP, headers={"X-Admin-Key": "nope"})

    assert no_key.status_code == 401
    assert wrong_key.status_code == 401
    assert client.get("/shows/naruto/clips").get_json() == []


##SECTION - no body returns 400, not a crash
def test_register_no_body_returns_400(client):

    response = client.post("/admin/clips/register", headers=ADMIN)

    assert response.status_code == 400


##SECTION - a missing show or a missing file returns 404
def test_register_missing_show_or_file_returns_404(client):

    no_show = client.post("/admin/clips/register", json={**NEW_CLIP, "show_slug": "jjk"}, headers=ADMIN)
    no_file = client.post("/admin/clips/register", json={**NEW_CLIP, "storage_key": "nope.mp4"}, headers=ADMIN)

    assert no_show.status_code == 404
    assert no_file.status_code == 404


##SECTION - the same file twice returns 400
def test_register_duplicate_returns_400(client):
    client.post("/admin/clips/register", json=NEW_CLIP, headers=ADMIN)

    response = client.post("/admin/clips/register", json=NEW_CLIP, headers=ADMIN)

    assert response.status_code == 400
    assert "already registered" in response.get_json()["error"]



#! LINK ROUTES TEST

##SECTION - the preview link is public and doesn't count
def test_preview_url_route(client, service):
    clip = service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    response = client.get(f"/clips/{clip['id']}/preview-url")

    assert response.status_code == 200
    assert response.get_json() == {"url": "memory://naruto/rasengan.mp4"}
    assert service.clips.get(clip["id"])["download_count"] == 0


##SECTION - the download link is public and counts
def test_download_url_route(client, service):
    clip = service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    response = client.get(f"/clips/{clip['id']}/download-url")

    assert response.status_code == 200
    assert response.get_json() == {"url": "memory://naruto/rasengan.mp4?download=rasengan.mp4"}
    assert service.clips.get(clip["id"])["download_count"] == 1


##SECTION - a pending clip is a 404 for the public, but the admin gets a link
def test_pending_clip_links_need_admin(client, service):
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    assert client.get(f"/clips/{clip['id']}/preview-url").status_code == 404
    assert client.get(f"/clips/{clip['id']}/download-url").status_code == 404
    assert client.get(f"/clips/{clip['id']}/preview-url", headers=ADMIN).status_code == 200
    assert client.get(f"/clips/{clip['id']}/download-url", headers=ADMIN).status_code == 200


##SECTION - a clip that isn't there returns 404
def test_links_missing_clip_returns_404(client):

    assert client.get("/clips/99/preview-url").status_code == 404
    assert client.get("/clips/99/download-url").status_code == 404



#! CORS TEST

##SECTION - CORS is off by default, so there are no CORS headers
def test_cors_off_adds_no_headers(client):

    response = client.get("/shows", headers={"Origin": WEBSITE})

    assert "Access-Control-Allow-Origin" not in response.headers
    assert "Access-Control-Allow-Headers" not in response.headers
    assert "Access-Control-Allow-Methods" not in response.headers


##SECTION - a website on the list gets the headers
def test_cors_allowed_origin_gets_headers(cors_client):

    response = cors_client.get("/shows", headers={"Origin": WEBSITE})

    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == WEBSITE
    assert response.headers["Access-Control-Allow-Headers"] == "Content-Type, X-Admin-Key"
    assert response.headers["Access-Control-Allow-Methods"] == "GET, POST, DELETE, OPTIONS"


##SECTION - any other website, or no Origin at all, gets no headers
def test_cors_other_origin_gets_no_headers(cors_client):

    other = cors_client.get("/shows", headers={"Origin": "https://evil.com"})
    nobody = cors_client.get("/shows")

    assert "Access-Control-Allow-Origin" not in other.headers
    assert "Access-Control-Allow-Origin" not in nobody.headers


##SECTION - browsers send OPTIONS first (without the admin key), and it must work
def test_cors_options_request_works(cors_client):

    response = cors_client.options("/admin/clips/register", headers={"Origin": WEBSITE})

    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == WEBSITE


##SECTION - errors get the headers too, so the website can read the message
def test_cors_headers_on_errors(cors_client):

    response = cors_client.get("/clips/99/preview-url", headers={"Origin": WEBSITE})

    assert response.status_code == 404
    assert response.headers["Access-Control-Allow-Origin"] == WEBSITE
