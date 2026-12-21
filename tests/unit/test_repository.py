import threading

import pytest

from app.repository import InMemoryClipRepository, InMemoryShowRepository
from app.errors import ClipNotFoundError, DuplicateSlugError, ShowNotFoundError, InvalidSlugError, InvalidFileError, FileTooLargeError, InvalidPaginationError
from app.validation import validate_slug, validate_video, validate_size, validate_pagination


#! SHOW TEST 

##SECTION - It is checking if you create shows if the ids are in order 
def test_create_show_give_ids_in_order():
    shows = InMemoryShowRepository()
    
    first = shows.create("one-piece", "One Piece")
    second = shows.create("jjk", "Jujutsu Kaisen")
    
    ## NOTE -> "assert" checks if something is true, if not test failes 
    # so its checking if the first id is 1 and if check passess test continues 
    assert first["id"] == 1 
    assert second["id"] == 2 
    

##SECTION -  It checks that creating the same slug twice raises an error 
def test_duplicate_slug_raises():
    
    # 1.) we create instance
    shows = InMemoryShowRepository()
    
    # 2.) we create show 
    shows.create("jjk", "Jujutsu Kaisen")
    
    # 3.) we are checking if creating same show again raises the error
    # it must! 
    with pytest.raises(DuplicateSlugError):
        shows.create("jjk", "Duplicate")
        
        
##SECTION - testing the "get" method in class InMemoryShowRepository 
def test_get_show_by_id():

    shows = InMemoryShowRepository() 
    
    first = shows.create("one-piece", "One Piece")
    
    assert shows.get(1) == first 
             
    
##SECTION - testing if the custom error "ShowNotFoundError" works if you try to get an ID that isnt there 
def test_get_missing_show_raises():
    
    # 1.) we create instance
    shows = InMemoryShowRepository()
        
    # 2.) we create show 
    shows.create("jjk", "Jujutsu Kaisen")
        
    # 3.) we are checking if show not found error works, we are getting id = 2
    # but that shouldnt be there 
    with pytest.raises(ShowNotFoundError):
        shows.get(2)
    

##SECTION - testing the get_by_slug for show     
def test_get_show_by_slug():
    
    shows = InMemoryShowRepository()
        
    # 2.) we create show 
    first = shows.create("jjk", "Jujutsu Kaisen")
    
    assert shows.get_by_slug("jjk") == first


##SECTION - testing if show not found error works
def test_get_missing_slug_raises():
    shows = InMemoryShowRepository()
    shows.create("jjk", "Jujutsu Kaisen")

    with pytest.raises(ShowNotFoundError):
        shows.get_by_slug("naruto")
        
    
##SECTIOM - testing if "list" method works in InMemoryShowRepository
def test_list_shows_paginates():
    shows = InMemoryShowRepository()
    shows.create("one-piece", "One Piece")
    shows.create("jjk", "Jujutsu Kaisen")
    shows.create("naruto", "Naruto")

    page = shows.list(limit=2, offset=1)

    slugs = []
    for show in page:
        slugs.append(show["slug"])

    assert slugs == ["jjk", "naruto"]




#! CLIP TEST 

##SECTION - new clips start with 0 downloads
def test_create_clip_starts_with_zero_downloads():
    clips = InMemoryClipRepository()

    clip = clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clip["id"] == 1
    assert clip["download_count"] == 0


##SECTION - testing the "get" method for clips
def test_get_clip_by_id():
    clips = InMemoryClipRepository()
    first = clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clips.get(1) == first


##SECTION - getting a clip that isn't there raises ClipNotFoundError
def test_get_missing_clip_raises():
    clips = InMemoryClipRepository()

    with pytest.raises(ClipNotFoundError):
        clips.get(99)


##SECTION - list_by_show only returns clips for that show
def test_list_by_show_only_returns_that_show():
    clips = InMemoryClipRepository()
    clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)
    clips.create(2, "Domain expansion", "clips/b2.mp4", 3200000, 30)
    clips.create(1, "Luffy vs Kaido", "clips/c3.mp4", 8000000, 95)

    page = clips.list_by_show(1, limit=10, offset=0)

    titles = []
    for clip in page:
        titles.append(clip["title"])

    assert titles == ["Gear 5 reveal", "Luffy vs Kaido"]


##SECTION - list_by_show respects limit and offset
def test_list_by_show_paginates():
    clips = InMemoryClipRepository()
    clips.create(1, "Clip A", "clips/a.mp4", 100, 1)
    clips.create(1, "Clip B", "clips/b.mp4", 100, 1)
    clips.create(1, "Clip C", "clips/c.mp4", 100, 1)

    page = clips.list_by_show(1, limit=1, offset=1)

    assert len(page) == 1
    assert page[0]["title"] == "Clip B"


##SECTION - a show with no clips returns an empty list, not an error
def test_list_by_show_empty_returns_empty_list():
    clips = InMemoryClipRepository()
    clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clips.list_by_show(99, limit=10, offset=0) == []


##SECTION - increment_downloads adds 1 each time
def test_increment_downloads_adds_one():
    clips = InMemoryClipRepository()
    clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    assert clips.increment_downloads(1) == 1
    assert clips.increment_downloads(1) == 2
    assert clips.get(1)["download_count"] == 2


##SECTION - increment_downloads on a missing clip raises
def test_increment_missing_clip_raises():
    clips = InMemoryClipRepository()

    with pytest.raises(ClipNotFoundError):
        clips.increment_downloads(99)


##SECTION - 50 threads downloading at once = exactly 50 (the lock works)
def test_increment_downloads_is_thread_safe():
    clips = InMemoryClipRepository()
    clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    def download():
        clips.increment_downloads(1)

    threads = []
    for _ in range(50):
        threads.append(threading.Thread(target=download))

    for t in threads:
        t.start()
    for t in threads:
        t.join()

    assert clips.get(1)["download_count"] == 50


##SECTION - delete returns the clip, then it's gone
def test_delete_returns_clip_and_removes_it():
    clips = InMemoryClipRepository()
    created = clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    deleted = clips.delete(1)

    assert deleted == created
    with pytest.raises(ClipNotFoundError):
        clips.get(1)


##SECTION - deleting a clip that isn't there raises
def test_delete_missing_clip_raises():
    clips = InMemoryClipRepository()

    with pytest.raises(ClipNotFoundError):
        clips.delete(99)


##SECTION - IDs are never reused after a delete
def test_ids_not_reused_after_delete():
    clips = InMemoryClipRepository()
    clips.create(1, "Clip A", "clips/a.mp4", 100, 1)
    clips.create(1, "Clip B", "clips/b.mp4", 100, 1)

    clips.delete(2)
    third = clips.create(1, "Clip C", "clips/c.mp4", 100, 1)

    assert third["id"] == 3


##SECTION - changing a returned dict does NOT change what's stored
def test_returned_dicts_are_copies():
    shows = InMemoryShowRepository()
    clips = InMemoryClipRepository()
    shows.create("jjk", "Jujutsu Kaisen")
    clips.create(1, "Gear 5 reveal", "clips/a1.mp4", 4500000, 42)

    show_copy = shows.get(1)
    show_copy["title"] = "Changed"
    clip_copy = clips.get(1)
    clip_copy["download_count"] = 999

    assert shows.get(1)["title"] == "Jujutsu Kaisen"
    assert clips.get(1)["download_count"] == 0
    
    
    
#! VALIDATION TEST 1-3


#! SLUG TEST 1.)
##SECTION - good slugs should pass without raising anything
def test_valid_slugs_pass():

    good_slugs = ["naruto", "one-piece-2", "a", "123"]

    # if validate_slug raises, the test fails by itself
    for slug in good_slugs:
        validate_slug(slug)


##SECTION - capital letters are not allowed
def test_slug_with_capital_raises():

    with pytest.raises(InvalidSlugError):
        validate_slug("Naruto")


##SECTION - spaces are not allowed
def test_slug_with_space_raises():

    with pytest.raises(InvalidSlugError):
        validate_slug("naruto shippuden")


##SECTION - symbols are not allowed (only letters, digits and hyphens)
def test_slug_with_symbol_raises():

    bad_slugs = ["naruto!", "one_piece", "jjk/2"]

    for slug in bad_slugs:
        with pytest.raises(InvalidSlugError):
            validate_slug(slug)


##SECTION - empty string raises
def test_empty_slug_raises():

    with pytest.raises(InvalidSlugError):
        validate_slug("")


##SECTION - None raises
def test_none_slug_raises():

    with pytest.raises(InvalidSlugError):
        validate_slug(None)


##SECTION - things that aren't strings raise our error, not a TypeError
def test_non_string_slug_raises():

    not_strings = [5, 3.5, ["a"]]

    for slug in not_strings:
        with pytest.raises(InvalidSlugError):
            validate_slug(slug)



#! VIDEO TEST 2.)
##SECTION - .mp4 files with data pass
def test_mp4_passes():

    validate_video("clip.mp4", b"data")


##SECTION - the extension check ignores capitals
def test_mp4_uppercase_passes():

    validate_video("clip.MP4", b"data")
    validate_video("Clip.Mp4", b"data")


##SECTION - other file types raise
def test_non_mp4_raises():

    bad_files = ["clip.mov", "clip.avi", "clip", "clip.mp4.exe"]

    for filename in bad_files:
        with pytest.raises(InvalidFileError):
            validate_video(filename, b"data")


##SECTION - a .mp4 with no data raises
def test_empty_video_data_raises():

    with pytest.raises(InvalidFileError):
        validate_video("clip.mp4", b"")



#! SIZE TEST 3.)
##SECTION - smaller than the limit passes
def test_size_below_limit_passes():

    validate_size(b"x" * 9, 10)


##SECTION - exactly the limit still passes
def test_size_exactly_at_limit_passes():

    validate_size(b"x" * 10, 10)


##SECTION - one byte over the limit raises
def test_size_one_byte_over_raises():

    with pytest.raises(FileTooLargeError):
        validate_size(b"x" * 11, 10)


##SECTION - the error remembers the size and the limit
def test_too_large_error_has_size_and_limit():

    with pytest.raises(FileTooLargeError) as error:
        validate_size(b"x" * 11, 10)

    assert error.value.size == 11
    assert error.value.limit == 10
    
    

#! PAGINATION TEST 4.)

##SECTION - normal limit and offset pass
def test_valid_pagination_passes():

    validate_pagination(10, 0)
    validate_pagination(1, 5)
    validate_pagination(100, 0)


##SECTION - limit of 0 or less raises
def test_pagination_limit_too_small_raises():

    bad_limits = [0, -1]

    for limit in bad_limits:
        with pytest.raises(InvalidPaginationError):
            validate_pagination(limit, 0)


##SECTION - limit over the max (100) raises
def test_pagination_limit_too_big_raises():

    with pytest.raises(InvalidPaginationError):
        validate_pagination(101, 0)


##SECTION - negative offset raises
def test_pagination_negative_offset_raises():

    with pytest.raises(InvalidPaginationError):
        validate_pagination(10, -1)


##SECTION - things that aren't whole numbers raise our error, not a TypeError
def test_pagination_non_int_raises():

    with pytest.raises(InvalidPaginationError):
        validate_pagination("10", 0)

    with pytest.raises(InvalidPaginationError):
        validate_pagination(10, None)
        
        
        
