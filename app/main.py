from app.api import create_app
from app.cache import RedisCache
from app.config import get_database_url, get_s3_settings, get_admin_key, get_redis_url, get_cors_origins
from app.config import get_upload_limit, get_upload_limit_seconds
from app.postgres_repository import PostgresShowRepository, PostgresClipRepository
from app.service import ClipService
from app.s3_storage import S3FileStorage
from app.upload_counter import RedisUploadCounter

#! Wiring everything together 


def build_app():
    url = get_database_url()
    shows = PostgresShowRepository(url)
    clips = PostgresClipRepository(url)
    storage = S3FileStorage(**get_s3_settings())

    # the cache is optional: no REDIS_URL means no cache, and no upload limit
    redis_url = get_redis_url()
    if redis_url:
        cache = RedisCache(redis_url)
        upload_counter = RedisUploadCounter(redis_url)
    else:
        cache = None
        upload_counter = None

    service = ClipService(shows, clips, storage, cache, upload_counter,
                          get_upload_limit(), get_upload_limit_seconds())
    return create_app(service, get_admin_key(), get_cors_origins())