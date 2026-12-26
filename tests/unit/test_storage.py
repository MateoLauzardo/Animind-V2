import pytest

from app.errors import InvalidFileError, StoredFileNotFoundError
from app.storage import FileStorage, InMemoryFileStorage


#! STORAGE TEST

##SECTION - FileStorage is abstract, so you can't create it directly
def test_file_storage_is_abstract():

    with pytest.raises(TypeError):
        FileStorage()


##SECTION - what we save is what we read back
def test_save_then_read_returns_same_bytes():
    storage = InMemoryFileStorage()

    storage.save("naruto/clip1.mp4", b"video-bytes")

    assert storage.read("naruto/clip1.mp4") == b"video-bytes"


##SECTION - saving the same key twice replaces the old bytes
def test_save_overwrites_existing_key():
    storage = InMemoryFileStorage()

    storage.save("clip.mp4", b"old")
    storage.save("clip.mp4", b"new")

    assert storage.read("clip.mp4") == b"new"


##SECTION - exists says False for a key we never saved
def test_exists_false_for_unknown_key():
    storage = InMemoryFileStorage()

    assert storage.exists("nope.mp4") == False


##SECTION - exists is True after save and False after delete
def test_exists_true_after_save_false_after_delete():
    storage = InMemoryFileStorage()

    storage.save("clip.mp4", b"data")
    assert storage.exists("clip.mp4") == True

    storage.delete("clip.mp4")
    assert storage.exists("clip.mp4") == False


##SECTION - reading a key that isn't there raises
def test_read_missing_key_raises():
    storage = InMemoryFileStorage()

    with pytest.raises(StoredFileNotFoundError):
        storage.read("missing.mp4")


##SECTION - deleting a key that isn't there raises
def test_delete_missing_key_raises():
    storage = InMemoryFileStorage()

    with pytest.raises(StoredFileNotFoundError):
        storage.delete("missing.mp4")


##SECTION - deleting twice: the second one raises
def test_delete_twice_raises():
    storage = InMemoryFileStorage()
    storage.save("clip.mp4", b"data")

    storage.delete("clip.mp4")

    with pytest.raises(StoredFileNotFoundError):
        storage.delete("clip.mp4")


##SECTION - saving with a None key raises
def test_save_none_key_raises():
    storage = InMemoryFileStorage()

    with pytest.raises(InvalidFileError):
        storage.save(None, b"data")


##SECTION - size is the number of bytes
def test_size_returns_number_of_bytes():
    storage = InMemoryFileStorage()
    storage.save("clip.mp4", b"data")

    assert storage.size("clip.mp4") == 4


##SECTION - the size of a key that isn't there raises
def test_size_missing_key_raises():
    storage = InMemoryFileStorage()

    with pytest.raises(StoredFileNotFoundError):
        storage.size("missing.mp4")


##SECTION - the fake link shows the key
def test_url_returns_fake_link():
    storage = InMemoryFileStorage()

    assert storage.url("naruto/clip1.mp4") == "memory://naruto/clip1.mp4"


##SECTION - with a download name, the fake link shows the name too
def test_url_with_download_name():
    storage = InMemoryFileStorage()

    assert storage.url("naruto/clip1.mp4", download_name="clip1.mp4") == "memory://naruto/clip1.mp4?download=clip1.mp4"
