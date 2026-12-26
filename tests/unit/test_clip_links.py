import pytest

from app.cache import InMemoryCache
from app.errors import (
    ClipNotFoundError,
    InvalidFileError,
    InvalidSlugError,
    ShowNotFoundError,
    StoredFileNotFoundError,
)
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - builds a service with a show called "naruto", and one file that is in storage but has no clip yet
def make_service():
    storage = InMemoryFileStorage()
    storage.save("naruto/rasengan.mp4", b"video-bytes")
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), storage, InMemoryCache())
    service.create_show("naruto", "Naruto")
    return service


#! PREVIEW LINK TEST

##SECTION - an approved clip gives a link, and it does not count as a download
def test_preview_url_does_not_count():
    service = make_service()
    clip = service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    url = service.get_clip_preview_url(clip["id"])

    assert url == "memory://naruto/rasengan.mp4"
    assert service.clips.get(clip["id"])["download_count"] == 0


##SECTION - a pending clip is hidden, but the admin can preview it
def test_preview_url_pending_clip():
    service = make_service()
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    with pytest.raises(ClipNotFoundError):
        service.get_clip_preview_url(clip["id"])

    assert service.get_clip_preview_url(clip["id"], include_pending=True) == "memory://" + clip["file_key"]


##SECTION - a clip that isn't there raises
def test_preview_url_missing_clip_raises():
    service = make_service()

    with pytest.raises(ClipNotFoundError):
        service.get_clip_preview_url(99)



#! DOWNLOAD LINK TEST

##SECTION - the link has the file name, and every link counts as a download
def test_download_url_counts():
    service = make_service()
    clip = service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    url = service.get_clip_download_url(clip["id"])
    service.get_clip_download_url(clip["id"])

    assert url == "memory://naruto/rasengan.mp4?download=rasengan.mp4"
    assert service.clips.get(clip["id"])["download_count"] == 2


##SECTION - a pending clip is hidden and doesn't count, but the admin can get a link
def test_download_url_pending_clip():
    service = make_service()
    clip = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    with pytest.raises(ClipNotFoundError):
        service.get_clip_download_url(clip["id"])

    assert service.clips.get(clip["id"])["download_count"] == 0

    service.get_clip_download_url(clip["id"], include_pending=True)

    assert service.clips.get(clip["id"])["download_count"] == 1


##SECTION - a clip that isn't there raises
def test_download_url_missing_clip_raises():
    service = make_service()

    with pytest.raises(ClipNotFoundError):
        service.get_clip_download_url(99)



#! REGISTER CLIP TEST

##SECTION - the clip is approved right away and has the right info
def test_register_clip_creates_approved_clip():
    service = make_service()

    clip = service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    assert clip["title"] == "Rasengan"
    assert clip["file_key"] == "naruto/rasengan.mp4"
    assert clip["size_bytes"] == len(b"video-bytes")
    assert clip["status"] == "approved"
    assert clip["download_count"] == 0


##SECTION - registering clears the cached lists, so the clip appears
def test_register_clip_clears_clips_cache():
    service = make_service()
    assert service.list_clips("naruto", 10, 0) == []

    service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    assert len(service.list_clips("naruto", 10, 0)) == 1


##SECTION - a show that doesn't exist raises
def test_register_clip_missing_show_raises():
    service = make_service()

    with pytest.raises(ShowNotFoundError):
        service.register_clip("jjk", "Rasengan", "naruto/rasengan.mp4")


##SECTION - no show at all raises
def test_register_clip_no_show_slug_raises():
    service = make_service()

    with pytest.raises(InvalidSlugError):
        service.register_clip(None, "Rasengan", "naruto/rasengan.mp4")


##SECTION - a file that isn't in storage raises, and no clip is made
def test_register_clip_missing_file_raises():
    service = make_service()

    with pytest.raises(StoredFileNotFoundError):
        service.register_clip("naruto", "Rasengan", "naruto/missing.mp4")

    assert service.list_clips("naruto", 10, 0) == []


##SECTION - the same file can't be registered twice
def test_register_clip_duplicate_key_raises():
    service = make_service()
    service.register_clip("naruto", "Rasengan", "naruto/rasengan.mp4")

    with pytest.raises(InvalidFileError):
        service.register_clip("naruto", "Again", "naruto/rasengan.mp4")

    assert len(service.list_clips("naruto", 10, 0)) == 1


##SECTION - a bad key raises, even if a file with that key is in storage
def test_register_clip_bad_key_raises():
    service = make_service()

    for bad_key in [None, "", 5, "/naruto/a.mp4", "naruto/../a.mp4"]:
        service.storage.save(str(bad_key), b"video-bytes")

        with pytest.raises(InvalidFileError):
            service.register_clip("naruto", "Rasengan", bad_key)


##SECTION - no title raises
def test_register_clip_no_title_raises():
    service = make_service()

    with pytest.raises(InvalidFileError):
        service.register_clip("naruto", None, "naruto/rasengan.mp4")
