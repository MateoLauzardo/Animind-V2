

from app.validation import validate_slug
from app.errors import ClipNotFoundError, InvalidFileError, StoredFileNotFoundError, TooManyUploadsError
import uuid
from app.validation import validate_video, validate_size, validate_pagination, validate_storage_key
from app.validation import validate_image_key, validate_search_text

MAX_CLIP_BYTES = 100 * 1024 * 1024

# how long a cached list is kept before we ask the repository again
SHOWS_CACHE_SECONDS = 60
CLIPS_CACHE_SECONDS = 60




class ClipService():

    
    #!SECTION - important, passing in multiple instances / objects 
    def __init__(self, shows, clips, storage, cache=None,
                 upload_counter=None, upload_limit=10, upload_limit_seconds=3600):
        self.shows = shows  # any ShowRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.clips = clips # any ClipRepository (in-memory or Postgres) ALL INHERTING FROM main.py 
        self.storage = storage  # any FileStorage (in-memory now, S3 later) ALL INHERTING FROM main.py 
        self.cache = cache  # any Cache (in-memory or Redis), or None which means nothing is cached
        self.upload_counter = upload_counter  # any UploadCounter (in-memory or Redis), or None which means no upload limit
        self.upload_limit = upload_limit  # uploads per address in one period, 0 means no limit
        self.upload_limit_seconds = upload_limit_seconds  # how long one period is, 0 means no limit
        
    
    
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
        shows = self.add_thumbnail_urls(self.shows.list(limit, offset))
        
        if self.cache is not None:
            self.cache.set(key, shows, SHOWS_CACHE_SECONDS)
        
        return shows
    


    # -----------------------------------------------------------------------------



    ##SECTION - counts one upload for this address, and raises if it already used all of them
    # every try counts, also one that fails later, so bad files can't be sent without end
    def check_upload_limit(self, address):

        if self.upload_counter is None or self.upload_limit == 0 or self.upload_limit_seconds == 0:
            return

        count, seconds_left = self.upload_counter.add(address, self.upload_limit_seconds)

        if count > self.upload_limit:
            raise TooManyUploadsError(seconds_left)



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
        clips = self.add_thumbnail_urls(self.clips.list_by_show(show["id"], limit, offset, status="approved"))

        if self.cache is not None:
            self.cache.set(key, clips, CLIPS_CACHE_SECONDS)

        return clips



    ##SECTION - the most downloaded clips from every show
    # a new download doesn't clear the cache, so it can take up to 60 seconds to show here
    def list_popular_clips(self, limit, offset):

        validate_pagination(limit, offset)

        # a slug can't contain "_", so this key never mixes with the list of a show called "popular"
        key = f"clips:_popular:{limit}:{offset}"

        # look in the cache first
        if self.cache is not None:
            cached = self.cache.get(key)
            if cached is not None:
                return cached

        # not in the cache, so ask the repository and remember the answer
        clips = self.add_thumbnail_urls(self.add_show_names(self.clips.list_popular(limit, offset)))

        if self.cache is not None:
            self.cache.set(key, clips, CLIPS_CACHE_SECONDS)

        return clips



    ##SECTION - approved clips from every show whose title contains the text
    # not cached, because almost every search is a different text
    def search_clips(self, text, limit, offset):

        text = text.strip()

        validate_search_text(text)
        validate_pagination(limit, offset)

        return self.add_thumbnail_urls(self.add_show_names(self.clips.search(text, limit, offset)))



    # adds thumbnail_url to every show or clip: a temporary link to its image, or None if it has no image
    # the link lasts 1 hour and lists are cached for 60 seconds, so a cached link still works
    def add_thumbnail_urls(self, items):

        for item in items:
            # an empty key counts as no key
            if item["thumbnail_key"]:
                item["thumbnail_url"] = self.storage.url(item["thumbnail_key"])
            else:
                item["thumbnail_url"] = None

        return items



    # adds show_slug and show_title to every clip, for lists that mix clips from different shows
    # all the shows are fetched together, so a page of 100 clips doesn't make 100 queries
    def add_show_names(self, clips):

        show_ids = set()
        for clip in clips:
            show_ids.add(clip["show_id"])

        shows_by_id = {}
        for show in self.shows.list_by_ids(show_ids):
            shows_by_id[show["id"]] = show

        for clip in clips:
            show = shows_by_id[clip["show_id"]]
            clip["show_slug"] = show["slug"]
            clip["show_title"] = show["title"]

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



    ##SECTION - a temporary link to watch the clip, this does not count as a download
    def get_clip_preview_url(self, clip_id, include_pending=False):

        clip = self.clips.get(clip_id)

        if clip["status"] != "approved" and not include_pending:
            raise ClipNotFoundError(clip_id)

        return self.storage.url(clip["file_key"])



    ##SECTION - a temporary link to download the clip, and add 1 to its download count
    # make the link FIRST, so if that fails it doesn't count as a download
    def get_clip_download_url(self, clip_id, include_pending=False):

        clip = self.clips.get(clip_id)

        if clip["status"] != "approved" and not include_pending:
            raise ClipNotFoundError(clip_id)

        # the file name is the last part of the key: "naruto/rasengan.mp4" -> "rasengan.mp4"
        file_name = clip["file_key"].split("/")[-1]
        url = self.storage.url(clip["file_key"], download_name=file_name)

        self.clips.increment_downloads(clip_id)

        return url



    ##SECTION - make a clip for a file that is ALREADY in storage, only the admin can do this
    # nothing is uploaded, and the clip is approved right away
    def register_clip(self, show_slug, title, storage_key):

        # 1.) check what we were given
        validate_slug(show_slug)
        validate_storage_key(storage_key)

        if not title or not isinstance(title, str):
            raise InvalidFileError("title is required")

        # 2.) find the show (raises ShowNotFoundError if missing)
        show = self.shows.get_by_slug(show_slug)

        # 3.) the file must really be there
        if not self.storage.exists(storage_key):
            raise StoredFileNotFoundError(storage_key)

        # 4.) save the clip row (raises InvalidFileError if another clip already uses this file)
        new_clip = self.clips.create(show["id"], title, storage_key, self.storage.size(storage_key))

        # 5.) approve it, this also clears the cached clip lists
        return self.approve_clip(new_clip["id"])



    ##SECTION - choose the image of a show or a clip, only the admin can do this
    # the image must ALREADY be in storage. the old image is not deleted
    def set_show_thumbnail(self, slug, storage_key):

        validate_slug(slug)
        show = self.shows.get_by_slug(slug)

        self.check_image(storage_key)

        updated = self.shows.set_thumbnail(show["id"], storage_key)

        # the cached show lists still have the old image, so clear them
        if self.cache is not None:
            self.cache.delete_prefix("shows:")

        return self.add_thumbnail_urls([updated])[0]


    # works for pending clips too, so the image can be ready before the clip is public
    def set_clip_thumbnail(self, clip_id, storage_key):

        self.clips.get(clip_id)

        self.check_image(storage_key)

        updated = self.clips.set_thumbnail(clip_id, storage_key)

        if self.cache is not None:
            self.cache.delete_prefix("clips:")

        return self.add_thumbnail_urls([updated])[0]


    # raises if the key is bad, isn't an image, or the file isn't there
    def check_image(self, storage_key):

        validate_storage_key(storage_key)
        validate_image_key(storage_key)

        if not self.storage.exists(storage_key):
            raise StoredFileNotFoundError(storage_key)



    ##SECTION - delete a clip row, its video file and its thumbnail file
    def delete_clip(self, clip_id):

        deleted = self.clips.delete(clip_id)

        # clear the cached clip lists right after the row is gone,
        # so the clip disappears even if deleting the file below fails
        if self.cache is not None:
            self.cache.delete_prefix("clips:")

        if self.storage.exists(deleted["file_key"]):
            self.storage.delete(deleted["file_key"])

        # most clips have no thumbnail, then the key is None
        if deleted["thumbnail_key"] and self.storage.exists(deleted["thumbnail_key"]):
            self.storage.delete(deleted["thumbnail_key"])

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