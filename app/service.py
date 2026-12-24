

from app.validation import validate_slug
from app.errors import FileTooLargeError, InvalidFileError, InvalidSlugError, ClipNotFoundError
import uuid
from app.validation import validate_slug, validate_video, validate_size, validate_pagination

MAX_CLIP_BYTES = 100 * 1024 * 1024




class ClipService():

    
    #!SECTION - important, passing in multiple instances / objects 
    def __init__(self, shows, clips, storage):
        self.shows = shows  # any ShowRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.clips = clips # any ClipRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.storage = storage  # any FileStorage (in-memory now, S3 later) ALL INHERTING FROM main.py 
        
    
    
    # -----------------------------------------------------------------------------

    
    
    
    #!SECTION - important, runs function, if function returns it STOPS and raises NOT creating show. 
    def create_show(self, slug, title):
        
        validate_slug(slug)
        
        # create show 
        return self.shows.create(slug, title)
        
    

    def list_shows(self, limit, offset):
        
        validate_pagination(limit, offset)
        
        return self.shows.list(limit, offset)
    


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
        return self.clips.create(show["id"], title, file_key, len(data))
    
    

    def list_clips(self, slug, limit, offset):

        validate_pagination(limit, offset)

        show = self.shows.get_by_slug(slug)

        return self.clips.list_by_show(show["id"], limit, offset, status="approved")
        
    
    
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

        if self.storage.exists(deleted["file_key"]):
            self.storage.delete(deleted["file_key"])

        return deleted
    

     
    def list_pending_clips(self, limit, offset):
        validate_pagination(limit, offset)
        return self.clips.list_by_status("pending", limit, offset)

    def approve_clip(self, clip_id):
        return self.clips.approve(clip_id)