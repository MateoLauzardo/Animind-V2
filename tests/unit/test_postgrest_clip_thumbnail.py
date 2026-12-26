import os
from pathlib import Path

import psycopg
import pytest

from app.config import get_database_url
from app.postgres_repository import PostgresClipRepository, PostgresShowRepository


##SECTION - these tests need a REAL Postgres, so skip them all if DATABASE_URL isn't set
pytestmark = pytest.mark.skipif(
    not os.getenv("DATABASE_URL"),
    reason="DATABASE_URL is not set, so there is no Postgres to test against",
)


##SECTION - the real SQL files, so these tests check exactly what Mateo runs
DB_FOLDER = Path(__file__).parents[2] / "db"
SCHEMA = (DB_FOLDER / "schema.sql").read_text(encoding="utf-8")
MIGRATION = (DB_FOLDER / "migration_add_clip_thumbnail.sql").read_text(encoding="utf-8")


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


##SECTION - a separate copy of the tables, so the migration tests never change the real ones
# everything happens in one transaction that is never committed, so Postgres forgets it all at the end
@pytest.fixture
def scratch():
    conn = psycopg.connect(get_database_url())

    try:
        conn.execute("CREATE SCHEMA scratch_clip_thumbnail")
        conn.execute("SET LOCAL search_path TO scratch_clip_thumbnail")
        conn.execute(SCHEMA)
        yield conn

    finally:
        conn.rollback()
        conn.close()


# finds the undo command written in the migration's comment
def get_undo():
    undo = []
    for line in MIGRATION.splitlines():
        if line.startswith("-- ALTER TABLE"):
            undo.append(line.removeprefix("-- "))

    assert len(undo) == 1
    return undo[0]


# every column of the scratch clips table, in order: name, type, can it be null, default
def get_columns(conn):
    return conn.execute(
        "SELECT column_name, data_type, is_nullable, column_default "
        "FROM information_schema.columns "
        "WHERE table_schema = 'scratch_clip_thumbnail' AND table_name = 'clips' "
        "ORDER BY ordinal_position"
    ).fetchall()


def get_column_names(conn):
    names = []
    for column in get_columns(conn):
        names.append(column[0])

    return names



#! CLIP THUMBNAIL TEST (real Postgres)

##SECTION - a clip without a thumbnail has null
def test_new_clip_has_no_thumbnail(shows, clips):
    show = shows.create("one-piece", "One Piece")

    clip = clips.create(show["id"], "Episode 25", "one-piece/25.mp4", 100)

    assert clip["thumbnail_key"] is None


##SECTION - a thumbnail key is saved and read back
def test_thumbnail_key_is_saved(db_url, shows, clips):
    show = shows.create("one-piece", "One Piece")
    clip = clips.create(show["id"], "Episode 25", "one-piece/25.mp4", 100)

    with psycopg.connect(db_url) as conn:
        conn.execute(
            "UPDATE clips SET thumbnail_key = %s WHERE id = %s",
            ("thumbnails/clips/12.jpg", clip["id"]),
        )

    assert clips.get(clip["id"])["thumbnail_key"] == "thumbnails/clips/12.jpg"



#! MIGRATION TEST (real Postgres, scratch tables)

##SECTION - the undo removes only the new column
def test_undo_removes_only_thumbnail_key(scratch):
    before = get_column_names(scratch)

    scratch.execute(get_undo())

    before.remove("thumbnail_key")
    assert get_column_names(scratch) == before


##SECTION - an old database after the migration has the same clips table as a new database
def test_migration_matches_schema(scratch):
    from_schema = get_columns(scratch)

    scratch.execute(get_undo())
    scratch.execute(MIGRATION)

    assert get_columns(scratch) == from_schema


##SECTION - clips that were there before keep their data, and get a null thumbnail
def test_migration_keeps_existing_clips(scratch):
    scratch.execute(get_undo())
    scratch.execute("INSERT INTO shows (slug, title) VALUES ('one-piece', 'One Piece')")
    scratch.execute(
        "INSERT INTO clips (show_id, title, file_key, size_bytes, download_count, status) "
        "VALUES (1, 'Episode 25', 'one-piece/25.mp4', 100, 7, 'approved')"
    )
    before = scratch.execute("SELECT * FROM clips").fetchone()

    scratch.execute(MIGRATION)

    after = scratch.execute("SELECT * FROM clips").fetchone()
    assert after == before + (None,)


##SECTION - running the migration twice is harmless, and keeps a saved key
def test_migration_twice_is_fine(scratch):
    scratch.execute("INSERT INTO shows (slug, title) VALUES ('one-piece', 'One Piece')")
    scratch.execute(
        "INSERT INTO clips (show_id, title, file_key, size_bytes, thumbnail_key) "
        "VALUES (1, 'Episode 25', 'one-piece/25.mp4', 100, 'thumbnails/clips/12.jpg')"
    )

    scratch.execute(MIGRATION)

    row = scratch.execute("SELECT thumbnail_key FROM clips").fetchone()
    assert row[0] == "thumbnails/clips/12.jpg"
