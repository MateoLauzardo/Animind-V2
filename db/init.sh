#!/bin/bash
# Runs once, the first time Postgres starts with an empty data volume.
# This file must keep LF line endings, or it will not run inside the container.
set -e

# The main database (POSTGRES_DB) already exists by now, so only create the test one
psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE DATABASE animind_test"

# Create the tables in both databases
for db in "$POSTGRES_DB" animind_test; do
    psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$db" -f /schema/schema.sql
done
