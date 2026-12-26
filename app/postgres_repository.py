import psycopg
from psycopg.rows import dict_row

from app.errors import DuplicateSlugError, ShowNotFoundError, ClipNotFoundError, InvalidFileError
from app.repository import ShowRepository, ClipRepository




class PostgresShowRepository(ShowRepository):


    def __init__(self, database_url):
        self.database_url = database_url


    # create show
    def create(self, slug, title, thumbnail_key=None):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                try:
                    cur.execute(
                        "INSERT INTO shows (slug, title, thumbnail_key) "
                        "VALUES (%s, %s, %s) RETURNING *",
                        (slug, title, thumbnail_key),
                    )

                # if other show was there
                except psycopg.errors.UniqueViolation:
                    raise DuplicateSlugError(slug)

                new_show = cur.fetchone()

            return new_show


    # get show with show_id
    def get(self, show_id):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:


                cur.execute(
                    "SELECT * from shows WHERE id = (%s)", (show_id,)
                )

                # retrieves the next single row from a query's result set and returns it as a tuple
                show = cur.fetchone()

                if show is None:
                    raise ShowNotFoundError(show_id)


                return show


    # get show with slug
    def get_by_slug(self, slug):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "SELECT * from shows WHERE slug = (%s)", (slug,)
                )

                show = cur.fetchone()

                if show is None:
                    raise ShowNotFoundError(slug)


                return show


    # list returns one page of shows in id order: it skips offset shows and returns at most limit of the ones that follow.
    def list(self, limit:int, offset:int):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                # we dont have = cuz thats for comparision like if
                # this is saying when these values r, like parameters
                cur.execute(
                    "SELECT * from shows ORDER BY id LIMIT %s OFFSET %s", (limit, offset,)
                )

                # fetchALL is a list of rows -> rows are dict()
                shows = cur.fetchall()

                return shows


    # every show whose id is in show_ids, in one query. ids that don't exist are left out
    def list_by_ids(self, show_ids):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "SELECT * from shows WHERE id = ANY(%s) ORDER BY id", (list(show_ids),)
                )

                shows = cur.fetchall()

                return shows


    # saves which image belongs to the show, a new key replaces the old one
    def set_thumbnail(self, show_id, thumbnail_key):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "UPDATE shows SET thumbnail_key = %s WHERE id = %s RETURNING *", (thumbnail_key, show_id)
                )

                show = cur.fetchone()

                if show is None:
                    raise ShowNotFoundError(show_id)

                return show






class PostgresClipRepository(ClipRepository):

    def __init__(self, database_url):
        self.database_url = database_url


    # create clip
    # NOTE - we don't pass status, the database column defaults to 'pending' so every new clip waits for approval
    def create(self, show_id, title, file_key, size_bytes, duration_seconds = None, thumbnail_key=None):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                try:
                    cur.execute(
                        "INSERT INTO clips (show_id, title, file_key, size_bytes, duration_seconds, thumbnail_key) "
                        "VALUES (%s, %s, %s, %s, %s, %s) RETURNING *",
                        (show_id, title, file_key, size_bytes, duration_seconds, thumbnail_key),
                    )

                # if other show was there
                except psycopg.errors.ForeignKeyViolation:
                    raise ShowNotFoundError(show_id)

                # two clips can't share one file
                except psycopg.errors.UniqueViolation:
                    raise InvalidFileError(f"file is already registered: {file_key}")

                new_clip = cur.fetchone()

            return new_clip


    # get clip
    def get(self, clip_id):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:


                cur.execute(
                    "SELECT * from clips WHERE id = (%s)", (clip_id,)
                )

                # retrieves the next single row from a query's result set and returns it as a tuple
                clip = cur.fetchone()

                if clip is None:
                    raise ClipNotFoundError(clip_id)


                return clip



    # list clips by show
    # NEW - status is optional. status=None means "every clip" (the old behavior), status="approved" means only approved ones
    def list_by_show(self, show_id, limit, offset, status=None):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                if status is None:
                    cur.execute(
                        "SELECT * from clips WHERE show_id = (%s) ORDER BY id LIMIT %s OFFSET %s",
                        (show_id, limit, offset,)
                    )

                else:
                    cur.execute(
                        "SELECT * from clips WHERE show_id = (%s) AND status = (%s) ORDER BY id LIMIT %s OFFSET %s",
                        (show_id, status, limit, offset,)
                    )

                clips = cur.fetchall()

                return clips



    # NEW - list clips from EVERY show that have this status (the admin uses it to see what is "pending")
    def list_by_status(self, status, limit, offset):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "SELECT * from clips WHERE status = (%s) ORDER BY id LIMIT %s OFFSET %s",
                    (status, limit, offset,)
                )

                clips = cur.fetchall()

                return clips




    # approved clips from every show, most downloads first, and the lowest id first when they are equal
    def list_popular(self, limit, offset):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "SELECT * from clips WHERE status = 'approved' "
                    "ORDER BY download_count DESC, id LIMIT %s OFFSET %s",
                    (limit, offset,)
                )

                clips = cur.fetchall()

                return clips



    # approved clips whose title contains the text in any letter case, ordered by show, then id
    # strpos looks for the exact text, so "%" and "_" are ordinary characters (in LIKE they are not)
    def search(self, text, limit, offset):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "SELECT * from clips WHERE status = 'approved' "
                    "AND strpos(lower(title), lower(%s::text)) > 0 "
                    "ORDER BY show_id, id LIMIT %s OFFSET %s",
                    (text, limit, offset,)
                )

                clips = cur.fetchall()

                return clips



    # NEW - turns a pending clip into an approved one, so the public can see it
    def approve(self, clip_id):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                # RETURNING * gives back the updated row, and fetchone() is None if no clip has that id
                cur.execute(
                    "UPDATE clips SET status = 'approved' WHERE id = (%s) RETURNING *", (clip_id,)
                )

                clip = cur.fetchone()

                if clip is None:
                    raise ClipNotFoundError(clip_id)


                return clip



    # saves which image belongs to the clip, a new key replaces the old one
    def set_thumbnail(self, clip_id, thumbnail_key):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "UPDATE clips SET thumbnail_key = %s WHERE id = %s RETURNING *", (thumbnail_key, clip_id)
                )

                clip = cur.fetchone()

                if clip is None:
                    raise ClipNotFoundError(clip_id)

                return clip



    def increment_downloads(self, clip_id):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "UPDATE clips SET download_count = download_count + 1 WHERE id = %s RETURNING download_count ",
                    (clip_id,)
                )

                clips = cur.fetchone()

                if clips is None:
                    raise ClipNotFoundError(clip_id)

                return clips["download_count"]



    # delete clip
    def delete(self, clip_id):

        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                cur.execute(
                    "DELETE FROM clips WHERE id = (%s) RETURNING *", (clip_id,)
                )

                clip = cur.fetchone()

                if clip is None:
                    raise ClipNotFoundError(clip_id)


                return clip