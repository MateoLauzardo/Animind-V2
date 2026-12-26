from abc import ABC, abstractmethod
from app.errors import StoredFileNotFoundError, InvalidFileError



##!SECTION the video files themselves. In the real app they live in MinIO. 
# The in-memory version is the fake used for tests.

class FileStorage(ABC):
        
    @abstractmethod
    def save(self, key, data):
        pass 
    
    @abstractmethod
    def read(self, key):
        pass 
    
    @abstractmethod
    def delete(self, key):
        pass 
    
    @abstractmethod
    def exists(self, key):
        pass 
    
    # how many bytes the file is, without reading the whole file
    @abstractmethod
    def size(self, key):
        pass 
    
    # a temporary link to the file. With a download_name the browser saves the file instead of playing it
    @abstractmethod
    def url(self, key, expires_seconds=3600, download_name=None):
        pass 
    


# this is the fake / in memory version 
class InMemoryFileStorage(FileStorage):
    
    
    def __init__(self):
        self.hashmap = {} # keys -> bytes 
        
    
    def save(self, key, data):
        
        if key is None:
            raise InvalidFileError("key cannot be None")
        else:
            self.hashmap[key] = data
    
    
    def read(self, key):
        
        if key not in self.hashmap:
            raise StoredFileNotFoundError(key) 
        else:
            return self.hashmap[key]
    
    
    def delete(self, key):
        if key not in self.hashmap:
            raise StoredFileNotFoundError(key) 
        else:
            del self.hashmap[key]
    
    
    def exists(self, key):
        if key not in self.hashmap:
            return False 
        else:
            return True 
    
    
    def size(self, key):
        return len(self.read(key))
    
    
    # a fake link, it only shows which key and name were asked for
    def url(self, key, expires_seconds=3600, download_name=None):
        
        link = f"memory://{key}"
        
        if download_name is not None:
            link += f"?download={download_name}"
        
        return link
     
    
    
    
    