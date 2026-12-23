
import os 

# function goal is to return the database address (the URL) that the repositories use 
# to connect to Postgres

# uurl is built from 5 things: user, password, host, port and database name.
#  store it in the OS on the machine that RUNS THIS WHOLE THING as an env varaible named DATABASE_URL
# The function reads it. get_database_url() just fetches the whole URL, with no building and no pieces.
# The repositories use it to connect to Postgres.

def get_database_url():
    
    db_url = os.getenv("DATABASE_URL")
    
    if not db_url: 
        raise RuntimeError("DATABASE_URL environment variable is not set.")
    
    return db_url        