import io

import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


ADMIN_KEY = "test-admin-key"
ADMIN = {"X-Admin-Key": ADMIN_KEY}


##SECTION - a fresh service with a "naruto" show, and a client for it
@pytest.fixture
def service():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())
    service.create_show("naruto", "Naruto")
    return service


@pytest.fixture
def client(service):
    return create_app(service, ADMIN_KEY).test_client()


##SECTION - uploads through the real route, like a visitor would, and returns the response
def visitor_upload(client):
    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), "a.mp4")},
        content_type="multipart/form-data",
    )
    return response



#! PUBLIC UPLOAD (needs no key, but waits for approval)

##SECTION - anyone can upload, and the clip comes back as pending
def test_upload_needs_no_key_and_is_pending(client):

    response = visitor_upload(client)

    assert response.status_code == 201
    assert response.get_json()["status"] == "pending"


##SECTION - a pending clip is not in the public list
def test_pending_clip_not_in_public_list(client):
    visitor_upload(client)

    response = client.get("/shows/naruto/clips")

    assert response.status_code == 200
    assert response.get_json() == []


##SECTION - the public gets a 404 trying to download a pending clip
def test_pending_clip_download_returns_404(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.get(f"/clips/{clip_id}/download")

    assert response.status_code == 404



#! ADMIN: LIST PENDING (GET /admin/clips/pending)

##SECTION - no key returns 401
def test_pending_list_without_key_returns_401(client):

    response = client.get("/admin/clips/pending")

    assert response.status_code == 401
    assert response.get_json() == {"error": "unauthorized"}


##SECTION - a wrong key returns 401
def test_pending_list_with_wrong_key_returns_401(client):

    response = client.get("/admin/clips/pending", headers={"X-Admin-Key": "nope"})

    assert response.status_code == 401


##SECTION - the right key lists the waiting clips
def test_pending_list_with_key_returns_clips(client):
    visitor_upload(client)

    response = client.get("/admin/clips/pending", headers=ADMIN)

    assert response.status_code == 200
    assert len(response.get_json()) == 1
    assert response.get_json()[0]["title"] == "Rasengan"


##SECTION - bad pagination still returns 400 for the admin
def test_pending_list_bad_pagination_returns_400(client):

    response = client.get("/admin/clips/pending?limit=0", headers=ADMIN)

    assert response.status_code == 400



#! ADMIN: APPROVE (POST /clips/<id>/approve)

##SECTION - no key returns 401 and the clip stays pending
def test_approve_without_key_returns_401(client, service):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.post(f"/clips/{clip_id}/approve")

    assert response.status_code == 401
    assert service.clips.get(clip_id)["status"] == "pending"


##SECTION - a wrong key returns 401
def test_approve_with_wrong_key_returns_401(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.post(f"/clips/{clip_id}/approve", headers={"X-Admin-Key": "nope"})

    assert response.status_code == 401


##SECTION - an empty key returns 401 (an empty header must never match)
def test_approve_with_empty_key_returns_401(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.post(f"/clips/{clip_id}/approve", headers={"X-Admin-Key": ""})

    assert response.status_code == 401


##SECTION - the right key approves, and the clip becomes public
def test_approve_with_key_makes_clip_public(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.post(f"/clips/{clip_id}/approve", headers=ADMIN)

    assert response.status_code == 200
    assert response.get_json()["status"] == "approved"
    assert len(client.get("/shows/naruto/clips").get_json()) == 1
    assert client.get(f"/clips/{clip_id}/download").status_code == 200


##SECTION - approving a clip that isn't there returns 404
def test_approve_missing_clip_returns_404(client):

    response = client.post("/clips/99/approve", headers=ADMIN)

    assert response.status_code == 404



#! ADMIN: DELETE NEEDS THE KEY

##SECTION - no key returns 401 and the clip is NOT deleted
def test_delete_without_key_returns_401(client, service):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.delete(f"/clips/{clip_id}")

    assert response.status_code == 401
    assert service.clips.get(clip_id)["id"] == clip_id


##SECTION - the right key deletes it
def test_delete_with_key_works(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.delete(f"/clips/{clip_id}", headers=ADMIN)

    assert response.status_code == 200



#! ADMIN: PREVIEW A PENDING CLIP

##SECTION - the admin key lets you download a clip that is still pending
def test_admin_can_download_pending_clip(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.get(f"/clips/{clip_id}/download", headers=ADMIN)

    assert response.status_code == 200
    assert response.data == b"video-bytes"


##SECTION - a wrong key does not unlock the preview
def test_wrong_key_cannot_download_pending_clip(client):
    clip_id = visitor_upload(client).get_json()["id"]

    response = client.get(f"/clips/{clip_id}/download", headers={"X-Admin-Key": "nope"})

    assert response.status_code == 404



#! PUBLIC ROUTES STAY PUBLIC

##SECTION - listing shows and /health need no key
def test_public_routes_need_no_key(client):

    assert client.get("/shows").status_code == 200
    assert client.get("/health").status_code == 200



#! create_app GUARD

##SECTION - an empty admin key never lets anyone in (even with an empty header)
def test_empty_admin_key_locks_admin_routes(service):
    locked = create_app(service, "").test_client()

    response = locked.get("/admin/clips/pending", headers={"X-Admin-Key": ""})

    assert response.status_code == 401