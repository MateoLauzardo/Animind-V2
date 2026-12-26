import pytest

from app.api import create_app
from app.cache import InMemoryCache
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - the real example from plan.md: One Piece with 15 clips, and clip 12 has a thumbnail
# there is a cache, so the tests also check what comes out of it
@pytest.fixture
def service():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage(), InMemoryCache())
    show = service.shows.create("one-piece", "One Piece", "thumbnails/shows/one-piece.jpg")

    for number in range(1, 16):
        thumbnail_key = None
        if number == 12:
            thumbnail_key = "thumbnails/clips/12.jpg"

        clip = service.clips.create(show["id"], f"Clip {number}", f"one-piece/{number}.mp4", 100,
                                    thumbnail_key=thumbnail_key)
        service.clips.approve(clip["id"])

    return service


@pytest.fixture
def client(service):
    return create_app(service, "test-admin-key").test_client()



#! SHOW THUMBNAIL TEST (GET /shows)

##SECTION - a show with a key has a link, and the key stays in the answer
# go around twice: the first answer fills the cache, the second one comes from it
def test_show_with_key_has_link(client):

    for turn in range(2):
        show = client.get("/shows").get_json()[0]

        assert show["slug"] == "one-piece"
        assert show["thumbnail_url"] == "memory://thumbnails/shows/one-piece.jpg"
        assert show["thumbnail_key"] == "thumbnails/shows/one-piece.jpg"


##SECTION - no key, or an empty key, gives null
def test_show_without_key_has_null(client, service):
    service.shows.create("naruto", "Naruto")
    service.shows.create("jjk", "Jujutsu Kaisen", "")

    shows = client.get("/shows").get_json()

    assert shows[1]["thumbnail_url"] is None
    assert shows[2]["thumbnail_url"] is None



#! CLIP THUMBNAIL TEST (GET /shows/<slug>/clips)

##SECTION - all 15 clips are listed, only clip 12 has a link, and the others have null
def test_only_clip_12_has_link(client):

    for turn in range(2):
        clips = client.get("/shows/one-piece/clips?limit=100").get_json()

        assert len(clips) == 15

        for clip in clips:
            if clip["id"] == 12:
                assert clip["thumbnail_url"] == "memory://thumbnails/clips/12.jpg"
                assert clip["thumbnail_key"] == "thumbnails/clips/12.jpg"
            else:
                assert clip["thumbnail_url"] is None
                assert clip["thumbnail_key"] is None


##SECTION - an empty key counts as no key
def test_clip_with_empty_key_has_null(client, service):
    show = service.shows.create("naruto", "Naruto")
    clip = service.clips.create(show["id"], "Rasengan", "naruto/a.mp4", 100, thumbnail_key="")
    service.clips.approve(clip["id"])

    assert client.get("/shows/naruto/clips").get_json()[0]["thumbnail_url"] is None



#! POPULAR CLIP THUMBNAIL TEST (GET /clips/popular)

##SECTION - the popular list has the same field, with a link for clip 12 and null for the others
def test_popular_clips_have_thumbnail_url(client):
    client.get("/clips/12/download-url")

    for turn in range(2):
        clips = client.get("/clips/popular").get_json()

        assert clips[0]["id"] == 12
        assert clips[0]["thumbnail_url"] == "memory://thumbnails/clips/12.jpg"
        assert clips[1]["thumbnail_url"] is None
