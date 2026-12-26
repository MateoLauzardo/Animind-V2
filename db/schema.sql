CREATE TABLE IF NOT EXISTS shows (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    thumbnail_key TEXT
);


CREATE TABLE IF NOT EXISTS clips (

    id SERIAL PRIMARY KEY,
    show_id INTEGER NOT NULL REFERENCES shows(id),
    title TEXT NOT NULL, 
    file_key VARCHAR(1024) NOT NULL UNIQUE,
    size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
    duration_seconds INTEGER CHECK (duration_seconds >= 0),
    download_count INT NOT NULL DEFAULT 0 CHECK (download_count >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
    thumbnail_key TEXT
);