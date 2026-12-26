import os
from urllib.request import urlopen

import boto3
import pytest

from app.errors import InvalidFileError, StoredFileNotFoundError
from app.s3_storage import S3FileStorage


##SECTION - these tests need a REAL S3 server (MinIO), so skip them all if S3_ENDPOINT_URL isn't set
pytestmark = pytest.mark.skipif(
    not os.getenv("S3_ENDPOINT_URL"),
    reason="S3_ENDPOINT_URL is not set, so there is no S3 server to test against",
)

TEST_BUCKET = "animind-test-clips"


##SECTION - gives every test an empty bucket to work in
# the bucket is created if it's missing, and every file in it is deleted before each test
@pytest.fixture
def storage():
    endpoint = os.getenv("S3_ENDPOINT_URL")
    access_key = os.getenv("S3_ACCESS_KEY", "minioadmin")
    secret_key = os.getenv("S3_SECRET_KEY", "minioadmin123")

    client = boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
    )

    try:
        client.create_bucket(Bucket=TEST_BUCKET)
    except client.exceptions.BucketAlreadyOwnedByYou:
        pass

    listing = client.list_objects_v2(Bucket=TEST_BUCKET)
    for item in listing.get("Contents", []):
        client.delete_object(Bucket=TEST_BUCKET, Key=item["Key"])

    return S3FileStorage(TEST_BUCKET, endpoint, access_key, secret_key)



#! S3 STORAGE TEST (real S3 server)

##SECTION - what you save is what you read back
def test_save_then_read_returns_same_bytes(storage):

    storage.save("jjk/a1.mp4", b"video bytes")

    assert storage.read("jjk/a1.mp4") == b"video bytes"


##SECTION - saving under an existing key replaces the old file
def test_save_same_key_overwrites(storage):

    storage.save("jjk/a1.mp4", b"old")
    storage.save("jjk/a1.mp4", b"new")

    assert storage.read("jjk/a1.mp4") == b"new"


##SECTION - a None key is rejected
def test_save_none_key_raises(storage):

    with pytest.raises(InvalidFileError):
        storage.save(None, b"video bytes")


##SECTION - reading a file that isn't there raises
def test_read_missing_key_raises(storage):

    with pytest.raises(StoredFileNotFoundError):
        storage.read("jjk/missing.mp4")


##SECTION - exists is True after save, False before
def test_exists_true_after_save(storage):

    assert storage.exists("jjk/a1.mp4") is False

    storage.save("jjk/a1.mp4", b"video bytes")

    assert storage.exists("jjk/a1.mp4") is True


##SECTION - delete removes the file
def test_delete_removes_file(storage):

    storage.save("jjk/a1.mp4", b"video bytes")

    storage.delete("jjk/a1.mp4")

    assert storage.exists("jjk/a1.mp4") is False


##SECTION - deleting a file that isn't there raises
def test_delete_missing_key_raises(storage):

    with pytest.raises(StoredFileNotFoundError):
        storage.delete("jjk/missing.mp4")


##SECTION - different keys don't interfere with each other
def test_different_keys_are_separate(storage):

    storage.save("jjk/a1.mp4", b"first")
    storage.save("jjk/b2.mp4", b"second")

    storage.delete("jjk/a1.mp4")

    assert storage.exists("jjk/b2.mp4") is True
    assert storage.read("jjk/b2.mp4") == b"second"


##SECTION - a bigger file (5 MB) comes back byte for byte
def test_large_file_round_trip(storage):

    data = b"x" * (5 * 1024 * 1024)

    storage.save("jjk/big.mp4", data)

    assert storage.read("jjk/big.mp4") == data


##SECTION - size is the number of bytes, and a missing file raises
def test_size(storage):

    storage.save("jjk/a1.mp4", b"video bytes")

    assert storage.size("jjk/a1.mp4") == len(b"video bytes")

    with pytest.raises(StoredFileNotFoundError):
        storage.size("jjk/missing.mp4")


##SECTION - anyone with the link gets the same bytes back, no keys needed
def test_url_opens_the_file(storage):

    storage.save("jjk/a1.mp4", b"video bytes")

    # without a download name there is no Content-Disposition, so the video plays in the page
    with urlopen(storage.url("jjk/a1.mp4"), timeout=10) as response:
        assert response.read() == b"video bytes"
        assert response.headers["Content-Disposition"] is None

    with urlopen(storage.url("jjk/a1.mp4", download_name="a1.mp4"), timeout=10) as response:
        assert response.read() == b"video bytes"
        assert response.headers["Content-Disposition"] == 'attachment; filename="a1.mp4"'


##SECTION - quotes and Japanese letters in the name don't break the link
def test_url_with_unusual_download_names(storage):

    storage.save("jjk/a1.mp4", b"video bytes")

    with urlopen(storage.url("jjk/a1.mp4", download_name='a"1.mp4'), timeout=10) as response:
        assert response.headers["Content-Disposition"] == 'attachment; filename="a_1.mp4"'

    with urlopen(storage.url("jjk/a1.mp4", download_name="呪.mp4"), timeout=10) as response:
        assert response.headers["Content-Disposition"] == "attachment; filename*=UTF-8''%E5%91%AA.mp4"
