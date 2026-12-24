-- run ONCE on a database that already has clips (new clips default to 'pending')
ALTER TABLE clips
    ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved'));

-- clips that existed before approval was added are already public, so approve them
UPDATE clips SET status = 'approved';