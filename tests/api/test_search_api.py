import pytest

from app.api import create_app
from app.cache import InMemoryCache
from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.service import ClipService
from app.storage import InMemoryFileStorage


##SECTION - the real example from plan.md: One Piece has 15 clips and clip 12 is Episode 25
# we only know the title of clip 12, so the others get a plain number
@pytest.fixture
def service():
    service = ClipService(InMemoryShowRepository(), InMemoryClipRepository(), InMemoryFileStorage(), InMemoryCache())
    service.create_show("one-piece", "One Piece")

    for number in range(1, 16):
        if number == 12:
            add_clip(service, "one-piece", "Episode 25")
        else:
            add_clip(service, "one-piece", f"Clip {number}")

    return service


@pytest.fixture
def client(service):
    return create_app(service, "test-admin-key").test_client()


# uploads a clip AND approves it, because the public only sees approved clips
def add_clip(service, slug, title):
    clip = service.upload_clip(slug, title, "a.mp4", b"video-bytes")
    return service.approve_clip(clip["id"])


# searches and returns only the titles, so the asserts are easy to read
# query_string turns signs like % into the form a real URL needs
def search_titles(client, text, **page):
    response = client.get("/clips/search", query_string={"q": text, **page})
    assert response.status_code == 200

    titles = []
    for clip in response.get_json():
        titles.append(clip["title"])
    return titles



#! SEARCH TEST (GET /clips/search)

##SECTION - the real example: "Episode 25" finds clip 12, with the name of its show
def test_search_finds_clip_12(client):

    response = client.get("/clips/search?q=Episode 25")

    assert response.status_code == 200

    body = response.get_json()
    assert len(body) == 1
    assert body[0]["id"] == 12
    assert body[0]["title"] == "Episode 25"
    assert body[0]["show_slug"] == "one-piece"
    assert body[0]["show_title"] == "One Piece"


##SECTION - it has exactly the same fields as the popular list
def test_search_has_same_fields_as_popular(client):
    found = client.get("/clips/search?q=Episode 25").get_json()[0]
    popular = client.get("/clips/popular").get_json()[0]

    assert sorted(found) == sorted(popular)


##SECTION - a clip with a thumbnail has a link to it, and one without has null
def test_search_has_thumbnail_url(client, service):
    clip = service.clips.create(1, "Gear 5", "one-piece/gear.mp4", 100, thumbnail_key="thumbnails/clips/16.jpg")
    service.clips.approve(clip["id"])

    with_image = client.get("/clips/search?q=Gear 5").get_json()[0]
    without_image = client.get("/clips/search?q=Episode 25").get_json()[0]

    assert with_image["thumbnail_url"] == "memory://thumbnails/clips/16.jpg"
    assert without_image["thumbnail_url"] is None


##SECTION - letter case doesn't matter, a part of the title is enough, and spaces around it are ignored
def test_search_other_ways_to_write_it(client):

    texts = ["episode 25", "EPISODE 25", "sode 2", "  Episode 25  "]

    for text in texts:
        assert search_titles(client, text) == ["Episode 25"]


##SECTION - no match gives 200 and an empty list
def test_search_no_match_returns_empty_list(client):

    assert search_titles(client, "Rasengan") == []


##SECTION - % and _ are ordinary characters, they don't mean "anything"
def test_search_percent_and_underscore(client, service):
    add_clip(service, "one-piece", "100% power")
    add_clip(service, "one-piece", "gear_5")

    assert search_titles(client, "%") == ["100% power"]
    assert search_titles(client, "_") == ["gear_5"]
    assert search_titles(client, "Episode%25") == []
    assert search_titles(client, "Episode_25") == []


##SECTION - a pending clip isn't found until it is approved, the answer is never an old cached one
def test_search_leaves_out_pending(client, service):
    clip = service.upload_clip("one-piece", "Rasengan", "a.mp4", b"video-bytes")
    assert search_titles(client, "Rasengan") == []

    # straight in the repository, so the service can't clear a cache
    service.clips.approve(clip["id"])
    assert search_titles(client, "Rasengan") == ["Rasengan"]


##SECTION - ordered by show first, then by id
def test_search_order(client, service):
    service.create_show("naruto", "Naruto")
    add_clip(service, "naruto", "Fight C")
    add_clip(service, "one-piece", "Fight A")
    add_clip(service, "one-piece", "Fight B")

    assert search_titles(client, "fight") == ["Fight A", "Fight B", "Fight C"]


##SECTION - 10 clips by default, and limit and offset pick the page
def test_search_paginates(client):

    assert len(search_titles(client, "Clip")) == 10
    assert search_titles(client, "Clip", limit=2, offset=1) == ["Clip 2", "Clip 3"]
    assert len(search_titles(client, "Clip", limit=100)) == 14


##SECTION - 100 characters is fine, 101 is too long. spaces around it don't count
def test_search_longest_text(client):

    assert search_titles(client, "x" * 100) == []
    assert search_titles(client, " " + "x" * 100 + " ") == []

    response = client.get("/clips/search", query_string={"q": "x" * 101})
    assert response.status_code == 400
    assert response.get_json() == {"error": "invalid search: q can be at most 100 characters"}


##SECTION - no text, only spaces, or a character Postgres can't handle returns 400
def test_search_bad_text_returns_400(client):

    assert client.get("/clips/search").status_code == 400

    bad_texts = ["", "   ", "Episode\x0025"]

    for text in bad_texts:
        response = client.get("/clips/search", query_string={"q": text})
        assert response.status_code == 400
        assert "invalid search" in response.get_json()["error"]


##SECTION - a bad limit or offset returns 400, like the other lists
def test_search_bad_pagination_returns_400(client):

    bad_pages = ["limit=0", "limit=101", "offset=-1"]

    for page in bad_pages:
        assert client.get(f"/clips/search?q=Episode&{page}").status_code == 400
