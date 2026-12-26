import pytest

from app.cache import InMemoryCache
from app.errors import InvalidPaginationError
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


# builds a fresh service WITH a cache and two shows
def make_service():
    cache = InMemoryCache()
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage(), cache)
    service.create_show("one-piece", "One Piece")
    service.create_show("naruto", "Naruto")
    return service, cache


# uploads and approves a clip, then downloads it "downloads" times
def add_clip(service, slug, title, downloads):
    clip = service.upload_clip(slug, title, "a.mp4", b"video")
    service.approve_clip(clip["id"])
    for turn in range(downloads):
        service.clips.increment_downloads(clip["id"])
    return clip


# pulls one field out of every item, so the asserts are easy to read
def get_values(items, field):
    values = []
    for item in items:
        values.append(item[field])
    return values



#! SHOWS BY ID TEST

##SECTION - only the shows we ask for come back, and an id that doesn't exist is left out
def test_list_by_ids_returns_only_those_shows():
    shows = InMemoryShowRepository()
    shows.create("one-piece", "One Piece")
    shows.create("jjk", "Jujutsu Kaisen")
    shows.create("naruto", "Naruto")

    assert get_values(shows.list_by_ids([3, 1, 99]), "slug") == ["one-piece", "naruto"]
    assert shows.list_by_ids([]) == []



#! POPULAR CLIPS TEST

##SECTION - most downloads first, with clips from every show
def test_popular_most_downloads_first():
    service, cache = make_service()
    add_clip(service, "one-piece", "Low", 1)
    add_clip(service, "naruto", "High", 5)
    add_clip(service, "one-piece", "Middle", 3)

    clips = service.list_popular_clips(10, 0)

    assert get_values(clips, "title") == ["High", "Middle", "Low"]
    assert get_values(clips, "download_count") == [5, 3, 1]


##SECTION - the same number of downloads: the lowest id comes first
def test_popular_ties_use_lowest_id():
    service, cache = make_service()
    add_clip(service, "one-piece", "First", 2)
    add_clip(service, "naruto", "Second", 2)
    add_clip(service, "one-piece", "Third", 2)

    assert get_values(service.list_popular_clips(10, 0), "id") == [1, 2, 3]


##SECTION - every clip has the normal clip fields, plus the slug and title of its own show
def test_popular_clips_have_show_names():
    service, cache = make_service()
    add_clip(service, "one-piece", "Gear 5", 1)
    add_clip(service, "naruto", "Rasengan", 2)

    clips = service.list_popular_clips(10, 0)

    assert get_values(clips, "show_slug") == ["naruto", "one-piece"]
    assert get_values(clips, "show_title") == ["Naruto", "One Piece"]

    normal_clip = service.list_clips("naruto", 10, 0)[0]
    for field in normal_clip:
        assert clips[0][field] == normal_clip[field]


##SECTION - a pending clip is left out, even with the most downloads
def test_popular_leaves_out_pending_clips():
    service, cache = make_service()
    add_clip(service, "naruto", "Approved", 1)
    pending = service.upload_clip("naruto", "Pending", "b.mp4", b"video")
    for turn in range(5):
        service.clips.increment_downloads(pending["id"])

    assert get_values(service.list_popular_clips(10, 0), "title") == ["Approved"]


##SECTION - no clips gives an empty list
def test_popular_empty_returns_empty_list():
    service, cache = make_service()

    assert service.list_popular_clips(10, 0) == []


##SECTION - limit and offset pick the right page
def test_popular_paginates():
    service, cache = make_service()
    add_clip(service, "naruto", "Third", 1)
    add_clip(service, "naruto", "Second", 2)
    add_clip(service, "naruto", "First", 3)

    assert get_values(service.list_popular_clips(2, 0), "title") == ["First", "Second"]
    assert get_values(service.list_popular_clips(2, 2), "title") == ["Third"]


##SECTION - a bad limit or offset raises, like the other lists
def test_popular_bad_pagination_raises():
    service, cache = make_service()

    bad_pages = [(0, 0), (101, 0), (10, -1)]

    for limit, offset in bad_pages:
        with pytest.raises(InvalidPaginationError):
            service.list_popular_clips(limit, offset)



#! POPULAR CLIPS CACHE TEST

##SECTION - the second call comes from the cache, so a new download doesn't show yet
def test_popular_second_call_is_cached():
    service, cache = make_service()
    clip = add_clip(service, "naruto", "Rasengan", 1)
    service.list_popular_clips(10, 0)

    service.clips.increment_downloads(clip["id"])

    assert get_values(service.list_popular_clips(10, 0), "download_count") == [1]


##SECTION - uploading a clip clears the cached list
def test_upload_clears_popular_cache():
    service, cache = make_service()
    service.list_popular_clips(10, 0)
    assert cache.get("clips:_popular:10:0") == []

    service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")

    assert cache.get("clips:_popular:10:0") is None


##SECTION - approving a clip makes it appear, and deleting it makes it disappear
def test_approve_and_delete_clear_popular_cache():
    service, cache = make_service()
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video")
    assert service.list_popular_clips(10, 0) == []

    service.approve_clip(clip["id"])
    assert get_values(service.list_popular_clips(10, 0), "title") == ["Rasengan"]

    service.delete_clip(clip["id"])
    assert service.list_popular_clips(10, 0) == []


##SECTION - a show with the slug "popular" doesn't share its cached list with this one
def test_show_called_popular_has_its_own_cache():
    service, cache = make_service()
    service.create_show("popular", "Popular")
    add_clip(service, "popular", "From the show", 1)
    add_clip(service, "naruto", "Rasengan", 2)

    # go around twice: the first time fills the cache, the second time reads from it
    for turn in range(2):
        assert get_values(service.list_popular_clips(10, 0), "title") == ["Rasengan", "From the show"]
        assert get_values(service.list_clips("popular", 10, 0), "title") == ["From the show"]


##SECTION - it works without a cache too
def test_popular_without_cache():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())
    service.create_show("naruto", "Naruto")
    clip = add_clip(service, "naruto", "Rasengan", 1)
    service.list_popular_clips(10, 0)

    service.clips.increment_downloads(clip["id"])

    assert get_values(service.list_popular_clips(10, 0), "download_count") == [2]
