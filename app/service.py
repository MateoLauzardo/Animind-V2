

from app.validation import validate_slug
from app.errors import FileTooLargeError, InvalidFileError, InvalidSlugError, ClipNotFoundError
import uuid
from app.validation import validate_slug, validate_video, validate_size, validate_pagination

MAX_CLIP_BYTES = 100 * 1024 * 1024

# how long a cached list is kept before we ask the repository again
SHOWS_CACHE_SECONDS = 60
CLIPS_CACHE_SECONDS = 60




class ClipService():

    
    #!SECTION - important, passing in multiple instances / objects 
    def __init__(self, shows, clips, storage, cache=None):
        self.shows = shows  # any ShowRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.clips = clips # any ClipRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.storage = storage  # any FileStorage (in-memory now, S3 later) ALL INHERTING FROM main.py 
        self.cache = cache  # any Cache (in-memory or Redis), or None which means nothing is cached
        
    
    
    # -----------------------------------------------------------------------------

    
    
    
    #!SECTION - important, runs function, if function returns it STOPS and raises NOT creating show. 
    def create_show(self, slug, title):
        
        validate_slug(slug)
        
        # create show 
        new_show = self.shows.create(slug, title)
        
        # the cached show lists are now out of date, so clear them
        if self.cache is not None:
            self.cache.delete_prefix("shows:")
        
        return new_show
        
    

    def list_shows(self, limit, offset):
        
        validate_pagination(limit, offset)
        
        # every page has its own key
        key = f"shows:{limit}:{offset}"
        
        # look in the cache first
        # "is not None" matters, because an empty list is a real answer too
        if self.cache is not None:
            cached = self.cache.get(key)
            if cached is not None:
                return cached
        
        # not in the cache, so ask the repository and remember the answer
        shows = self.shows.list(limit, offset)
        
        if self.cache is not None:
            self.cache.set(key, shows, SHOWS_CACHE_SECONDS)
        
        return shows
    


    # -----------------------------------------------------------------------------



    #!SECTION - important, upload one video clip to one show
    # order matters: find show -> validate -> save the file -> save the clip row
    # validate BEFORE saving so a bad upload leaves nothing behind in storage
    # the file_key links the two: the clip row remembers it, storage uses it to find the video
    def upload_clip(self, show_slug, title, filename, data):
        
        # 1.) find the show (raises ShowNotFoundError if missing)
        show = self.shows.get_by_slug(show_slug)
        
        # 2.) check it's a real .mp4 and not too big
        validate_video(filename, data)
        validate_size(data, MAX_CLIP_BYTES)
        
        # 3.) unique key: show slug + random id
        file_key = f"{show['slug']}/{uuid.uuid4().hex}.mp4"
        
        # 4.) save the bytes
        self.storage.save(file_key, data)
        
        # 5.) save the clip row, pointing at the stored file
        new_clip = self.clips.create(show["id"], title, file_key, len(data))
        
        # 6.) the cached clip lists may be out of date, so clear them
        if self.cache is not None:
            self.cache.delete_prefix("clips:")
        
        return new_clip
    
    

    def list_clips(self, slug, limit, offset):

        validate_pagination(limit, offset)

        # check the show exists BEFORE the cache, so a missing show always raises and is never cached
        show = self.shows.get_by_slug(slug)

        key = f"clips:{slug}:{limit}:{offset}"

        # look in the cache first
        if self.cache is not None:
            cached = self.cache.get(key)
            if cached is not None:
                return cached

        # not in the cache, so ask the repository and remember the answer
        clips = self.clips.list_by_show(show["id"], limit, offset, status="approved")

        if self.cache is not None:
            self.cache.set(key, clips, CLIPS_CACHE_SECONDS)

        return clips
        
    
    
    ##SECTION - get a clip's video bytes and add 1 to its download count
    # read the file FIRST, so a missing file doesn't count as a download
    def download_clip(self, clip_id, include_pending=False):

        clip = self.clips.get(clip_id)

        if clip["status"] != "approved" and not include_pending:
            raise ClipNotFoundError(clip_id)

        data = self.storage.read(clip["file_key"])

        self.clips.increment_downloads(clip_id)

        return clip, data



    ##SECTION - delete a clip row and its video file
    def delete_clip(self, clip_id):

        deleted = self.clips.delete(clip_id)

        # clear the cached clip lists right after the row is gone,
        # so the clip disappears even if deleting the file below fails
        if self.cache is not None:
            self.cache.delete_prefix("clips:")

        if self.storage.exists(deleted["file_key"]):
            self.storage.delete(deleted["file_key"])

        return deleted
    

     
    def list_pending_clips(self, limit, offset):
        validate_pagination(limit, offset)
        return self.clips.list_by_status("pending", limit, offset)

    def approve_clip(self, clip_id):

        approved = self.clips.approve(clip_id)

        # the clip is public now, so clear the cached clip lists to make it appear
        if self.cache is not None:
            self.cache.delete_prefix("clips:")

        return approved