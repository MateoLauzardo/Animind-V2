import pytest

from app.config import get_cors_origins, get_database_url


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
