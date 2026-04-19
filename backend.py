import os
import re
import sys
import json
import queue
import thulac
import opencc
import sqlite3
import subprocess
from google import genai
from dotenv import load_dotenv
from flask import Flask, request, jsonify

load_dotenv()

app = Flask(__name__)
DB_PATH = "vocabulary.db"

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

KNOWN_THRESHOLD = 5
thu = thulac.thulac(seg_only=True)
converter = opencc.OpenCC('t2s')
latest_results = queue.Queue()

# --------DataBase--------------------------------------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def classify_word_ai(word):
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=f"""Classify the Mandarin Chinese word "{word}" for a beginner language learner. Respond only with a JSON object in this exact format:
{{
    "known": false,
    "hsk_level": null,
    "difficulty": "hard",
    "pinyin": "pinyin with tone marks",
    "definition": "brief English definition"
}}
The word is not in HSK 1-6, so known should always be false and hsk_level null.
Difficulty should be hard unless it is a very common colloquial word, in which case medium."""
    )
    raw = response.text.strip()
    raw = re.sub(r"```json|```", "", raw).strip()
    return json.loads(raw)

# --------Routes--------------------------------------

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "No text provided"}), 400
    
    text = re.sub(r'[^\u4e00-\u9fff]', ' ', text)  # keep only Chinese characters
    text = converter.convert(text)
    print(f"Converted text: {text}")
    
    with get_db() as conn:
        raw_words = [w for w in segment_chinese(text, conn) if w.strip()]
        print(f"Segmented: {raw_words}")
        words = list(set(raw_words))
    results = {}

    with get_db() as conn:
        for word in words:
            row = conn.execute("SELECT * FROM words WHERE word = ?", (word,)).fetchone()

            if row:
                new_times_seen = row["times_seen"] #+ 1
                # Auto-flip to known after threshold
                new_known = True if new_times_seen >= KNOWN_THRESHOLD else bool(row["known"])
                
                conn.execute(
                    "UPDATE words SET times_seen = times_seen + 1, known = ? WHERE word = ?",
                    (new_known, word)
                )
                results[word] = {
                    "known": bool(row["known"]),  # return PREVIOUS known status so it still highlights this time
                    "hsk_level": row["hsk_level"],
                    "difficulty": row["difficulty"],
                    "pinyin": row["pinyin"],
                    "definition": row["definition"],
                    "times_seen": new_times_seen
                }

            else:
                # Not in database — check if it's a compound of known characters
                if len(word) > 1:
                    char_rows = []
                    for char in word:
                        char_row = conn.execute(
                            "SELECT * FROM words WHERE word = ?", (char,)
                        ).fetchone()
                        if char_row:
                            char_rows.append(char_row)

                    all_known = len(char_rows) == len(word) and all(r["known"] for r in char_rows)

                    if all_known:
                        # All characters are known — treat compound as known, no Gemini needed
                        results[word] = {
                            "known": True,
                            "hsk_level": None,
                            "difficulty": "easy",
                            "pinyin": " ".join(r["pinyin"] for r in char_rows),
                            "definition": " / ".join(r["definition"] for r in char_rows),
                            "times_seen": 1
                        }
                        conn.execute(
                            """INSERT INTO words (word, pinyin, known, hsk_level, difficulty, definition, times_seen)
                               VALUES (?, ?, ?, ?, ?, ?, 1)""",
                            (
                                word,
                                " ".join(r["pinyin"] for r in char_rows),
                                True,
                                None,
                                "easy",
                                " / ".join(r["definition"] for r in char_rows)
                            )
                        )
                        continue

                # Either single unknown word or compound with unknown characters — call Gemini
                try:
                    classification = classify_word_ai(word)
                    conn.execute(
                        """INSERT INTO words (word, pinyin, known, hsk_level, difficulty, definition, times_seen)
                           VALUES (?, ?, ?, ?, ?, ?, 1)""",
                        (
                            word,
                            classification.get("pinyin", ""),
                            False,
                            classification.get("hsk_level"),
                            classification.get("difficulty", "hard"),
                            classification.get("definition", "")
                        )
                    )
                    results[word] = {**classification, "times_seen": 1}
                except Exception as e:
                    print(f"Error classifying '{word}': {e}")
                    results[word] = {
                        "known": False,
                        "difficulty": "hard",
                        "pinyin": "",
                        "definition": "",
                        "times_seen": 1
                    }

        conn.commit()

    return jsonify({
        "words": results,
        "ordered": raw_words  # preserves segmentation order
    })

@app.route("/word/<word>", methods=["GET"])
def get_word(word):
    row = get_db().execute("SELECT * FROM words WHERE word = ?", (word,)).fetchone()
    if row:
        return jsonify(dict(row))
    return jsonify({"error": "Word not found"}), 404

@app.route("/word/<word>", methods=["PATCH"])
def update_word(word):
    data = request.get_json()
    known = data.get("known")
    if known is None:
        return jsonify({"error": "Missing 'known' field"}), 400
    with get_db() as conn:
        conn.execute("UPDATE words SET known = ? WHERE word = ?", (known, word.lower()))
        conn.commit()
    return jsonify({"updated": word, "known": known})

@app.route("/vocabulary", methods=["GET"])
def get_vocabulary():
    known_filter = request.args.get("known")
    with get_db() as conn:
        if known_filter is not None:
            rows = conn.execute(
                "SELECT * FROM words WHERE known = ?", (known_filter == "true",)
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM words").fetchall()
    return jsonify({"words": [dict(r) for r in rows]})

# ---------V2-Functions------------------------------------

@app.route("/latest", methods=["GET"])
def get_latest():
    try:
        result = latest_results.get_nowait()
        return jsonify({"result": result})
    except queue.Empty:
        return jsonify({"result": None})

@app.route("/analyze_internal", methods=["POST"])
def analyze_internal():
    result = analyze()
    latest_results.put(result.get_json())
    return result

@app.route("/analyze_user", methods=["POST"])
def analyze_user():
    # Just update exposure counts for user's own speech, no Gemini classification
    data = request.get_json()
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"ok": True})
    
    text = re.sub(r'[^\u4e00-\u9fff]', ' ', text)
    text = converter.convert(text)
    
    with get_db() as conn:
        words = [w for w in segment_chinese(text, conn) if w.strip()]
        for word in set(words):
            row = conn.execute("SELECT * FROM words WHERE word = ?", (word,)).fetchone()
            if row:
                new_known = True if row["times_seen"] + 1 >= KNOWN_THRESHOLD else bool(row["known"])
                conn.execute(
                    "UPDATE words SET times_seen = times_seen + 1, known = ? WHERE word = ?",
                    (new_known, word)
                )
        conn.commit()
    
    return jsonify({"ok": True})

# ---------Helper------------------------------------------

def segment_chinese(text, conn):
    """Maximum forward matching using our HSK database."""
    # Get all multi-character words from DB
    db_words = set(
        r[0] for r in conn.execute(
            "SELECT word FROM words WHERE LENGTH(word) > 1"
        ).fetchall()
    )
    
    result = []
    i = 0
    max_word_len = 4  # most Chinese words are 2-4 characters
    
    while i < len(text):
        matched = False
        # Try longest match first
        for length in range(min(max_word_len, len(text) - i), 0, -1):
            candidate = text[i:i+length]
            if candidate in db_words or length == 1:
                result.append(candidate)
                i += length
                matched = True
                break
        if not matched:
            result.append(text[i])
            i += 1
    
    return result

#------------------------------------------------------------

def start_stt_stream():
    subprocess.Popen([sys.executable, "stt_stream.py"])
    print("STT stream started")

if __name__ == "__main__":
    start_stt_stream()     # remove if V2 doesn't work
    print("Backend running on port 5001")
    app.run(host=os.getenv("IP_ADDRESS"), port=5001)

