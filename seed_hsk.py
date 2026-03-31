import json
import sqlite3
import urllib.request


DB_PATH = "vocabulary.db"
HSK_URL = "https://raw.githubusercontent.com/LiudmilaLV/json_hsk/master/hsk.json"

def init_db(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS words (
            word TEXT PRIMARY KEY,
            pinyin TEXT,
            known BOOLEAN NOT NULL,
            times_seen INTEGER DEFAULT 0,
            definition TEXT,
            hsk_level INTEGER,
            difficulty TEXT
        )
    """)
    conn.commit()

def difficulty_from_hsk(level):
    if level <= 2:
        return "easy"
    elif level <= 4:
        return "medium"
    else:
        return "hard"

def known_from_hsk(level):
    # User is assumed to know HSK 1 basics like 你好
    return level == 1

def seed():
    print("Downloading HSK word list...")
    with urllib.request.urlopen(HSK_URL) as response:
        words = json.loads(response.read().decode())

    print(f"Seeding {len(words)} words into database...")
    conn = sqlite3.connect(DB_PATH)
    init_db(conn)

    for entry in words:
        word = entry["hanzi"]
        pinyin = entry["pinyin"]
        level = entry["level"]
        definition = ", ".join(entry["translations"]["eng"][:2])  # first 2 definitions
        difficulty = difficulty_from_hsk(level)
        known = known_from_hsk(level)

        conn.execute("""
            INSERT OR IGNORE INTO words (word, pinyin, known, times_seen, definition, hsk_level, difficulty)
            VALUES (?, ?, ?, 0, ?, ?, ?)
        """, (word, pinyin, known, definition, level, difficulty))

    conn.commit()
    conn.close()
    print("Done! Database seeded with HSK 1-6 vocabulary.")

if __name__ == "__main__":
    seed()