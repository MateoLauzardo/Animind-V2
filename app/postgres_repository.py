import psycopg
from psycopg.rows import dict_row

from app.errors import DuplicateSlugError, ShowNotFoundError, InvalidSlugError, ClipNotFoundError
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
            
        
        
        
        
        
        
class PostgresClipRepository(ClipRepository):
    
    def __init__(self, database_url):
        self.database_url = database_url
        
    
    # create clip  
    def create(self, show_id, title, file_key, size_bytes, duration_seconds = None):
                
        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:

                try:
                    cur.execute(
                        "INSERT INTO clips (show_id, title, file_key, size_bytes, duration_seconds) "
                        "VALUES (%s, %s, %s, %s, %s) RETURNING *",
                        (show_id, title, file_key, size_bytes, duration_seconds),
                    )

                # if other show was there 
                except psycopg.errors.ForeignKeyViolation:
                    raise ShowNotFoundError(show_id)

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
    def list_by_show(self, show_id, limit, offset):
        
        with psycopg.connect(self.database_url, row_factory=dict_row) as conn:
            with conn.cursor() as cur:
                
                cur.execute(
                    "SELECT * from clips WHERE show_id = (%s) ORDER BY id LIMIT %s OFFSET %s", (show_id, limit, offset,)
                )
                
                clips = cur.fetchall()
                
                return clips 
                        

            
     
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

        