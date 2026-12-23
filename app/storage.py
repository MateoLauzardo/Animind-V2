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
     
    
    
    
    