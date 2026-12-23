from app.api import create_app
from app.config import get_database_url
from app.postgres_repository import PostgresShowRepository, PostgresClipRepository
from app.storage import InMemoryFileStorage
from app.service import ClipService

#! Wiring everything together 


def build_app():
    url = get_database_url()
    shows = PostgresShowRepository(url)
    clips = PostgresClipRepository(url)
    storage = InMemoryFileStorage()
    service = ClipService(shows, clips, storage) 
    return create_app(service)