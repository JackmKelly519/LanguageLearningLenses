import os
import asyncio
import pyaudio
import queue
import threading
import json
import requests
from dotenv import load_dotenv
from google.cloud import speech

load_dotenv()

# --- Config -----------------------------------------------

FLASK_URL = f"http://{os.getenv("IP_ADDRESS")}:5001/analyze_internal"
TARGET_SPEAKER = 1  # The native speaker always speaks first


RATE = 16000
CHUNK = int(RATE / 10)  # 100ms chunks


audio_queue = queue.Queue()
connected_clients = set()
loop = None
last_sent = ""

# --- Audio capture -----------------------------------------------

def capture_audio():
    p = pyaudio.PyAudio()
    stream = p.open(
        format=pyaudio.paInt16,
        channels=1,
        rate=RATE,
        input=True,
        frames_per_buffer=CHUNK
    )
    print("Microphone capture started")
    while True:
        data = stream.read(CHUNK, exception_on_overflow=False)
        audio_queue.put(data)

def audio_generator():
    while True:
        chunk = audio_queue.get()
        if chunk is None:
            return
        yield speech.StreamingRecognizeRequest(audio_content=chunk)

# --- Google STT -----------------------------------------------

def stt_stream():
    global last_sent
    client = speech.SpeechClient()

    diarization_config = speech.SpeakerDiarizationConfig(
        enable_speaker_diarization=True,
        min_speaker_count=2,
        max_speaker_count=2
    )

    config = speech.RecognitionConfig(
        encoding=speech.RecognitionConfig.AudioEncoding.LINEAR16,
        sample_rate_hertz=RATE,
        language_code="zh",
        diarization_config=diarization_config,
        enable_automatic_punctuation=True
    )

    streaming_config = speech.StreamingRecognitionConfig(
        config=config,
        interim_results=False
    )

    print("Google STT streaming started")

    while True:
        responses = client.streaming_recognize(
            streaming_config,
            audio_generator()
        )

        try:
            for response in responses:
                for result in response.results:
                    if not result.is_final:
                        continue

                    alternative = result.alternatives[0]
                    words = alternative.words

                    if not words:
                        continue

                    # Build full transcript from all words
                    full_transcript = "".join([w.word for w in words])

                    # Only process the new portion since last result
                    if full_transcript.startswith(last_sent):
                        new_words = [w for w in words if words.index(w) >= len(last_sent.replace(" ", ""))]
                        # Simpler: slice words by character count already sent
                        sent_chars = len(last_sent)
                        new_words = []
                        char_count = 0
                        for w in words:
                            if char_count >= sent_chars:
                                new_words.append(w)
                            char_count += len(w.word)
                    else:
                        new_words = list(words)

                    last_sent = full_transcript

                    if not new_words:
                        continue

                    # Group consecutive new words by speaker
                    segments = []
                    current_speaker = None
                    current_words = []

                    for word_info in new_words:
                        word_info.speaker_tag = TARGET_SPEAKER # hardcode for now
                        speaker = word_info.speaker_tag
                        if speaker != current_speaker:
                            if current_words:
                                segments.append({
                                    "speaker": current_speaker,
                                    "text": "".join(current_words)
                                })
                            current_speaker = speaker
                            current_words = [word_info.word]
                        else:
                            current_words.append(word_info.word)

                    if current_words:
                        segments.append({
                            "speaker": current_speaker,
                            "text": "".join(current_words)
                        })

                    # Only send target speaker's segments to Flask
                    for segment in segments:
                        if segment["speaker"] == TARGET_SPEAKER:
                            text = segment["text"].strip()
                            if text:
                                print(f"Target speaker: {text}")
                                send_to_flask(text)
                        else:
                            text = segment["text"].strip()
                            if text:
                                print(f"User speaker: {text}")
                                send_to_flask_known(text)

        except Exception as e:
            print(f"STT stream error, restarting: {e}")
            last_sent = ""
            continue

# --- Flask communication -----------------------------------------------

def send_to_flask(text):
    try:
        requests.post(FLASK_URL, json={"text": text})
    except Exception as e:
        print(f"Flask error: {e}")

def send_to_flask_known(text):
    try:
        requests.post("http://localhost:5001/analyze_user", json={"text": text})
    except Exception as e:
        print(f"Flask known error: {e}")

#----------------------------------------------------------

async def main():
    audio_thread = threading.Thread(target=capture_audio, daemon=True)
    audio_thread.start()

    stt_thread = threading.Thread(target=stt_stream, daemon=True)
    stt_thread.start()

    # Keep alive
    await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())