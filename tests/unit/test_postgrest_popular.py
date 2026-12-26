import os

import psycopg
import pytest

from app.config import get_database_url
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - these tests need a REAL Postgres, so skip them all if DATABASE_URL isn't set
pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL is not set, so there is no Postgres to test against",
)


##SECTION - gives every test the same clean start: empty tables and ids starting at 1 again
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


# creates and approves a clip, then downloads it "downloads" times
def add_clip(clips, show, title, downloads):
    clip = clips.create(show["id"], title, f"clips/{title}.mp4", 100)
    clips.approve(clip["id"])
    for turn in range(downloads):
        clips.increment_downloads(clip["id"])
    return clip


# pulls one field out of every item, so the asserts are easy to read
def get_values(items, field):
    values = []
    for item in items:
        values.append(item[field])
    return values



#! SHOWS BY ID TEST (real Postgres)

##SECTION - only the shows we ask for come back, and an id that doesn't exist is left out
def test_list_by_ids_returns_only_those_shows(shows):
    shows.create("one-piece", "One Piece")
    shows.create("jjk", "Jujutsu Kaisen")
    shows.create("naruto", "Naruto")

    assert get_values(shows.list_by_ids([3, 1, 99]), "slug") == ["one-piece", "naruto"]
    assert shows.list_by_ids([]) == []



#! POPULAR CLIPS TEST (real Postgres)

##SECTION - most downloads first, and the lowest id first when they are equal
def test_popular_order_and_ties(shows, clips):
    first_show = shows.create("one-piece", "One Piece")
    second_show = shows.create("naruto", "Naruto")
    add_clip(clips, first_show, "tie-a", 1)
    add_clip(clips, second_show, "top", 3)
    add_clip(clips, second_show, "tie-b", 1)

    assert get_values(clips.list_popular(10, 0), "title") == ["top", "tie-a", "tie-b"]


##SECTION - a pending clip is left out, even with the most downloads
def test_popular_leaves_out_pending_clips(shows, clips):
    show = shows.create("naruto", "Naruto")
    add_clip(clips, show, "approved", 1)
    pending = clips.create(show["id"], "pending", "clips/pending.mp4", 100)
    clips.increment_downloads(pending["id"])
    clips.increment_downloads(pending["id"])

    assert get_values(clips.list_popular(10, 0), "title") == ["approved"]


##SECTION - no clips gives an empty list
def test_popular_empty_returns_empty_list(clips):

    assert clips.list_popular(10, 0) == []


##SECTION - limit and offset pick the right page
def test_popular_paginates(shows, clips):
    show = shows.create("naruto", "Naruto")
    add_clip(clips, show, "third", 0)
    add_clip(clips, show, "second", 1)
    add_clip(clips, show, "first", 2)

    assert get_values(clips.list_popular(2, 0), "title") == ["first", "second"]
    assert get_values(clips.list_popular(2, 2), "title") == ["third"]


##SECTION - the service on top of Postgres adds the slug and title of each clip's show
def test_popular_service_adds_show_names(shows, clips):
    service = ClipService(shows, clips, InMemoryFileStorage())
    first_show = shows.create("one-piece", "One Piece")
    second_show = shows.create("naruto", "Naruto")
    add_clip(clips, first_show, "gear-5", 1)
    add_clip(clips, second_show, "rasengan", 2)

    popular = service.list_popular_clips(10, 0)

    assert get_values(popular, "show_slug") == ["naruto", "one-piece"]
    assert get_values(popular, "show_title") == ["Naruto", "One Piece"]
