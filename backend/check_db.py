import sqlite3

conn = sqlite3.connect("zoomclone.db")

print("TABLES:")
for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'"):
    print("  ", row[0])

print()
print("MEETINGS:")
for row in conn.execute("SELECT meeting_code, title, status FROM meetings"):
    print("  ", row)

print()
print("Total meetings:", conn.execute("SELECT COUNT(*) FROM meetings").fetchone()[0])
print("Total participants:", conn.execute("SELECT COUNT(*) FROM meeting_participants").fetchone()[0])

conn.close()
