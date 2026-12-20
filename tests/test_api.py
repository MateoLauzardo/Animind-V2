import pytest

from app.api import create_app
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - builds a fresh app for every test (a "client" sends fake requests to it)
# any test that takes "client" as a parameter gets this automatically
@pytest.fixture
def client():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage())
    app = create_app(service)
    return app.test_client()



#! CREATE SHOW ROUTE TEST (POST /shows)

##SECTION - a good request returns 201 and the new show
def test_create_show_returns_201(client):

    response = client.post("/shows", json={"slug": "naruto", "title": "Naruto"})

    assert response.status_code == 201

    body = response.get_json()
    assert body["id"] == 1
    assert body["slug"] == "naruto"
    assert body["title"] == "Naruto"


##SECTION - a bad slug returns 400 (InvalidSlugError)
def test_create_show_bad_slug_returns_400(client):

    response = client.post("/shows", json={"slug": "Bad Slug", "title": "x"})

    assert response.status_code == 400
    assert "error" in response.get_json()


##SECTION - same slug twice returns 409 (DuplicateSlugError)
def test_create_show_duplicate_returns_409(client):

    client.post("/shows", json={"slug": "naruto", "title": "Naruto"})
    response = client.post("/shows", json={"slug": "naruto", "title": "Duplicate"})

    assert response.status_code == 409


##SECTION - no body at all returns 400, not a crash
def test_create_show_no_body_returns_400(client):

    response = client.post("/shows")

    assert response.status_code == 400


##SECTION - a body with a title but no slug returns 400
def test_create_show_missing_slug_returns_400(client):

    response = client.post("/shows", json={"title": "Naruto"})

    assert response.status_code == 400



#! LIST SHOWS ROUTE TEST (GET /shows)

##SECTION - no shows returns 200 and an empty list
def test_list_shows_empty_returns_200(client):

    response = client.get("/shows")

    assert response.status_code == 200
    assert response.get_json() == []


##SECTION - created shows show up in the list
def test_list_shows_returns_created_shows(client):

    client.post("/shows", json={"slug": "naruto", "title": "Naruto"})
    client.post("/shows", json={"slug": "jjk", "title": "Jujutsu Kaisen"})