import os
import requests
from dotenv import load_dotenv

load_dotenv()

# response = requests.post(
#     os.getenv("IP_ADDRESS") + ":5001/analyze",
#     json={"text": "你好今天天气很好"}
# )
# print(response.json())

import sqlite3
conn = sqlite3.connect("vocabulary.db")
conn.row_factory = sqlite3.Row
rows = conn.execute("SELECT * FROM words WHERE word IN ('美国', '现在', '美', '国', '现', '在')").fetchall()
for r in rows:
    print(dict(r))
conn.close()