
import os 


# function goal is to return the database address (the URL) that the repositories use 
# to connect to Postgres

# uurl is built from 5 things: user, password, host, port and database name.
#  store it in the OS on the machine that RUNS THIS WHOLE THING as an env varaible named DATABASE_URL
# The function reads it. get_database_url() just fetches the whole URL, with no building and no pieces.
# The repositories use it to connect to Postgres.

def get_database_url():
    
    db_url = os.getenv("DATABASE_URL")
    
    if not db_url: 
        raise RuntimeError("DATABASE_URL environment variable is not set.")
    
    return db_url   



# reads the four s3 settings from env varaible and returns them in one dict 
def get_s3_settings():
    
    
    
    s3_settings = {} 
    
    bucket = os.getenv("S3_BUCKET")
    # only MinIO needs an endpoint. On real AWS S3 it is unset (or empty), so we return None
    endpoint_url = os.getenv("S3_ENDPOINT_URL") or None
    access_key = os.getenv("S3_ACCESS_KEY")
    secret_key = os.getenv("S3_SECRET_KEY")
    
    
    if not bucket:
        raise RuntimeError("S3_BUCKET environment variable is not set.")
    
    
    s3_settings = {
                    "bucket": bucket, 
                   "endpoint_url": endpoint_url, 
                   "access_key": access_key, 
                   "secret_key": secret_key
                }
    
    
    return s3_settings
    
         
         
        
def get_admin_key():
    admin_key = os.getenv("ADMIN_API_KEY")
    if not admin_key:
        raise RuntimeError("ADMIN_API_KEY environment variable is not set.")
    return admin_key



# the cache is optional, so if REDIS_URL isn't set we return None instead of raising
def get_redis_url():
    return os.getenv("REDIS_URL")



# the websites that may call the API from a browser, separated by commas
# it's optional, so if CORS_ORIGINS isn't set we return an empty list
def get_cors_origins():
    
    origins = []
    
    for origin in os.getenv("CORS_ORIGINS", "").split(","):
        origin = origin.strip()
        if origin:
            origins.append(origin)
    
    return origins



# Tentative: how many clips one address can upload in one period. 0 turns the limit off
def get_upload_limit():
    return get_whole_number("UPLOAD_LIMIT", 10)


# Tentative: how long that period is, in seconds. 0 turns the limit off too
def get_upload_limit_seconds():
    return get_whole_number("UPLOAD_LIMIT_SECONDS", 3600)


# reads an optional setting that must be 0 or more, not set (or empty) means the default
def get_whole_number(name, default):

    text = os.getenv(name)

    if not text:
        return default

    # isdecimal is False for "-1", "1.5" and "ten"
    if not text.isdecimal():
        raise RuntimeError(f"{name} must be a whole number, 0 or more.")

    return int(text)
