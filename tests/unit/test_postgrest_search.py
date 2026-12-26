import os

import psycopg
import pytest

from app.config import get_database_url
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


# creates and approves a clip, the number keeps every file key different
def add_clip(clips, show, title, number):
    clip = clips.create(show["id"], title, f"clips/{number}.mp4", 100)
    return clips.approve(clip["id"])


# searches and returns only the titles, so the asserts are easy to read
def search_titles(clips, text, limit=100, offset=0):
    titles = []
    for clip in clips.search(text, limit, offset):
        titles.append(clip["title"])
    return titles



#! SEARCH TEST (real Postgres)

##SECTION - the real example: in One Piece, "Episode 25" finds clip 12, in any letter case
def test_search_finds_clip_12(shows, clips):
    show = shows.create("one-piece", "One Piece")
    for number in range(1, 16):
        if number == 12:
            add_clip(clips, show, "Episode 25", number)
        else:
            add_clip(clips, show, f"Clip {number}", number)

    for text in ["Episode 25", "episode 25", "EPISODE 25"]:
        found = clips.search(text, 10, 0)
        assert len(found) == 1
        assert found[0]["id"] == 12

    assert search_titles(clips, "Rasengan") == []


##SECTION - % and _ and \\ and ' are ordinary characters
def test_search_special_characters(shows, clips):
    show = shows.create("one-piece", "One Piece")
    titles = ["100% power", "gear_5", "back\\slash", "Luffy's hat", "plain"]
    for number in range(len(titles)):
        add_clip(clips, show, titles[number], number)

    assert search_titles(clips, "%") == ["100% power"]
    assert search_titles(clips, "_") == ["gear_5"]
    assert search_titles(clips, "\\") == ["back\\slash"]
    assert search_titles(clips, "'") == ["Luffy's hat"]


##SECTION - ordered by show, then id. pending clips are left out, and limit and offset pick the page
def test_search_order_pending_and_pages(shows, clips):
    first_show = shows.create("one-piece", "One Piece")
    second_show = shows.create("naruto", "Naruto")
    add_clip(clips, second_show, "Fight C", 1)
    add_clip(clips, first_show, "Fight A", 2)
    add_clip(clips, first_show, "Fight B", 3)
    clips.create(first_show["id"], "Fight pending", "clips/4.mp4", 100)

    assert search_titles(clips, "fight") == ["Fight A", "Fight B", "Fight C"]
    assert search_titles(clips, "fight", limit=1, offset=1) == ["Fight B"]
