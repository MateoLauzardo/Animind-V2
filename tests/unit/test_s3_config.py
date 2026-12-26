import pytest

from app.config import get_s3_settings


#! S3 SETTINGS TEST

##SECTION - all four variables set returns all four in one dict
def test_get_s3_settings_returns_all_four(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "animind-clips")
    monkeypatch.setenv("S3_ENDPOINT_URL", "http://localhost:9000")
    monkeypatch.setenv("S3_ACCESS_KEY", "minioadmin")
    monkeypatch.setenv("S3_SECRET_KEY", "minioadmin123")

    settings = get_s3_settings()

    assert settings == {
        "bucket": "animind-clips",
        "endpoint_url": "http://localhost:9000",
        "access_key": "minioadmin",
        "secret_key": "minioadmin123",
    }


##SECTION - the dict keys match the S3FileStorage argument names (needed for **)
def test_get_s3_settings_keys_match_storage_arguments(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "animind-clips")
    monkeypatch.setenv("S3_ENDPOINT_URL", "http://localhost:9000")

    settings = get_s3_settings()

    assert set(settings.keys()) == {"bucket", "endpoint_url", "access_key", "secret_key"}


##SECTION - a missing bucket raises
def test_missing_bucket_raises(monkeypatch):
    monkeypatch.delenv("S3_BUCKET", raising=False)
    monkeypatch.setenv("S3_ENDPOINT_URL", "http://localhost:9000")

    with pytest.raises(RuntimeError):
        get_s3_settings()


##SECTION - the endpoint is optional (real AWS S3 has none), so a missing one comes back as None
def test_missing_endpoint_returns_none(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "animind-clips")
    monkeypatch.delenv("S3_ENDPOINT_URL", raising=False)

    settings = get_s3_settings()

    assert settings["bucket"] == "animind-clips"
    assert settings["endpoint_url"] is None


##SECTION - an empty endpoint counts as missing, so it also comes back as None
def test_empty_endpoint_returns_none(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "animind-clips")
    monkeypatch.setenv("S3_ENDPOINT_URL", "")

    settings = get_s3_settings()

    assert settings["endpoint_url"] is None


##SECTION - the bucket is still required when there is no endpoint
def test_missing_bucket_and_endpoint_raises(monkeypatch):
    monkeypatch.delenv("S3_BUCKET", raising=False)
    monkeypatch.delenv("S3_ENDPOINT_URL", raising=False)

    with pytest.raises(RuntimeError):
        get_s3_settings()


##SECTION - an empty bucket counts as missing
def test_empty_bucket_raises(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "")
    monkeypatch.setenv("S3_ENDPOINT_URL", "http://localhost:9000")

    with pytest.raises(RuntimeError):
        get_s3_settings()


##SECTION - the two keys are optional (on AWS an IAM role supplies them), so they come back as None
def test_keys_are_optional(monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "animind-clips")
    monkeypatch.setenv("S3_ENDPOINT_URL", "http://localhost:9000")
    monkeypatch.delenv("S3_ACCESS_KEY", raising=False)
    monkeypatch.delenv("S3_SECRET_KEY", raising=False)

    settings = get_s3_settings()

    assert settings["access_key"] is None
    assert settings["secret_key"] is None