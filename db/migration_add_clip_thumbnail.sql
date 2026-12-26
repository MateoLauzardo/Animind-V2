-- run ONCE on a database that already exists, BEFORE the new API code is deployed
-- it only adds an empty column, so the old API code keeps working
-- (new databases get this column from schema.sql)
ALTER TABLE clips ADD COLUMN IF NOT EXISTS thumbnail_key TEXT;

-- HOW TO UNDO: run the line below, only while every thumbnail_key is still null
-- ALTER TABLE clips DROP COLUMN IF EXISTS thumbnail_key;
