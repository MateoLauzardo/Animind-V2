import re 
from app.errors import FileTooLargeError, InvalidFileError, InvalidSlugError, InvalidPaginationError


# slug = a short url friendly version of name written in lowercase with hyphens instead of spaces. This slug will be used in URL later 



#NOTE - *important* Checks if NOT a string (raise errors if not a str) and makes sure url is proper
def validate_slug(slug:str):
    
    if not slug or not isinstance(slug, str):
        raise InvalidSlugError(slug)

    #  check if Contains only lowercase letters (a-z), digits (0-9) and hyphens (-)
    elif bool(re.fullmatch(r'[a-z0-9-]+', slug)) == False:
        raise InvalidSlugError(slug)



def validate_video(filename, data):
    
    filename = filename.lower()
    
    if not data:
        raise InvalidFileError("no data included")
    
    
    elif not filename.endswith(".mp4"):
        raise InvalidFileError("not a .mp4") 
        
         

def validate_size(data, limit):
    
    if len(data) > limit:
        raise FileTooLargeError(len(data), limit)
    
    

MAX_PAGE_SIZE = 100
def validate_pagination(limit, offset):

    if not isinstance(limit, int) or not isinstance(offset, int):
        raise InvalidPaginationError("limit and offset must be whole numbers")

    if limit < 1 or limit > MAX_PAGE_SIZE:
        raise InvalidPaginationError(f"limit must be between 1 and {MAX_PAGE_SIZE}")

    if offset < 0:
        raise InvalidPaginationError("offset cannot be negative")
    


