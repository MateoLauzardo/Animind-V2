import os

import psycopg
import pytest

from app.config import get_database_url
from app.errors import ClipNotFoundError, ShowNotFoundError
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository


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



#! SET THUMBNAIL TEST (real Postgres)

##SECTION - the key is saved, a new one replaces it, and other shows don't change
def test_set_show_thumbnail(shows):
    first = shows.create("one-piece", "One Piece")
    second = shows.create("naruto", "Naruto")

    shows.set_thumbnail(first["id"], "thumbnails/shows/old.jpg")
    updated = shows.set_thumbnail(first["id"], "thumbnails/shows/one-piece.jpg")

    assert updated == {"id": 1, "slug": "one-piece", "title": "One Piece",
                       "thumbnail_key": "thumbnails/shows/one-piece.jpg"}
    assert shows.get(first["id"]) == updated
    assert shows.get(second["id"])["thumbnail_key"] is None


##SECTION - same thing for a clip, and nothing else about the clip changes
def test_set_clip_thumbnail(shows, clips):
    show = shows.create("one-piece", "One Piece")
    first = clips.create(show["id"], "Episode 25", "one-piece/25.mp4", 100)
    second = clips.create(show["id"], "Clip 2", "one-piece/2.mp4", 100)

    updated = clips.set_thumbnail(first["id"], "thumbnails/clips/1.jpg")

    first["thumbnail_key"] = "thumbnails/clips/1.jpg"
    assert updated == first
    assert clips.get(first["id"]) == first
    assert clips.get(second["id"])["thumbnail_key"] is None


##SECTION - an id that doesn't exist raises our error
def test_set_thumbnail_missing_id_raises(shows, clips):

    with pytest.raises(ShowNotFoundError):
        shows.set_thumbnail(99, "a.jpg")

    with pytest.raises(ClipNotFoundError):
        clips.set_thumbnail(99, "a.jpg")
