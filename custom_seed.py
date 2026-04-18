import sqlite3

DB_PATH = "vocabulary.db"

# Add your custom words here
CUSTOM_WORDS = [
    {
        "word": "手机",
        "pinyin": "shǒu jī",
        "known": False,
        "hsk_level": None,
        "difficulty": "medium",
        "definition": "mobile phone",
        "times_seen": 0
    },
    # Add more words here...
    {
        "word": "冰淇淋",
        "pinyin": "bīng qí lín",
        "known": False,
        "hsk_level": 2,
        "difficulty": "medium",
        "definition": "ice cream",
        "times_seen": 0
    },
    {
        "word": "美国",
        "pinyin": "měi guó",
        "known": False,
        "hsk_level": 2,
        "difficulty": "easy",
        "definition": "America",
        "times_seen": 0
    },
]

def seed_custom():
    conn = sqlite3.connect(DB_PATH)
    for entry in CUSTOM_WORDS:
        conn.execute("""
            INSERT OR IGNORE INTO words (word, pinyin, known, times_seen, definition, hsk_level, difficulty)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            entry["word"],
            entry["pinyin"],
            entry["known"],
            entry["times_seen"],
            entry["definition"],
            entry["hsk_level"],
            entry["difficulty"]
        ))
    conn.commit()
    conn.close()
    print(f"Seeded {len(CUSTOM_WORDS)} custom words.")

if __name__ == "__main__":
    seed_custom()