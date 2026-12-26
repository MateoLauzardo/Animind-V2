import io

import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


ADMIN_KEY = "test-admin-key"
ADMIN = {"X-Admin-Key": ADMIN_KEY}


##SECTION - uploads a clip AND approves it, because the public only sees approved clips
def upload_approved(service, slug, title, filename, data):
    clip = service.upload_clip(slug, title, filename, data)
    return service.approve_clip(clip["id"])



##SECTION - builds a fresh service for every test
# tests can use it directly to set things up (like uploading a clip before the upload route exists)
@pytest.fixture
def service():
    return ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())


##SECTION - builds a fresh app on top of that service (a "client" sends fake requests to it)
# "client" and "service" in the same test are the SAME service, so data set up with one shows up in the other
@pytest.fixture
def client(service):
    app = create_app(service, ADMIN_KEY)
    return app.test_client()



#! CREATE SHOW ROUTE TEST (POST /shows)

##SECTION - a good request returns 201 and the new show
def test_create_show_returns_201(client):

    response = client.post("/shows", json={"slug": "naruto", "title": "Naruto"}, headers=ADMIN)

    assert response.status_code == 201

    body = response.get_json()
    assert body["id"] == 1
    assert body["slug"] == "naruto"
    assert body["title"] == "Naruto"


##SECTION - no key returns 401 and no show is created
def test_create_show_without_key_returns_401(client, service):

    response = client.post("/shows", json={"slug": "naruto", "title": "Naruto"})

    assert response.status_code == 401
    assert response.get_json() == {"error": "unauthorized"}
    assert service.list_shows(10, 0) == []


##SECTION - a wrong key returns 401 and no show is created
def test_create_show_with_wrong_key_returns_401(client, service):

    response = client.post("/shows", json={"slug": "naruto", "title": "Naruto"}, headers={"X-Admin-Key": "nope"})

    assert response.status_code == 401
    assert service.list_shows(10, 0) == []


##SECTION - a bad slug returns 400 (InvalidSlugError)
def test_create_show_bad_slug_returns_400(client):

    response = client.post("/shows", json={"slug": "Bad Slug", "title": "x"}, headers=ADMIN)

    assert response.status_code == 400
    assert "error" in response.get_json()


##SECTION - same slug twice returns 409 (DuplicateSlugError)
def test_create_show_duplicate_returns_409(client):

    client.post("/shows", json={"slug": "naruto", "title": "Naruto"}, headers=ADMIN)
    response = client.post("/shows", json={"slug": "naruto", "title": "Duplicate"}, headers=ADMIN)

    assert response.status_code == 409


##SECTION - no body at all returns 400, not a crash
def test_create_show_no_body_returns_400(client):

    response = client.post("/shows", headers=ADMIN)

    assert response.status_code == 400


##SECTION - a body with a title but no slug returns 400
def test_create_show_missing_slug_returns_400(client):

    response = client.post("/shows", json={"title": "Naruto"}, headers=ADMIN)

    assert response.status_code == 400



#! LIST SHOWS ROUTE TEST (GET /shows)

##SECTION - no shows returns 200 and an empty list
def test_list_shows_empty_returns_200(client):

    response = client.get("/shows")

    assert response.status_code == 200
    assert response.get_json() == []


##SECTION - created shows show up in the list
def test_list_shows_returns_created_shows(client):

    client.post("/shows", json={"slug": "naruto", "title": "Naruto"}, headers=ADMIN)
    client.post("/shows", json={"slug": "jjk", "title": "Jujutsu Kaisen"}, headers=ADMIN)

    response = client.get("/shows")

    slugs = []
    for show in response.get_json():
        slugs.append(show["slug"])

    assert response.status_code == 200
    assert slugs == ["naruto", "jjk"]


##SECTION - limit and offset in the URL are respected
def test_list_shows_paginates(client):

    client.post("/shows", json={"slug": "one-piece", "title": "One Piece"}, headers=ADMIN)
    client.post("/shows", json={"slug": "jjk", "title": "Jujutsu Kaisen"}, headers=ADMIN)
    client.post("/shows", json={"slug": "naruto", "title": "Naruto"}, headers=ADMIN)

    response = client.get("/shows?limit=2&offset=1")

    slugs = []
    for show in response.get_json():
        slugs.append(show["slug"])

    assert slugs == ["jjk", "naruto"]


##SECTION - limit of 0 returns 400
def test_list_shows_limit_zero_returns_400(client):

    response = client.get("/shows?limit=0")

    assert response.status_code == 400
    assert "error" in response.get_json()


##SECTION - limit over the max returns 400
def test_list_shows_limit_too_big_returns_400(client):

    response = client.get("/shows?limit=101")

    assert response.status_code == 400


##SECTION - negative offset returns 400
def test_list_shows_negative_offset_returns_400(client):

    response = client.get("/shows?offset=-1")

    assert response.status_code == 400



#! LIST CLIPS ROUTE TEST (GET /shows/<slug>/clips)

##SECTION - returns 200 and the clips of that show
def test_list_clips_returns_clips(client, service):

    service.create_show("naruto", "Naruto")
    upload_approved(service, "naruto", "Rasengan", "a.mp4", b"video")
    upload_approved(service, "naruto", "Chidori", "b.mp4", b"video")

    response = client.get("/shows/naruto/clips")

    titles = []
    for clip in response.get_json():
        titles.append(clip["title"])

    assert response.status_code == 200
    assert titles == ["Rasengan", "Chidori"]


##SECTION - a show with no clips returns 200 and an empty list
def test_list_clips_empty_returns_200(client, service):

    service.create_show("naruto", "Naruto")

    response = client.get("/shows/naruto/clips")

    assert response.status_code == 200
    assert response.get_json() == []


##SECTION - a show that doesn't exist returns 404 (ShowNotFoundError)
def test_list_clips_missing_show_returns_404(client):

    response = client.get("/shows/missing/clips")

    assert response.status_code == 404
    assert "error" in response.get_json()


##SECTION - limit and offset in the URL are respected
def test_list_clips_paginates(client, service):

    service.create_show("naruto", "Naruto")
    upload_approved(service, "naruto", "Clip A", "a.mp4", b"video")
    upload_approved(service, "naruto", "Clip B", "b.mp4", b"video")
    upload_approved(service, "naruto", "Clip C", "c.mp4", b"video")

    response = client.get("/shows/naruto/clips?limit=1&offset=1")

    clips = response.get_json()
    assert len(clips) == 1
    assert clips[0]["title"] == "Clip B"


##SECTION - limit of 0 returns 400
def test_list_clips_limit_zero_returns_400(client, service):

    service.create_show("naruto", "Naruto")

    response = client.get("/shows/naruto/clips?limit=0")

    assert response.status_code == 400
    assert "error" in response.get_json()


##SECTION - negative offset returns 400
def test_list_clips_negative_offset_returns_400(client, service):

    service.create_show("naruto", "Naruto")

    response = client.get("/shows/naruto/clips?offset=-1")

    assert response.status_code == 400


#! DOWNLOAD CLIP ROUTE TEST (GET /clips/<id>/download)

##SECTION - returns 200 and the exact video bytes
def test_download_clip_returns_video(client, service):

    service.create_show("naruto", "Naruto")
    clip = upload_approved(service, "naruto", "Rasengan", "a.mp4", b"video-bytes")

    response = client.get(f"/clips/{clip['id']}/download")

    assert response.status_code == 200
    assert response.data == b"video-bytes"
    assert response.mimetype == "video/mp4"


##SECTION - the response asks the browser to save it as a file
def test_download_clip_is_an_attachment(client, service):

    service.create_show("naruto", "Naruto")
    clip = upload_approved(service, "naruto", "Rasengan", "a.mp4", b"video-bytes")

    response = client.get(f"/clips/{clip['id']}/download")

    assert "attachment" in response.headers["Content-Disposition"]


##SECTION - each download adds 1 to the count
def test_download_clip_increments_count(client, service):

    service.create_show("naruto", "Naruto")
    clip = upload_approved(service, "naruto", "Rasengan", "a.mp4", b"video-bytes")

    client.get(f"/clips/{clip['id']}/download")
    client.get(f"/clips/{clip['id']}/download")

    response = client.get("/shows/naruto/clips")
    assert response.get_json()[0]["download_count"] == 2


##SECTION - a clip that doesn't exist returns 404
def test_download_missing_clip_returns_404(client):

    response = client.get("/clips/99/download")

    assert response.status_code == 404
    assert "error" in response.get_json()


##SECTION - an id that isn't a number returns 404, not a crash
def test_download_non_number_id_returns_404(client):

    response = client.get("/clips/abc/download")

    assert response.status_code == 404



#! DELETE CLIP ROUTE TEST (DELETE /clips/<id>)

##SECTION - returns 200 and the deleted clip
def test_delete_clip_returns_200(client, service):

    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    response = client.delete(f"/clips/{clip['id']}", headers=ADMIN)

    assert response.status_code == 200
    assert response.get_json()["title"] == "Rasengan"


##SECTION - after deleting, the clip is gone from the list
def test_delete_clip_removes_it_from_list(client, service):

    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    client.delete(f"/clips/{clip['id']}", headers=ADMIN)

    response = client.get("/shows/naruto/clips")
    assert response.get_json() == []


##SECTION - after deleting, the video file is gone from storage too
def test_delete_clip_removes_file(client, service):

    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    client.delete(f"/clips/{clip['id']}", headers=ADMIN)

    assert service.storage.exists(clip["file_key"]) == False


##SECTION - deleting a clip that doesn't exist returns 404
def test_delete_missing_clip_returns_404(client):

    response = client.delete("/clips/99", headers=ADMIN)

    assert response.status_code == 404
    assert "error" in response.get_json()


##SECTION - after deleting, downloading it returns 404
def test_download_after_delete_returns_404(client, service):

    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    client.delete(f"/clips/{clip['id']}", headers=ADMIN)
    response = client.get(f"/clips/{clip['id']}/download")

    assert response.status_code == 404



#! UPLOAD CLIP ROUTE TEST (POST /shows/<slug>/clips)

##SECTION - a good upload returns 201 and the new clip
def test_upload_clip_returns_201(client, service):

    service.create_show("naruto", "Naruto")

    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), "a.mp4")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 201

    body = response.get_json()
    assert body["title"] == "Rasengan"
    assert body["show_id"] == 1
    assert body["size_bytes"] == len(b"video-bytes")
    assert body["download_count"] == 0


##SECTION - the uploaded bytes really end up in storage
def test_upload_clip_saves_file_in_storage(client, service):

    service.create_show("naruto", "Naruto")

    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), "a.mp4")},
        content_type="multipart/form-data",
    )

    file_key = response.get_json()["file_key"]
    assert service.storage.read(file_key) == b"video-bytes"


##SECTION - after uploading AND approving, the clip shows up in the show's clip list
def test_upload_clip_appears_in_list(client, service):

    service.create_show("naruto", "Naruto")

    uploaded = client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), "a.mp4")},
        content_type="multipart/form-data",
    )

    client.post(f"/clips/{uploaded.get_json()['id']}/approve", headers=ADMIN)

    response = client.get("/shows/naruto/clips")

    assert response.status_code == 200
    assert response.get_json()[0]["title"] == "Rasengan"


##SECTION - a non-mp4 file returns 400 and nothing is saved
def test_upload_clip_not_mp4_returns_400(client, service):

    service.create_show("naruto", "Naruto")

    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Bad", "file": (io.BytesIO(b"video-bytes"), "a.mov")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 400
    assert "error" in response.get_json()
    assert client.get("/shows/naruto/clips").get_json() == []


##SECTION - no file at all returns 400, not a crash
def test_upload_clip_no_file_returns_400(client, service):

    service.create_show("naruto", "Naruto")

    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Rasengan"},
        content_type="multipart/form-data",
    )

    assert response.status_code == 400
    assert "error" in response.get_json()


##SECTION - an empty file returns 400
def test_upload_clip_empty_file_returns_400(client, service):

    service.create_show("naruto", "Naruto")

    response = client.post(
        "/shows/naruto/clips",
        data={"title": "Empty", "file": (io.BytesIO(b""), "a.mp4")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 400


##SECTION - uploading to a show that doesn't exist returns 404
def test_upload_clip_missing_show_returns_404(client):

    response = client.post(
        "/shows/missing/clips",
        data={"title": "Rasengan", "file": (io.BytesIO(b"video-bytes"), "a.mp4")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 404
    assert "error" in response.get_json()


#! UPLOAD SIZE LIMIT TEST

##SECTION - a request bigger than the limit gets a clean JSON 413, not an HTML error page
def test_upload_over_request_limit_returns_413(client):
    client.post("/shows", json={"slug": "jjk", "title": "Jujutsu Kaisen"}, headers=ADMIN)
    client.application.config["MAX_CONTENT_LENGTH"] = 100

    response = client.post(
        "/shows/jjk/clips",
        data={"title": "Big clip", "file": (io.BytesIO(b"x" * 1000), "big.mp4")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 413
    assert response.get_json() == {"error": "file too large"}


##SECTION - a request under the limit still uploads normally
def test_upload_under_request_limit_still_works(client):
    client.post("/shows", json={"slug": "jjk", "title": "Jujutsu Kaisen"}, headers=ADMIN)
    client.application.config["MAX_CONTENT_LENGTH"] = 10000

    response = client.post(
        "/shows/jjk/clips",
        data={"title": "Small clip", "file": (io.BytesIO(b"x" * 100), "small.mp4")},
        content_type="multipart/form-data",
    )

    assert response.status_code == 201


##SECTION - the real limit equals the service's 100 MB limit
def test_content_length_matches_service_limit(client):
    from app.service import MAX_CLIP_BYTES

    assert client.application.config["MAX_CONTENT_LENGTH"] == MAX_CLIP_BYTES


#! HEALTH TEST

##SECTION - health answers ok without touching the database
def test_health_returns_ok(client):

    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}