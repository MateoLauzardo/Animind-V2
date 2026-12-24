import pytest

from app.cache import InMemoryCache
from app.errors import InvalidPaginationError, ShowNotFoundError
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


# builds a fresh service WITH a cache (and hands back the cache so tests can look inside it)
def make_service():
    cache = InMemoryCache()
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage(), cache)
    return service, cache


# pulls one field out of every item, so the asserts are easy to read
def get_values(items, field):
    values = []
    for item in items:
        values.append(item[field])
    return values



#! LIST SHOWS CACHE TEST

##SECTION - the second call comes from the cache
# we add a show straight to the repository, so the service doesn't know and can't clear the cache
def test_list_shows_second_call_is_cached():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    service.list_shows(10, 0)

    service.shows.create("jjk", "Jujutsu Kaisen")

    # still the old answer, which proves the repository was not asked again
    assert get_values(service.list_shows(10, 0), "slug") == ["naruto"]


##SECTION - create_show clears the cache, so the new show appears
def test_create_show_clears_shows_cache():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    service.list_shows(10, 0)

    service.create_show("jjk", "Jujutsu Kaisen")

    assert get_values(service.list_shows(10, 0), "slug") == ["naruto", "jjk"]


##SECTION - every page has its own key, so pages don't get mixed up
def test_list_shows_pages_are_cached_separately():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    service.create_show("jjk", "Jujutsu Kaisen")

    # go around twice: the first time fills the cache, the second time reads from it
    for turn in range(2):
        assert get_values(service.list_shows(1, 0), "slug") == ["naruto"]
        assert get_values(service.list_shows(1, 1), "slug") == ["jjk"]



#! LIST CLIPS CACHE TEST

##SECTION - the second call comes from the cache
# we add and approve a clip straight in the repository, so the service can't clear the cache
def test_list_clips_second_call_is_cached():
    service, cache = make_service()
    show = service.create_show("naruto", "Naruto")
    first = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")
    service.approve_clip(first["id"])
    service.list_clips("naruto", 10, 0)

    second = service.clips.create(show["id"], "Chidori", "naruto/b.mp4", 100)
    service.clips.approve(second["id"])

    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Rasengan"]


##SECTION - uploading then approving clears the cache, so the new clip appears
def test_upload_then_approve_clears_clips_cache():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    first = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")
    service.approve_clip(first["id"])
    service.list_clips("naruto", 10, 0)

    second = service.upload_clip("naruto", "Chidori", "b.mp4", b"video")
    service.approve_clip(second["id"])

    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Rasengan", "Chidori"]


##SECTION - upload_clip clears the clips cache by itself, before anybody approves
def test_upload_clip_clears_clips_cache():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    service.list_clips("naruto", 10, 0)
    assert cache.get("clips:naruto:10:0") == []

    service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")

    assert cache.get("clips:naruto:10:0") is None


##SECTION - a pending clip is hidden from the cached list, approving it makes it appear
def test_approve_clip_appears_in_cached_list():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")

    # this caches an EMPTY list, because the clip is still pending
    assert service.list_clips("naruto", 10, 0) == []

    service.approve_clip(clip["id"])

    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Rasengan"]


##SECTION - deleting a clip makes it disappear from the cached list
def test_delete_clip_disappears_from_cached_list():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")
    service.approve_clip(clip["id"])
    assert len(service.list_clips("naruto", 10, 0)) == 1

    service.delete_clip(clip["id"])

    assert service.list_clips("naruto", 10, 0) == []


##SECTION - a missing show raises every time and is never cached
def test_list_clips_missing_show_is_not_cached():
    service, cache = make_service()

    for turn in range(2):
        with pytest.raises(ShowNotFoundError):
            service.list_clips("naruto", 10, 0)

    assert cache.get("clips:naruto:10:0") is None

    # once the show exists it works right away
    service.create_show("naruto", "Naruto")
    assert service.list_clips("naruto", 10, 0) == []



#! PAGINATION WITH A CACHE TEST

##SECTION - a bad limit or offset still raises
def test_bad_pagination_still_raises():
    service, cache = make_service()
    service.create_show("naruto", "Naruto")

    with pytest.raises(InvalidPaginationError):
        service.list_shows(0, 0)

    with pytest.raises(InvalidPaginationError):
        service.list_shows(10, -1)

    with pytest.raises(InvalidPaginationError):
        service.list_clips("naruto", 0, 0)

    with pytest.raises(InvalidPaginationError):
        service.list_clips("naruto", 10, -1)



#! NO CACHE TEST

##SECTION - without a cache the service always asks the repository, exactly like before
def test_service_without_cache_works_as_before():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())

    show = service.create_show("naruto", "Naruto")
    assert get_values(service.list_shows(10, 0), "slug") == ["naruto"]

    # added behind the service's back, but it shows up because nothing is cached
    service.shows.create("jjk", "Jujutsu Kaisen")
    assert get_values(service.list_shows(10, 0), "slug") == ["naruto", "jjk"]

    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")
    assert service.list_clips("naruto", 10, 0) == []

    service.approve_clip(clip["id"])
    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Rasengan"]

    second = service.clips.create(show["id"], "Chidori", "naruto/b.mp4", 100)
    service.clips.approve(second["id"])
    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Rasengan", "Chidori"]

    service.delete_clip(clip["id"])
    assert get_values(service.list_clips("naruto", 10, 0), "title") == ["Chidori"]
