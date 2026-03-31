import sqlite3
conn = sqlite3.connect("vocabulary.db")
conn.execute("UPDATE words SET times_seen = 0, known = CASE WHEN hsk_level = 1 THEN 1 ELSE 0 END")
conn.commit()

# Verify
cursor = conn.execute("SELECT COUNT(*) FROM words WHERE known = 1")
print(f"Known words: {cursor.fetchone()[0]}")
cursor = conn.execute("SELECT COUNT(*) FROM words WHERE known = 0")
print(f"Unknown words: {cursor.fetchone()[0]}")

conn.close()
print("Reset complete")