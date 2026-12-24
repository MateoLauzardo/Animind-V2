from app.api import create_app
from app.config import get_database_url, get_s3_settings, get_admin_key
from app.postgres_repository import PostgresShowRepository, PostgresClipRepository
from app.service import ClipService
from app.s3_storage import S3FileStorage

#! Wiring everything together 


def build_app():
    url = get_database_url()
    shows = PostgresShowRepository(url)
    clips = PostgresClipRepository(url)
    storage = S3FileStorage(**get_s3_settings())
    service = ClipService(shows, clips, storage) 
    return create_app(service, get_admin_key())