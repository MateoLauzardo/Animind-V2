import pytest

from app.errors import (
    DuplicateSlugError,
    FileTooLargeError,
    InvalidFileError,
    InvalidSlugError,
    ShowNotFoundError,
    InvalidPaginationError

)
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


# builds a fresh service (and hands back the storage so tests can look inside it)
def make_service():
    storage = InMemoryFileStorage()
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), storage)
    return service, storage


#! CREATE SHOW TEST

##SECTION - a good slug creates the show
def test_create_show_returns_show():
    service, storage = make_service()

    show = service.create_show("naruto", "Naruto")

    assert show["slug"] == "naruto"
    assert show["title"] == "Naruto"
    assert show["id"] == 1


##SECTION - a bad slug raises and creates nothing
def test_create_show_bad_slug_raises():
    service, storage = make_service()

    with pytest.raises(InvalidSlugError):
        service.create_show("Bad Slug", "Naruto")


##SECTION - same slug twice raises (the repository does this check)
def test_create_show_duplicate_slug_raises():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    with pytest.raises(DuplicateSlugError):
        service.create_show("naruto", "Duplicate")



#! UPLOAD CLIP TEST

##SECTION - the video bytes end up in storage
def test_upload_clip_saves_bytes_in_storage():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    clip = service.upload_clip("naruto", "Rasengan", "rasengan.mp4", b"video-bytes")

    # the clip remembers the key, and the key opens the file
    assert storage.read(clip["file_key"]) == b"video-bytes"


##SECTION - the clip row is linked to the right show and has the right info
def test_upload_clip_creates_clip_for_show():
    service, storage = make_service()
    show = service.create_show("naruto", "Naruto")

    clip = service.upload_clip("naruto", "Rasengan", "rasengan.mp4", b"video-bytes")

    assert clip["show_id"] == show["id"]
    assert clip["title"] == "Rasengan"
    assert clip["size_bytes"] == len(b"video-bytes")
    assert clip["download_count"] == 0


##SECTION - uploading to a show that doesn't exist raises
def test_upload_clip_missing_show_raises():
    service, storage = make_service()

    with pytest.raises(ShowNotFoundError):
        service.upload_clip("naruto", "Rasengan", "rasengan.mp4", b"video-bytes")


##SECTION - a non-mp4 raises and NOTHING is saved to storage
def test_upload_clip_bad_file_saves_nothing():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    with pytest.raises(InvalidFileError):
        service.upload_clip("naruto", "Bad", "bad.mov", b"video-bytes")

    # nothing was saved, so the clip list is empty too
    assert service.clips.list_by_show(1, limit=10, offset=0) == []


##SECTION - empty data raises
def test_upload_clip_empty_data_raises():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    with pytest.raises(InvalidFileError):
        service.upload_clip("naruto", "Empty", "empty.mp4", b"")


##SECTION - a file over the limit raises (we shrink the limit so the test stays small)
def test_upload_clip_too_large_raises(monkeypatch):
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    # monkeypatch swaps the constant ONLY for this test
    monkeypatch.setattr("app.service.MAX_CLIP_BYTES", 10)

    with pytest.raises(FileTooLargeError):
        service.upload_clip("naruto", "Big", "big.mp4", b"x" * 11)


##SECTION - two uploads with the same filename don't overwrite each other
def test_upload_clip_same_filename_gets_different_keys():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")

    first = service.upload_clip("naruto", "One", "clip.mp4", b"first")
    second = service.upload_clip("naruto", "Two", "clip.mp4", b"second")

    assert first["file_key"] != second["file_key"]
    assert storage.read(first["file_key"]) == b"first"
    assert storage.read(second["file_key"]) == b"second"



#! LIST SHOWS TEST

##SECTION - list_shows returns the shows we created
def test_list_shows_returns_shows():
    service, storage = make_service()
    service.create_show("naruto", "Naruto")
    service.create_show("jjk", "Jujutsu Kaisen")

    shows = service.list_shows(10, 0)

    slugs = []
    for show in shows:
        slugs.append(show["slug"])

    assert slugs == ["naruto", "jjk"]


##SECTION - no shows gives an empty list, not an error
def test_list_shows_empty_returns_empty_list():
    service, storage = make_service()

    assert service.list_shows(10, 0) == []


##SECTION - limit and offset are respected
def test_list_shows_paginates():
    service, storage = make_service()
    service.create_show("one-piece", "One Piece")
    service.create_show("jjk", "Jujutsu Kaisen")
    service.create_show("naruto", "Naruto")

    shows = service.list_shows(2, 1)

    slugs = []
    for show in shows:
        slugs.append(show["slug"])

    assert slugs == ["jjk", "naruto"]


##SECTION - a bad limit or offset raises
def test_list_shows_bad_pagination_raises():
    service, storage = make_service()

    with pytest.raises(InvalidPaginationError):
        service.list_shows(0, 0)

    with pytest.raises(InvalidPaginationError):
        service.list_shows(10, -1)