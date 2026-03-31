import whisper
import sounddevice as sd
import numpy as np
import scipy.io.wavfile as wav
import tempfile
import os
import threading
from flask import Flask
from flask_sock import Sock
from dotenv import load_dotenv


load_dotenv()

app = Flask(__name__)
sock = Sock(app)

model = whisper.load_model("small")
latest_transcription = ""
connected_clients = set()

@sock.route('/ws')
def websocket(ws):
    connected_clients.add(ws)
    print("Client connected")
    try:
        while True:
            ws.receive()  # keep connection alive
    except:
        connected_clients.discard(ws)
        print("Client disconnected")

def broadcast(text):
    global connected_clients
    dead = set()
    for client in connected_clients:
        try:
            client.send(text)
        except:
            dead.add(client)
    connected_clients -= dead

def record_chunk(duration, sample_rate):
    print(f"🎙️ Recording {duration}s chunk...")
    audio = sd.rec(
        int(duration * sample_rate),
        samplerate=sample_rate,
        channels=1,
        dtype="int16"
    )
    sd.wait()
    return audio

def transcribe_chunk(audio, sample_rate):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp_path = f.name
    wav.write(tmp_path, sample_rate, audio)
    result = model.transcribe(tmp_path, fp16=True, language="Chinese")  #, language="Chinese"
    os.remove(tmp_path)
    return result["text"].strip()

def transcription_loop():
    global latest_transcription
    device = "cuda" if __import__("torch").cuda.is_available() else "cpu"
    print(f"Using device: {device}")
    while True:
        audio = record_chunk(5, 16000)
        text = transcribe_chunk(audio, 16000)
        if text:
            latest_transcription = text
            print(f"📝 {text}")
            broadcast(text)

if __name__ == "__main__":
    thread = threading.Thread(target=transcription_loop, daemon=True)
    thread.start()
    app.run(host=os.getenv("IP_ADDRESS"), port=5000, ssl_context='adhoc')