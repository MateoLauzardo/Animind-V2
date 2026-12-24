import os

import psycopg
import pytest

from app.config import get_database_url
from app.errors import ClipNotFoundError
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository


##SECTION - these tests need a REAL Postgres, so skip them all if DATABASE_URL isn't set
pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL is not set, so there is no Postgres to test against",
)


##SECTION - same clean start as the other Postgres tests: empty tables, ids start at 1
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



#! CLIP STATUS TEST (real Postgres)

##SECTION - a new clip starts as pending
def test_new_clip_is_pending(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")

    clip = clips.create(show["id"], "Domain expansion", "jjk/a.mp4", 100)

    assert clip["status"] == "pending"


##SECTION - approve changes the status and returns the clip
def test_approve_sets_status_approved(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    clip = clips.create(show["id"], "Domain expansion", "jjk/a.mp4", 100)

    approved = clips.approve(clip["id"])

    assert approved["status"] == "approved"
    assert clips.get(clip["id"])["status"] == "approved"


##SECTION - approving a clip that isn't there raises
def test_approve_missing_clip_raises(clips):

    with pytest.raises(ClipNotFoundError):
        clips.approve(99)


##SECTION - approving twice is harmless
def test_approve_twice_is_fine(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    clip = clips.create(show["id"], "Domain expansion", "jjk/a.mp4", 100)

    clips.approve(clip["id"])
    again = clips.approve(clip["id"])

    assert again["status"] == "approved"


##SECTION - list_by_status only returns clips with that status, in id order
def test_list_by_status_filters(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    first = clips.create(show["id"], "One", "jjk/a.mp4", 100)
    clips.create(show["id"], "Two", "jjk/b.mp4", 100)
    clips.create(show["id"], "Three", "jjk/c.mp4", 100)
    clips.approve(first["id"])

    pending = clips.list_by_status("pending", limit=10, offset=0)

    titles = []
    for clip in pending:
        titles.append(clip["title"])

    assert titles == ["Two", "Three"]


##SECTION - list_by_status respects limit and offset
def test_list_by_status_paginates(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    clips.create(show["id"], "One", "jjk/a.mp4", 100)
    clips.create(show["id"], "Two", "jjk/b.mp4", 100)
    clips.create(show["id"], "Three", "jjk/c.mp4", 100)

    page = clips.list_by_status("pending", limit=1, offset=1)

    assert len(page) == 1
    assert page[0]["title"] == "Two"


##SECTION - list_by_status covers every show, not just one
def test_list_by_status_spans_all_shows(shows, clips):
    jjk = shows.create("jjk", "Jujutsu Kaisen")
    naruto = shows.create("naruto", "Naruto")
    clips.create(jjk["id"], "One", "jjk/a.mp4", 100)
    clips.create(naruto["id"], "Two", "naruto/b.mp4", 100)

    assert len(clips.list_by_status("pending", limit=10, offset=0)) == 2


##SECTION - list_by_show can filter by status, and no status means everything
def test_list_by_show_status_filter(shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    first = clips.create(show["id"], "One", "jjk/a.mp4", 100)
    clips.create(show["id"], "Two", "jjk/b.mp4", 100)
    clips.approve(first["id"])

    approved = clips.list_by_show(show["id"], limit=10, offset=0, status="approved")
    everything = clips.list_by_show(show["id"], limit=10, offset=0)

    assert len(approved) == 1
    assert approved[0]["title"] == "One"
    assert len(everything) == 2


##SECTION - the database itself rejects a status that isn't pending or approved
def test_database_rejects_bad_status(db_url, shows, clips):
    show = shows.create("jjk", "Jujutsu Kaisen")
    clip = clips.create(show["id"], "One", "jjk/a.mp4", 100)

    with pytest.raises(psycopg.errors.CheckViolation):
        with psycopg.connect(db_url) as conn:
            conn.execute("UPDATE clips SET status = 'banana' WHERE id = %s", (clip["id"],))