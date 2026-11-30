from flask import Flask, render_template, request, jsonify
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)
DB_NAME = os.environ.get("DB_PATH", "voicecare.db")

DOCTORS = [
    {"id": 1, "name": "Dr. Arun Kumar", "specialty": "General Physician", "fee": 300},
    {"id": 2, "name": "Dr. Priya Sharma", "specialty": "Dentist", "fee": 500},
    {"id": 3, "name": "Dr. Rahul Mehta", "specialty": "Cardiologist", "fee": 700},
    {"id": 4, "name": "Dr. Meena Raj", "specialty": "Pediatrician", "fee": 400}
]

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def initialize_database():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                doctor TEXT NOT NULL,
                specialty TEXT NOT NULL,
                appointment_date TEXT NOT NULL,
                appointment_time TEXT NOT NULL,
                language TEXT DEFAULT 'English',
                created_at TEXT NOT NULL
            )
        """)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/doctors")
def doctors():
    return jsonify(DOCTORS)

@app.route("/api/book", methods=["POST"])
def book_appointment():
    data = request.get_json(silent=True) or {}

    required = [
        "patient_name", "phone", "doctor",
        "specialty", "appointment_date", "appointment_time"
    ]

    if any(not str(data.get(field, "")).strip() for field in required):
        return jsonify({"success": False, "message": "Please complete all booking details."}), 400

    if not data["phone"].isdigit() or len(data["phone"]) != 10:
        return jsonify({"success": False, "message": "Enter a valid 10-digit phone number."}), 400

    try:
        appointment_date = datetime.strptime(data["appointment_date"], "%Y-%m-%d").date()
        if appointment_date < datetime.now().date():
            return jsonify({"success": False, "message": "Choose today or a future date."}), 400
    except ValueError:
        return jsonify({"success": False, "message": "Invalid appointment date."}), 400

    with get_db() as conn:
        cursor = conn.execute("""
            INSERT INTO appointments
            (patient_name, phone, doctor, specialty,
             appointment_date, appointment_time, language, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data["patient_name"].strip(),
            data["phone"],
            data["doctor"],
            data["specialty"],
            data["appointment_date"],
            data["appointment_time"],
            data.get("language", "English"),
            datetime.now().isoformat(timespec="seconds")
        ))

        appointment_id = cursor.lastrowid

    return jsonify({
        "success": True,
        "message": "Your appointment has been booked successfully!",
        "appointment_id": appointment_id
    }), 201

@app.route("/api/appointments")
def appointments():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM appointments ORDER BY id DESC"
        ).fetchall()

    return jsonify([dict(row) for row in rows])

@app.route("/api/health")
def health():
    return jsonify({"status": "healthy", "application": "VoiceCare AI"})

if __name__ == "__main__":
    initialize_database()
    app.run(host="0.0.0.0", port=5000, debug=False)
