
#! Exception is base class for errors, Meaning when we run into an error we will have if statements will say "Raise X(Y)"



#SECTION - Exception is base class for errors / built in class in python. 
# Classes that inherit from it can be raised and caught with try/except.
class ClipServiceError(Exception):
    status_code = 400

    # extra response headers, most errors have none
    headers = {}

    
    # turns the error into a dict
    # so Flask can send it back as JSON
    # key str "error"
    # value "str version of the super message" 
    def to_dict(self):
        return {"error": str(self)}



#SECTION - this class is mean for duplicate error (SKU that already exists)
class DuplicateSlugError(ClipServiceError):
    status_code = 409

    def __init__(self, slug):
        
        #* private variable
        self.__slug = slug 
        
        # pass the message to Exception, which stores it in args / built in class in python. Its meant to saves the error message
        # stores the message inside the error object (in args).
        super().__init__(f"slug already exists: {slug}")

    # method anyone can call that allows u to see the private attibute slug 
    @property
    def slug(self):
        return self.__slug




class ShowNotFoundError(ClipServiceError):
    
    status_code = 404
    
    def __init__(self, slug):
        
        #* private variable
        self.__slug = slug 
        
        super().__init__(f"show not found: {slug}")
        
    @property
    def slug(self):
        return self.__slug




class ClipNotFoundError(ClipServiceError):
    
    status_code = 404
    
    def __init__(self, clip_id):
        self.__clip_id = clip_id
        
        super().__init__(f"clip not found: {clip_id}")
        
        
    @property
    def clip_id(self):
        return self.__clip_id
        
        


class InvalidFileError(ClipServiceError):
    
    status_code = 400
    
    
    def __init__(self, reason:str):
        self.__reason = reason 
        
        super().__init__(f"invalid file error: {reason}")
        
        
    @property
    def reason(self):
        return self.__reason
        
        
        
        
class FileTooLargeError(ClipServiceError):
    
    status_code = 413
    
    
    def __init__(self, size:int, limit:int):
        self.__size = size 
        self.__limit = limit
        
        #! this is added to the value for the hashmap in Clip Service Error 
        super().__init__(f"file is too large: {size} bytes (limit {limit})") 
        
    
    @property 
    def size(self):
        return self.__size
    
    @property 
    def limit(self):
        return self.__limit 
        
        
    
    
class StoredFileNotFoundError(ClipServiceError):
    
    status_code = 404 
    
    def __init__(self, key):
        self.__key = key 
        
        super().__init__(f"file not found: {self.__key}")
        
    @property
    def key(self):
        return  self.__key
            
         
         
        
class InvalidSlugError(ClipServiceError):
    
    status_code = 400 
    
    def __init__(self, slug):
        self.__slug = slug 
        
        super().__init__(f"invalid slug: {self.__slug}")
        
        
    @property
    def slug(self):
        return self.__slug
    
    
    
class InvalidPaginationError(ClipServiceError):

    status_code = 400

    def __init__(self, reason):
        self.__reason = reason
        super().__init__(f"invalid pagination: {reason}")

    @property
    def reason(self):
        return self.__reason
    
    
       
class InvalidSearchError(ClipServiceError):

    status_code = 400

    def __init__(self, reason):
        self.__reason = reason
        super().__init__(f"invalid search: {reason}")

    @property
    def reason(self):
        return self.__reason



class UnauthorizedError(ClipServiceError):
    status_code = 401

    def __init__(self):
        super().__init__("unauthorized")



# Retry-After tells the browser how many seconds to wait
class TooManyUploadsError(ClipServiceError):
    status_code = 429

    def __init__(self, retry_after):
        self.__retry_after = retry_after
        self.headers = {"Retry-After": str(retry_after)}

        super().__init__(f"too many uploads, try again in {retry_after} seconds")

    @property
    def retry_after(self):
        return self.__retry_after
