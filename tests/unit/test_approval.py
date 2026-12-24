import pytest

from app.errors import ClipNotFoundError
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - builds a service with a show called "naruto" already in it
def make_service():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())
    service.create_show("naruto", "Naruto")
    return service



#! CLIP REPOSITORY STATUS TEST (in memory)

##SECTION - a new clip starts as pending
def test_new_clip_is_pending():
    clips = InMemoryClipRepository()

    clip = clips.create(1, "Rasengan", "naruto/a.mp4", 100)

    assert clip["status"] == "pending"


##SECTION - approve changes the status and returns the clip
def test_approve_sets_status_approved():
    clips = InMemoryClipRepository()
    clip = clips.create(1, "Rasengan", "naruto/a.mp4", 100)

    approved = clips.approve(clip["id"])

    assert approved["status"] == "approved"
    assert clips.get(clip["id"])["status"] == "approved"


##SECTION - approving a clip that isn't there raises
def test_approve_missing_clip_raises():
    clips = InMemoryClipRepository()

    with pytest.raises(ClipNotFoundError):
        clips.approve(99)


##SECTION - list_by_status only returns clips with that status, in id order
def test_list_by_status_filters():
    clips = InMemoryClipRepository()
    first = clips.create(1, "One", "a.mp4", 100)
    clips.create(1, "Two", "b.mp4", 100)
    clips.create(1, "Three", "c.mp4", 100)
    clips.approve(first["id"])

    pending = clips.list_by_status("pending", limit=10, offset=0)

    titles = []
    for clip in pending:
        titles.append(clip["title"])

    assert titles == ["Two", "Three"]


##SECTION - list_by_status respects limit and offset
def test_list_by_status_paginates():
    clips = InMemoryClipRepository()
    clips.create(1, "One", "a.mp4", 100)
    clips.create(1, "Two", "b.mp4", 100)
    clips.create(1, "Three", "c.mp4", 100)

    page = clips.list_by_status("pending", limit=1, offset=1)

    assert len(page) == 1
    assert page[0]["title"] == "Two"


##SECTION - list_by_show can filter by status, and no status means everything
def test_list_by_show_status_filter():
    clips = InMemoryClipRepository()
    first = clips.create(1, "One", "a.mp4", 100)
    clips.create(1, "Two", "b.mp4", 100)
    clips.approve(first["id"])

    approved = clips.list_by_show(1, limit=10, offset=0, status="approved")
    everything = clips.list_by_show(1, limit=10, offset=0)

    assert len(approved) == 1
    assert len(everything) == 2



#! SERVICE APPROVAL TEST

##SECTION - an uploaded clip is pending, so the public list is empty
def test_uploaded_clip_is_hidden_from_public_list():
    service = make_service()

    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    assert uploaded["status"] == "pending"
    assert service.list_clips("naruto", 10, 0) == []


##SECTION - after approval it shows up in the public list
def test_approved_clip_shows_in_public_list():
    service = make_service()
    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    service.approve_clip(uploaded["id"])

    listed = service.list_clips("naruto", 10, 0)
    assert len(listed) == 1
    assert listed[0]["title"] == "Rasengan"


##SECTION - the public can't download a pending clip, it looks like it doesn't exist
def test_download_pending_clip_raises():
    service = make_service()
    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    with pytest.raises(ClipNotFoundError):
        service.download_clip(uploaded["id"])


##SECTION - a failed public download of a pending clip doesn't count as a download
def test_download_pending_clip_does_not_count():
    service = make_service()
    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    with pytest.raises(ClipNotFoundError):
        service.download_clip(uploaded["id"])

    assert service.clips.get(uploaded["id"])["download_count"] == 0


##SECTION - include_pending=True lets the admin preview a pending clip
def test_download_pending_clip_with_include_pending():
    service = make_service()
    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")

    clip, data = service.download_clip(uploaded["id"], include_pending=True)

    assert data == b"video-bytes"


##SECTION - approved clips download normally
def test_download_approved_clip_works():
    service = make_service()
    uploaded = service.upload_clip("naruto", "Rasengan", "a.mp4", b"video-bytes")
    service.approve_clip(uploaded["id"])

    clip, data = service.download_clip(uploaded["id"])

    assert data == b"video-bytes"


##SECTION - list_pending_clips only returns clips still waiting
def test_list_pending_clips_only_returns_pending():
    service = make_service()
    first = service.upload_clip("naruto", "One", "a.mp4", b"video")
    service.upload_clip("naruto", "Two", "b.mp4", b"video")
    service.approve_clip(first["id"])

    pending = service.list_pending_clips(10, 0)

    assert len(pending) == 1
    assert pending[0]["title"] == "Two"


##SECTION - list_pending_clips checks the pagination numbers
def test_list_pending_clips_bad_pagination_raises():
    from app.errors import InvalidPaginationError
    service = make_service()

    with pytest.raises(InvalidPaginationError):
        service.list_pending_clips(0, 0)


##SECTION - approving a missing clip raises
def test_approve_missing_clip_via_service_raises():
    service = make_service()

    with pytest.raises(ClipNotFoundError):
        service.approve_clip(99)