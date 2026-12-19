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
