
# VoiceCare AI

A multilingual, voice-first clinic appointment booking prototype for India.

## Features
- English, Tamil and Hindi language selection
- Browser-based voice recognition
- Spoken assistant responses
- Doctor selection
- Appointment booking
- SQLite appointment storage
- Appointment history
- Docker deployment

## Technology
- Python and Flask
- HTML, CSS and JavaScript
- Web Speech API
- SQLite
- Docker

## Run locally

```bash
python -m pip install -r requirements.txt
python app.py
```

Open http://localhost:5000

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:5000

## Important
This is a hackathon demonstration prototype using sample clinic and doctor data. It does not connect to real hospitals or provide medical advice. Browser speech recognition depends on browser support and may require an internet connection.
