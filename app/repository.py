import threading 
from abc import ABC, abstractmethod

from app.errors import DuplicateSlugError, ShowNotFoundError, ClipNotFoundError, InvalidFileError


#Repository: the data about things, like titles, sizes and download counts. In the real app it lives in the database (Postgres). The in-memory version is the fake used for tests.


##SECTION - (ABSTARCT) FOR ALL THE SHOWS 
class ShowRepository(ABC):
        
    @abstractmethod 
    def create(self, slug, title, thumbnail_key=None):
        pass
    
    @abstractmethod
    def get(self, show_id):
        pass
    
    @abstractmethod 
    def get_by_slug(self, slug):
        pass 
    
    @abstractmethod
    def list(self, limit, offset):
        pass 

    @abstractmethod
    def list_by_ids(self, show_ids):
        pass

    @abstractmethod
    def set_thumbnail(self, show_id, thumbnail_key):
        pass
    


##SECTION - (ABSTARCT) FOR ALL THE CLIPS
class ClipRepository(ABC):
    
    @abstractmethod
    def create(self, show_id, title, file_key, size_bytes, duration_seconds = None, thumbnail_key=None):
        pass 
    
    @abstractmethod
    def get(self, clip_id):
        pass 
    
    @abstractmethod
    def list_by_show(self, show_id, limit, offset, status=None):
        pass 
        
    @abstractmethod   
    def increment_downloads(self, clip_id):
        pass 
    
    @abstractmethod
    def delete(self, clip_id):
        pass 
    
    
    @abstractmethod
    def list_by_status(self, status, limit, offset):
        pass

    @abstractmethod
    def list_popular(self, limit, offset):
        pass

    @abstractmethod
    def search(self, text, limit, offset):
        pass

    @abstractmethod
    def approve(self, clip_id):
        pass

    @abstractmethod
    def set_thumbnail(self, clip_id, thumbnail_key):
        pass



## SECTION - create, get, get_by_slug, list shows ALL in memory
#NOTE - "Slug is for urls" basically the same as title but with "-" -> one-piece
class InMemoryShowRepository(ShowRepository):
    
    def __init__(self):
        self.__id_counter = 1 
        self.__shows = {}
    
     
    def create(self, slug:str, title:str, thumbnail_key=None):
                
         
        # self.__shows = {
        #     1: {"id": 1, "slug": "one-piece", "title": "One Piece", "thumbnail_key": None},
        #     2: {"id": 2, "slug": "jjk", "title": "Jujutsu Kaisen", "thumbnail_key": "thumbs/jjk.jpg"},
        # }
        
        for show in self.__shows.values():
        
            if show["slug"] == slug:
                raise DuplicateSlugError(slug)
        
    
        # show is not created create ANOTHER dict inside dict to store it 
        self.__shows[self.__id_counter] = {
            "id": self.__id_counter,
            "slug": slug,
            "title": title,
            "thumbnail_key": thumbnail_key
        }
            
        new_id = self.__id_counter 
            
        self.__id_counter += 1
        
        
        return dict(self.__shows[new_id])
            
    
    def get(self, show_id):
        
        if show_id not in self.__shows:
            raise ShowNotFoundError(show_id)
        else:
            return dict(self.__shows[show_id])
            

    def get_by_slug(self, slug):
        
        for show in self.__shows.values():
            if show["slug"] == slug:
                return dict(show)
        
        raise ShowNotFoundError(slug)
        
        
    # this methods takes a limit and offset and starting from offset all the way to limit shows ranges of shows added 
    def list(self, limit, offset):
        
        sectioned_list = []
        
        # this sorts and returns keys 
        ids = sorted(self.__shows)
        
        for show_id in ids[offset: limit+offset]:
            sectioned_list.append(dict(self.__shows[show_id ]))
            
        return sectioned_list 


    # every show whose id is in show_ids, ids that don't exist are left out
    def list_by_ids(self, show_ids):

        matching = []
        for show_id in sorted(self.__shows):
            if show_id in show_ids:
                matching.append(dict(self.__shows[show_id]))

        return matching


    # saves which image belongs to the show, a new key replaces the old one
    def set_thumbnail(self, show_id, thumbnail_key):

        if show_id not in self.__shows:
            raise ShowNotFoundError(show_id)

        self.__shows[show_id]["thumbnail_key"] = thumbnail_key
        return dict(self.__shows[show_id])
            
        
        
## SECTION - create, get, list_by_show, increment_downloads, delete from shows ALL in memory      
class InMemoryClipRepository(ClipRepository):
    def __init__(self):
        self.__clip_dict = {}
        self.__id_counter = 1 
        self.__thread_lock = threading.Lock()



        
    def create(self, show_id, title, file_key, size_bytes, duration_seconds = None, thumbnail_key=None):
            
        #     1: {
        #     "id": 1,
        #     "show_id": 1,
        #     "title": "Gear 5 reveal",
        #     "file_key": "clips/a1.mp4",
        #     "size_bytes": 4500000,
        #     "duration_seconds": 42,
        #     "download_count": 0,
        #     "status": "pending",
        #     "thumbnail_key": "thumbnails/clips/1.jpg"
        # },
        
        # two clips can't share one file (Postgres checks this too)
        for clip in self.__clip_dict.values():
            if clip["file_key"] == file_key:
                raise InvalidFileError(f"file is already registered: {file_key}")
        
        
        self.__clip_dict[self.__id_counter] = {
            "id": self.__id_counter, 
            "show_id": show_id,
            "title": title,
            "file_key": file_key,
            "size_bytes": size_bytes,
            "duration_seconds": duration_seconds,
            "download_count": 0,
            "status": "pending",
            "thumbnail_key": thumbnail_key
        }
        
        current_id = self.__id_counter
        self.__id_counter += 1
        
        return dict(self.__clip_dict[current_id])


    
    def get(self, clip_id):
        if clip_id not in self.__clip_dict: 
            raise ClipNotFoundError(clip_id)
        else:
            return dict(self.__clip_dict[clip_id])
          
    
        
    #NOTE - Thread info in here    
    def increment_downloads(self, clip_id):
        
        #NOTE - programs get multiple request. You can have 7 threads running at once 
        # what is does is that lets say two instances are trying to update count at 
        # same time. This makes it so have to wait for one to finish than nxt one can go.
        with self.__thread_lock:

            
            if clip_id not in self.__clip_dict:
                raise ClipNotFoundError(clip_id)
            
            download_current_count = self.__clip_dict[clip_id]["download_count"]
            
            download_current_count += 1 
            
            # update count 
            self.__clip_dict[clip_id]["download_count"] = download_current_count
            
            return self.__clip_dict[clip_id]["download_count"]
        
        
    
    def delete(self, clip_id):
        
        if clip_id not in self.__clip_dict:
            raise ClipNotFoundError(clip_id)
        
        return self.__clip_dict.pop(clip_id)
        
    

    # replace list_by_show
    def list_by_show(self, show_id, limit, offset, status=None):
        list_shows = []
        for show_with_id in self.__clip_dict.values():
            if show_id == show_with_id["show_id"]:
                if status is None or show_with_id["status"] == status:
                    list_shows.append(dict(show_with_id))
        list_shows_sorted = sorted(list_shows, key=lambda clip: clip["id"])
        return list_shows_sorted[offset : offset + limit]

    # add
    def list_by_status(self, status, limit, offset):
        matching = []
        for clip in self.__clip_dict.values():
            if clip["status"] == status:
                matching.append(dict(clip))
        matching_sorted = sorted(matching, key=lambda clip: clip["id"])
        return matching_sorted[offset : offset + limit]

    # approved clips from every show, most downloads first, and the lowest id first when they are equal
    def list_popular(self, limit, offset):
        approved = []
        for clip in self.__clip_dict.values():
            if clip["status"] == "approved":
                approved.append(dict(clip))
        # the minus puts the biggest download count first
        approved_sorted = sorted(approved, key=lambda clip: (-clip["download_count"], clip["id"]))
        return approved_sorted[offset : offset + limit]

    # approved clips whose title contains the text in any letter case, ordered by show, then id
    def search(self, text, limit, offset):
        matching = []
        for clip in self.__clip_dict.values():
            if clip["status"] == "approved" and text.lower() in clip["title"].lower():
                matching.append(dict(clip))
        matching_sorted = sorted(matching, key=lambda clip: (clip["show_id"], clip["id"]))
        return matching_sorted[offset : offset + limit]

    def approve(self, clip_id):
        if clip_id not in self.__clip_dict:
            raise ClipNotFoundError(clip_id)
        self.__clip_dict[clip_id]["status"] = "approved"
        return dict(self.__clip_dict[clip_id])

    # saves which image belongs to the clip, a new key replaces the old one
    def set_thumbnail(self, clip_id, thumbnail_key):
        if clip_id not in self.__clip_dict:
            raise ClipNotFoundError(clip_id)
        self.__clip_dict[clip_id]["thumbnail_key"] = thumbnail_key
        return dict(self.__clip_dict[clip_id])
            
        
        
        






        

        
    
    