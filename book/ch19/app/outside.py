"""Another program writes a vote straight into the database file."""

import sqlite3

with sqlite3.connect("votes.db") as database:
    database.execute("INSERT INTO votes (choice) VALUES ('yes')")
print("one vote written by another program")
