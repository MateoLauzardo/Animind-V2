import os
import threading

import psycopg
import pytest

from app.config import get_database_url
from app.errors import ClipNotFoundError, DuplicateSlugError, InvalidFileError, ShowNotFoundError
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository


##SECTION - these tests need a REAL Postgres, so skip them all if DATABASE_URL isn't set
# without this, pytest would fail on machines (or CI jobs) that have no database
pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL is not set, so there is no Postgres to test against",
)


##SECTION - gives every test the same clean start: empty tables and ids starting at 1 again
# RESTART IDENTITY resets the id counters, so the first show is id 1 again
@pytest.fixture
def db_url():
    url = get_database_url()

    with psycopg.connect(url) as conn:
        conn.execute("TRUNCATE clips, shows RESTART IDENTITY")

    return url


@pytest.fixture
def shows(db_url):
    return PostgresShowRepository(db_url)


@pytest.fixture
def clips(db_url):
    return PostgresClipRepository(db_url)



#! SHOW TEST (real Postgres)

##SECTION - ids start at 1 and count up in order
def test_create_show_gives_ids_in_order(shows):

    first = shows.create("one-piece", "One Piece")
    second = shows.create("jjk", "Jujutsu Kaisen")

    assert first["id"] == 1
    assert second["id"] == 2


##SECTION - the returned show has all four fields
def test_create_show_returns_all_fields(shows):

    show = shows.create("naruto", "Naruto")

    assert show == {"id": 1, "slug": "naruto", "title": "Naruto", "thumbnail_key": None}


##SECTION - same slug twice raises our error, not a raw database error
def test_duplicate_slug_raises(shows):

    shows.create("jjk", "Jujutsu Kaisen")

    with pytest.raises(DuplicateSlugError):
        shows.create("jjk", "Duplicate")


##SECTION - get by id
def test_get_show_by_id(shows):

    first = shows.create("one-piece", "One Piece")

    assert shows.get(first["id"]) == first


##SECTION - getting an id that isn't there raises
def test_get_missing_show_raises(shows):

    with pytest.raises(ShowNotFoundError):
        shows.get(99)


##SECTION - get by slug
def test_get_show_by_slug(shows):

    first = shows.create("jjk", "Jujutsu Kaisen")

    assert shows.get_by_slug("jjk") == first


##SECTION - getting a slug that isn't there raises
def test_get_missing_slug_raises(shows):

    shows.create("jjk", "Jujutsu Kaisen")

    with pytest.raises(ShowNotFoundError):
        shows.get_by_slug("naruto")


##SECTION - list respects limit and offset, in id order
def test_list_shows_paginates(shows):

    shows.create("one-piece", "One Piece")
    shows.create("jjk", "Jujutsu Kaisen")
    shows.create("naruto", "Naruto")

    page = shows.list(limit=2, offset=1)

    slugs = []
    for show in page:
        slugs.append(show["slug"])

    assert slugs == ["jjk", "naruto"]


##SECTION - no shows gives an empty list
def test_list_shows_empty_returns_empty_list(shows):

    assert shows.list(limit=10, offset=0) == []



#! CLIP TEST (real Postgres)

##NOTE - a clip needs a real show first, because of the foreign key


##SECTION - new clips start with 0 downloads
def test_create_clip_starts_with_zero_downloads(shows, clips):
    show = shows.create("one-piece", "One Piece")

    clip = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clip["id"] == 1
    assert clip["show_id"] == show["id"]
    assert clip["download_count"] == 0
    assert clip["duration_seconds"] == 42


##SECTION - duration is allowed to be empty
def test_create_clip_without_duration(shows, clips):
    show = shows.create("one-piece", "One Piece")

    clip = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000)

    assert clip["duration_seconds"] is None


##SECTION - a clip for a show that doesn't exist raises ShowNotFoundError
def test_create_clip_for_missing_show_raises(clips):

    with pytest.raises(ShowNotFoundError):
        clips.create(99, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)


##SECTION - get by id
def test_get_clip_by_id(shows, clips):
    show = shows.create("one-piece", "One Piece")
    first = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clips.get(first["id"]) == first


##SECTION - getting a clip that isn't there raises
def test_get_missing_clip_raises(clips):

    with pytest.raises(ClipNotFoundError):
        clips.get(99)


##SECTION - list_by_show only returns clips for that show
def test_list_by_show_only_returns_that_show(shows, clips):
    one_piece = shows.create("one-piece", "One Piece")
    jjk = shows.create("jjk", "Jujutsu Kaisen")
    clips.create(one_piece["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)
    clips.create(jjk["id"], "Domain expansion", "clips/b2.mp4", 3200000, 30)
    clips.create(one_piece["id"], "Luffy vs Kaido", "clips/c3.mp4", 8000000, 95)

    page = clips.list_by_show(one_piece["id"], limit=10, offset=0)

    titles = []
    for clip in page:
        titles.append(clip["title"])

    assert titles == ["Gear 5 reveal", "Luffy vs Kaido"]


##SECTION - list_by_show respects limit and offset
def test_list_by_show_paginates(shows, clips):
    show = shows.create("one-piece", "One Piece")
    clips.create(show["id"], "Clip A", "clips/a.mp4", 100, 1)
    clips.create(show["id"], "Clip B", "clips/b.mp4", 100, 1)
    clips.create(show["id"], "Clip C", "clips/c.mp4", 100, 1)

    page = clips.list_by_show(show["id"], limit=1, offset=1)

    assert len(page) == 1
    assert page[0]["title"] == "Clip B"


##SECTION - a show with no clips returns an empty list, not an error
def test_list_by_show_empty_returns_empty_list(shows, clips):
    show = shows.create("one-piece", "One Piece")

    assert clips.list_by_show(show["id"], limit=10, offset=0) == []


##SECTION - increment_downloads adds 1 each time and returns the new number
def test_increment_downloads_adds_one(shows, clips):
    show = shows.create("one-piece", "One Piece")
    clip = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clips.increment_downloads(clip["id"]) == 1
    assert clips.increment_downloads(clip["id"]) == 2
    assert clips.get(clip["id"])["download_count"] == 2


##SECTION - increment_downloads on a missing clip raises
def test_increment_missing_clip_raises(clips):

    with pytest.raises(ClipNotFoundError):
        clips.increment_downloads(99)


##SECTION - delete returns the clip, then it's gone
def test_delete_returns_clip_and_removes_it(shows, clips):
    show = shows.create("one-piece", "One Piece")
    created = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    deleted = clips.delete(created["id"])

    assert deleted == created
    with pytest.raises(ClipNotFoundError):
        clips.get(created["id"])


##SECTION - deleting a clip that isn't there raises
def test_delete_missing_clip_raises(clips):

    with pytest.raises(ClipNotFoundError):
        clips.delete(99)


##SECTION - IDs are never reused after a delete
def test_ids_not_reused_after_delete(shows, clips):
    show = shows.create("one-piece", "One Piece")
    clips.create(show["id"], "Clip A", "clips/a.mp4", 100, 1)
    second = clips.create(show["id"], "Clip B", "clips/b.mp4", 100, 1)

    clips.delete(second["id"])
    third = clips.create(show["id"], "Clip C", "clips/c.mp4", 100, 1)

    assert third["id"] == 3



#! CONCURRENCY TEST (the important one)

##SECTION - 50 downloads at the same moment = exactly 50
# every thread opens its OWN connection, and Postgres does the "+ 1" itself,
# so no download can be lost. no lock in our Python code is needed.
def test_increment_downloads_is_safe_with_50_at_once(shows, clips):
    show = shows.create("one-piece", "One Piece")
    clip = clips.create(show["id"], "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    def download():
        clips.increment_downloads(clip["id"])

    threads = []
    for _ in range(50):
        threads.append(threading.Thread(target=download))

    for t in threads:
        t.start()
    for t in threads:
        t.join()

    assert clips.get(clip["id"])["download_count"] == 50



#! DUPLICATE FILE TEST

##SECTION - two clips can't use the same file
def test_create_clip_duplicate_file_key_raises(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    clips.create(show["id"], "Domain expansion", "jjk/a1.mp4", 100)

    with pytest.raises(InvalidFileError):
        clips.create(show["id"], "Duplicate", "jjk/a1.mp4", 100)

    assert len(clips.list_by_show(show["id"], limit=10, offset=0)) == 1
