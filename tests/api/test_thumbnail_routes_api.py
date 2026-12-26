import pytest

from app.api import create_app
from app.cache import InMemoryCache
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


ADMIN_KEY = "test-admin-key"
ADMIN = {"X-Admin-Key": ADMIN_KEY}

SHOW_ROUTE = "/admin/shows/one-piece/thumbnail"
CLIP_ROUTE = "/admin/clips/12/thumbnail"
SHOW_IMAGE = "thumbnails/shows/one-piece.jpg"
CLIP_IMAGE = "thumbnails/clips/12.jpg"


##SECTION - One Piece with 15 approved clips, and both images are already in storage
# there is a cache, so the tests also check that it is cleared
@pytest.fixture
def service():
    storage = InMemoryFileStorage()
    storage.save(SHOW_IMAGE, b"show-image")
    storage.save(CLIP_IMAGE, b"clip-image")

    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), storage, InMemoryCache())
    service.create_show("one-piece", "One Piece")

    for number in range(1, 16):
        clip = service.upload_clip("one-piece", f"Clip {number}", "a.mp4", b"video-bytes")
        service.approve_clip(clip["id"])

    return service


@pytest.fixture
def client(service):
    return create_app(service, ADMIN_KEY).test_client()


# tells the route which image to use, as the admin
def put_key(client, route, storage_key):
    return client.put(route, json={"storage_key": storage_key}, headers=ADMIN)



#! SET SHOW THUMBNAIL TEST (PUT /admin/shows/<slug>/thumbnail)

##SECTION - returns the show with its link, and the shows list has it right away
def test_set_show_thumbnail(client):
    # fill the cache first, so this fails if the cache isn't cleared
    assert client.get("/shows").get_json()[0]["thumbnail_url"] is None

    response = put_key(client, SHOW_ROUTE, SHOW_IMAGE)

    assert response.status_code == 200
    assert response.get_json() == {
        "id": 1,
        "slug": "one-piece",
        "title": "One Piece",
        "thumbnail_key": SHOW_IMAGE,
        "thumbnail_url": f"memory://{SHOW_IMAGE}",
    }
    assert client.get("/shows").get_json()[0]["thumbnail_url"] == f"memory://{SHOW_IMAGE}"


##SECTION - a show that doesn't exist returns 404, a bad slug returns 400
def test_set_show_thumbnail_unknown_show(client):

    assert put_key(client, "/admin/shows/missing/thumbnail", SHOW_IMAGE).status_code == 404
    assert put_key(client, "/admin/shows/Bad Slug/thumbnail", SHOW_IMAGE).status_code == 400



#! SET CLIP THUMBNAIL TEST (PUT /admin/clips/<id>/thumbnail)

##SECTION - returns clip 12 with its link, the lists have it right away, and all 15 clips still list
def test_set_clip_thumbnail(client):
    # fill the caches first, so this fails if they aren't cleared
    client.get("/shows/one-piece/clips?limit=100")
    client.get("/clips/popular?limit=100")

    response = put_key(client, CLIP_ROUTE, CLIP_IMAGE)

    assert response.status_code == 200
    assert response.get_json()["id"] == 12
    assert response.get_json()["thumbnail_key"] == CLIP_IMAGE
    assert response.get_json()["thumbnail_url"] == f"memory://{CLIP_IMAGE}"

    for route in ["/shows/one-piece/clips?limit=100", "/clips/popular?limit=100"]:
        clips = client.get(route).get_json()
        assert len(clips) == 15

        for clip in clips:
            if clip["id"] == 12:
                assert clip["thumbnail_url"] == f"memory://{CLIP_IMAGE}"
            else:
                assert clip["thumbnail_url"] is None


##SECTION - a clip that doesn't exist returns 404
def test_set_clip_thumbnail_unknown_clip(client):

    assert put_key(client, "/admin/clips/99/thumbnail", CLIP_IMAGE).status_code == 404


##SECTION - it works for a pending clip too, and the clip stays pending
def test_set_thumbnail_of_pending_clip(client, service):
    clip = service.upload_clip("one-piece", "Pending", "a.mp4", b"video-bytes")

    response = put_key(client, f"/admin/clips/{clip['id']}/thumbnail", CLIP_IMAGE)

    assert response.status_code == 200
    assert response.get_json()["status"] == "pending"
    assert response.get_json()["thumbnail_key"] == CLIP_IMAGE



#! BOTH ROUTES TEST

##SECTION - no key or a wrong key returns 401, and nothing is saved
def test_without_admin_key_returns_401(client):

    for route, image in [(SHOW_ROUTE, SHOW_IMAGE), (CLIP_ROUTE, CLIP_IMAGE)]:
        no_key = client.put(route, json={"storage_key": image})
        wrong_key = client.put(route, json={"storage_key": image}, headers={"X-Admin-Key": "nope"})

        assert no_key.status_code == 401
        assert wrong_key.status_code == 401

    assert client.get("/shows").get_json()[0]["thumbnail_key"] is None
    for clip in client.get("/shows/one-piece/clips?limit=100").get_json():
        assert clip["thumbnail_key"] is None


##SECTION - .jpg, .jpeg, .png and .webp work, in any letter case
def test_allowed_image_types(client, service):

    keys = ["images/a.jpg", "images/a.jpeg", "images/a.png", "images/a.webp", "images/A.JPG"]

    for key in keys:
        service.storage.save(key, b"image")

        for route in [SHOW_ROUTE, CLIP_ROUTE]:
            response = put_key(client, route, key)
            assert response.status_code == 200
            assert response.get_json()["thumbnail_key"] == key


##SECTION - another file type returns 400, even when the file is in storage
def test_other_file_types_return_400(client, service):

    keys = ["images/a.gif", "images/a.mp4", "images/jpg", "images/a.jpg.exe"]

    for key in keys:
        service.storage.save(key, b"not an allowed image")

        for route in [SHOW_ROUTE, CLIP_ROUTE]:
            response = put_key(client, route, key)
            assert response.status_code == 400
            assert "error" in response.get_json()


##SECTION - no body, no key, or a key we don't allow returns 400
def test_bad_storage_key_returns_400(client):

    bad_keys = [None, "", 5, "/images/a.jpg", "../a.jpg"]

    for route in [SHOW_ROUTE, CLIP_ROUTE]:
        assert client.put(route, headers=ADMIN).status_code == 400

        for key in bad_keys:
            assert put_key(client, route, key).status_code == 400


##SECTION - an image that isn't in storage returns 404, and the old image stays
def test_missing_file_returns_404(client):
    put_key(client, SHOW_ROUTE, SHOW_IMAGE)
    put_key(client, CLIP_ROUTE, CLIP_IMAGE)

    for route in [SHOW_ROUTE, CLIP_ROUTE]:
        response = put_key(client, route, "thumbnails/not-uploaded.jpg")
        assert response.status_code == 404
        assert response.get_json() == {"error": "file not found: thumbnails/not-uploaded.jpg"}

    assert client.get("/shows").get_json()[0]["thumbnail_key"] == SHOW_IMAGE


##SECTION - an unknown show or clip is reported before a bad key (the order in the contract)
def test_unknown_show_or_clip_comes_before_bad_key(client):

    assert put_key(client, "/admin/shows/missing/thumbnail", "a.gif").status_code == 404
    assert put_key(client, "/admin/clips/99/thumbnail", "a.gif").status_code == 404


##SECTION - a new image replaces the old one, and the old file stays in storage
def test_new_image_replaces_old_one(client, service):
    service.storage.save("thumbnails/new.png", b"new-image")

    for route, old_image in [(SHOW_ROUTE, SHOW_IMAGE), (CLIP_ROUTE, CLIP_IMAGE)]:
        put_key(client, route, old_image)
        response = put_key(client, route, "thumbnails/new.png")

        assert response.get_json()["thumbnail_key"] == "thumbnails/new.png"
        assert service.storage.exists(old_image) == True



#! DELETE A CLIP WITH A THUMBNAIL TEST (DELETE /clips/<id>)

##SECTION - the video and the thumbnail are both deleted, the show's image stays
def test_delete_clip_deletes_both_files(client, service):
    put_key(client, SHOW_ROUTE, SHOW_IMAGE)
    clip = put_key(client, CLIP_ROUTE, CLIP_IMAGE).get_json()

    response = client.delete("/clips/12", headers=ADMIN)

    assert response.status_code == 200
    assert service.storage.exists(clip["file_key"]) == False
    assert service.storage.exists(CLIP_IMAGE) == False
    assert service.storage.exists(SHOW_IMAGE) == True


##SECTION - a clip without a thumbnail, or whose thumbnail file is already gone, can still be deleted
def test_delete_clip_without_thumbnail_file(client, service):
    put_key(client, CLIP_ROUTE, CLIP_IMAGE)
    service.storage.delete(CLIP_IMAGE)

    assert client.delete("/clips/11", headers=ADMIN).status_code == 200
    assert client.delete("/clips/12", headers=ADMIN).status_code == 200
