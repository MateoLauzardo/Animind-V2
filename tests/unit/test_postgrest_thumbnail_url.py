import os

import psycopg
import pytest

from app.config import get_database_url
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository
from app.s3_storage import S3FileStorage
from app.service import ClipService


##SECTION - these tests need a REAL Postgres, so skip them all if DATABASE_URL isn't set
pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL is not set, so there is no Postgres to test against",
)


##SECTION - the real parts together, starting with empty tables and ids at 1
@pytest.fixture
def service():
    url = get_database_url()

    with psycopg.connect(url) as conn:
        conn.execute("TRUNCATE clips, shows RESTART IDENTITY")

    # made-up settings are fine, because making a link doesn't contact S3
    storage = S3FileStorage("animind-test-clips", "http://localhost:9000", "test-user", "test-password")

    return ClipService(PostgresShowRepository(url), PostgresClipRepository(url), storage)



#! THUMBNAIL LINK TEST (real Postgres and real S3 links)

##SECTION - One Piece: the show and clip 12 have a link, the other clips have null, and all 15 are listed
def test_one_piece_thumbnail_links(service):
    show = service.shows.create("one-piece", "One Piece", "thumbnails/shows/one-piece.jpg")

    for number in range(1, 16):
        thumbnail_key = None
        if number == 12:
            thumbnail_key = "thumbnails/clips/12.jpg"

        clip = service.clips.create(show["id"], f"Clip {number}", f"one-piece/{number}.mp4", 100,
                                    thumbnail_key=thumbnail_key)
        service.clips.approve(clip["id"])

    show_link = service.list_shows(10, 0)[0]["thumbnail_url"]
    assert "thumbnails/shows/one-piece.jpg" in show_link
    assert "X-Amz-Expires=3600" in show_link

    clips = service.list_clips("one-piece", 100, 0)
    popular = service.list_popular_clips(100, 0)
    assert len(clips) == 15
    assert len(popular) == 15

    for clip in clips + popular:
        if clip["id"] == 12:
            assert "thumbnails/clips/12.jpg" in clip["thumbnail_url"]
            assert clip["thumbnail_key"] == "thumbnails/clips/12.jpg"
        else:
            assert clip["thumbnail_url"] is None
