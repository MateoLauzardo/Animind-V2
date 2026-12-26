import pytest

from app.config import get_cors_origins, get_database_url, get_upload_limit, get_upload_limit_seconds


#! CONFIG TEST

##SECTION - when DATABASE_URL is set, we get exactly that value back
def test_get_database_url_returns_value(monkeypatch):
    
    # monkeypatch sets the variable for THIS test only, then puts everything back
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/animind")
    
    assert get_database_url() == "postgresql://user:pass@localhost:5432/animind"


##SECTION - when DATABASE_URL is missing, we get a clear error
# DATABASE_URL is set on our computer, so to test the "missing" case
# monkeypatch removes it for THIS test only, then puts it back afterwards
def test_get_database_url_missing_raises(monkeypatch):
    
    # raising=False means "don't complain if it was already missing"
    monkeypatch.delenv("DATABASE_URL", raising=False)
    
    with pytest.raises(RuntimeError):
        get_database_url()


##SECTION - an empty DATABASE_URL counts as missing
def test_get_database_url_empty_raises(monkeypatch):
    
    monkeypatch.setenv("DATABASE_URL", "")
    
    with pytest.raises(RuntimeError):
        get_database_url()



#! CORS ORIGINS TEST

##SECTION - not set means an empty list
def test_get_cors_origins_missing_returns_empty_list(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)

    assert get_cors_origins() == []


##SECTION - an empty value means an empty list too
def test_get_cors_origins_empty_returns_empty_list(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "")

    assert get_cors_origins() == []


##SECTION - commas separate the origins, and spaces around them don't matter
def test_get_cors_origins_splits_on_commas(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:3000, https://example.com,")

    assert get_cors_origins() == ["http://localhost:3000", "https://example.com"]



#! UPLOAD LIMIT TEST

##SECTION - not set (or empty) means the defaults: 10 uploads per hour
def test_upload_limit_defaults(monkeypatch):
    monkeypatch.delenv("UPLOAD_LIMIT", raising=False)
    monkeypatch.setenv("UPLOAD_LIMIT_SECONDS", "")

    assert get_upload_limit() == 10
    assert get_upload_limit_seconds() == 3600


##SECTION - our own numbers are used, and 0 is allowed because it turns the limit off
def test_upload_limit_returns_values(monkeypatch):
    monkeypatch.setenv("UPLOAD_LIMIT", "0")
    monkeypatch.setenv("UPLOAD_LIMIT_SECONDS", "60")

    assert get_upload_limit() == 0
    assert get_upload_limit_seconds() == 60


##SECTION - anything else gives a clear error when the app starts
def test_upload_limit_bad_value_raises(monkeypatch):

    bad_values = ["ten", "-1", "1.5"]

    for value in bad_values:
        monkeypatch.setenv("UPLOAD_LIMIT", value)
        with pytest.raises(RuntimeError):
            get_upload_limit()
