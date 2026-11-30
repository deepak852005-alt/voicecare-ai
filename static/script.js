
const language = document.getElementById("language");
const micButton = document.getElementById("micButton");
const voiceStatus = document.getElementById("voiceStatus");
const transcript = document.getElementById("transcript");
const assistantMessage = document.getElementById("assistantMessage");
const bookingForm = document.getElementById("bookingForm");
const bookingResult = document.getElementById("bookingResult");

const fields = {
    name: document.getElementById("patientName"),
    phone: document.getElementById("phone"),
    doctor: document.getElementById("doctor"),
    specialty: document.getElementById("specialty"),
    date: document.getElementById("date"),
    time: document.getElementById("time")
};

fields.date.min = new Date().toLocaleDateString("en-CA");

function speak(message) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = language.value;
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
}

function respond(message) {
    assistantMessage.textContent = message;
    speak(message);
}

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language.value;

    recognition.onstart = () => {
        micButton.classList.add("listening");
        voiceStatus.textContent = "Listening... Speak now";
    };

    recognition.onend = () => {
        micButton.classList.remove("listening");
        voiceStatus.textContent = "Tap the microphone to speak again";
    };

    recognition.onerror = (event) => {
        micButton.classList.remove("listening");

        const message = event.error === "not-allowed"
            ? "Please allow microphone access in your browser."
            : "I couldn't hear you clearly. Please try again.";

        voiceStatus.textContent = message;
        respond(message);
    };

    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        transcript.textContent = text;
        processVoiceCommand(text);
    };
} else {
    voiceStatus.textContent =
        "Voice recognition is unavailable in this browser. Please use manual booking.";
    micButton.disabled = true;
}

language.addEventListener("change", () => {
    if (recognition) recognition.lang = language.value;

    const messages = {
        "en-IN": "Language changed to English. How can I help you?",
        "ta-IN": "மொழி தமிழாக மாற்றப்பட்டது. நான் உங்களுக்கு எப்படி உதவ வேண்டும்?",
        "hi-IN": "भाषा हिंदी में बदल दी गई है। मैं आपकी कैसे मदद कर सकता हूँ?"
    };

    respond(messages[language.value]);
});

function processVoiceCommand(text) {
    const command = text.toLowerCase();

    const doctorOptions = [
        {
            words: ["general physician", "general doctor", "பொது மருத்துவர்"],
            doctor: "Dr. Arun Kumar",
            specialty: "General Physician"
        },
        {
            words: ["dentist", "dental", "பல் மருத்துவர்"],
            doctor: "Dr. Priya Sharma",
            specialty: "Dentist"
        },
        {
            words: ["cardiologist", "heart doctor", "இதய மருத்துவர்"],
            doctor: "Dr. Rahul Mehta",
            specialty: "Cardiologist"
        },
        {
            words: ["pediatrician", "children doctor", "குழந்தை மருத்துவர்"],
            doctor: "Dr. Meena Raj",
            specialty: "Pediatrician"
        }
    ];

    const matchedDoctor = doctorOptions.find(item =>
        item.words.some(word => command.includes(word))
    );

    if (matchedDoctor) {
        fields.doctor.value = matchedDoctor.doctor;
        fields.specialty.value = matchedDoctor.specialty;
        respond(`You selected ${matchedDoctor.specialty}. Please enter your name, phone number, date and time to continue.`);
        return;
    }

    if (command.includes("book") || command.includes("appointment") ||
        command.includes("நியமனம்")) {
        respond("Sure! Please choose your doctor. You can say general physician, dentist, cardiologist or pediatrician.");
        return;
    }

    if (command.includes("hello") || command.includes("வணக்கம்")) {
        respond("Hello! Welcome to VoiceCare. Would you like to book a doctor appointment?");
        return;
    }

    respond("I heard you. Please tell me which doctor you need, or use the booking form below.");
}

micButton.addEventListener("click", () => {
    if (!recognition) {
        respond("Voice recognition is not supported. Please use the booking form.");
        return;
    }

    try {
        recognition.lang = language.value;
        recognition.start();
    } catch (error) {
        voiceStatus.textContent = "Please wait and try again.";
    }
});

fields.doctor.addEventListener("change", () => {
    const selected = fields.doctor.value;
    const doctor = [
        ["Dr. Arun Kumar", "General Physician"],
        ["Dr. Priya Sharma", "Dentist"],
        ["Dr. Rahul Mehta", "Cardiologist"],
        ["Dr. Meena Raj", "Pediatrician"]
    ].find(item => item[0] === selected);

    if (doctor) fields.specialty.value = doctor[1];
});

fields.specialty.addEventListener("change", () => {
    const selected = fields.specialty.value;
    const doctor = [
        ["General Physician", "Dr. Arun Kumar"],
        ["Dentist", "Dr. Priya Sharma"],
        ["Cardiologist", "Dr. Rahul Mehta"],
        ["Pediatrician", "Dr. Meena Raj"]
    ].find(item => item[0] === selected);

    if (doctor) fields.doctor.value = doctor[1];
});

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        patient_name: fields.name.value.trim(),
        phone: fields.phone.value.trim(),
        doctor: fields.doctor.value,
        specialty: fields.specialty.value,
        appointment_date: fields.date.value,
        appointment_time: fields.time.value,
        language: language.options[language.selectedIndex].text
    };

    bookingResult.textContent = "Processing your booking...";
    bookingResult.className = "";

    try {
        const response = await fetch("/api/book", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Booking failed.");
        }

        const message =
            `Booking confirmed! Your appointment ID is ${result.appointment_id}.`;

        bookingResult.textContent = message;
        bookingResult.className = "success";

        respond(message);
        bookingForm.reset();
        fields.date.min = new Date().toLocaleDateString("en-CA");
        loadAppointments();

    } catch (error) {
        bookingResult.textContent = error.message;
        bookingResult.className = "error";
        respond(error.message);
    }
});

async function loadAppointments() {
    const list = document.getElementById("appointmentList");
    list.textContent = "Loading appointments...";

    try {
        const response = await fetch("/api/appointments");
        if (!response.ok) throw new Error("Unable to load appointments.");

        const records = await response.json();
        list.replaceChildren();

        if (records.length === 0) {
            list.textContent = "No appointments booked yet.";
            return;
        }

        records.forEach(item => {
            const card = document.createElement("div");
            card.className = "appointment-item";

            const details = [
                `Booking #${item.id}`,
                item.patient_name,
                item.doctor,
                item.specialty,
                `${item.appointment_date} at ${item.appointment_time}`
            ];

            details.forEach(value => {
                const line = document.createElement("div");
                line.textContent = value;
                card.appendChild(line);
            });

            list.appendChild(card);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

document.getElementById("refreshButton")
    .addEventListener("click", loadAppointments);

loadAppointments();
