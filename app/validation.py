import re 
from app.errors import FileTooLargeError, InvalidFileError, InvalidSlugError, InvalidPaginationError, InvalidSearchError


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
    
    

# the key of a file that is already in storage, like "naruto/rasengan.mp4"
def validate_storage_key(storage_key):
    
    if not storage_key or not isinstance(storage_key, str):
        raise InvalidFileError("storage_key is required")
    
    if storage_key.startswith("/"):
        raise InvalidFileError("storage_key cannot start with a slash")
    
    if ".." in storage_key:
        raise InvalidFileError("storage_key cannot contain ..")



# a thumbnail must be an image, we only look at the end of the name (like validate_video does)
def validate_image_key(storage_key):

    if not storage_key.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        raise InvalidFileError("not a .jpg, .jpeg, .png or .webp")



MAX_PAGE_SIZE = 100
def validate_pagination(limit, offset):

    if not isinstance(limit, int) or not isinstance(offset, int):
        raise InvalidPaginationError("limit and offset must be whole numbers")

    if limit < 1 or limit > MAX_PAGE_SIZE:
        raise InvalidPaginationError(f"limit must be between 1 and {MAX_PAGE_SIZE}")

    if offset < 0:
        raise InvalidPaginationError("offset cannot be negative")



# Tentative: the longest text somebody can search for
MAX_SEARCH_LENGTH = 100

# the text must already be trimmed
def validate_search_text(text):

    if not text or not isinstance(text, str):
        raise InvalidSearchError("q is required")

    if len(text) > MAX_SEARCH_LENGTH:
        raise InvalidSearchError(f"q can be at most {MAX_SEARCH_LENGTH} characters")

    # Postgres can't store this character, so asking for it would crash
    if "\x00" in text:
        raise InvalidSearchError("q has a character that is not allowed")
