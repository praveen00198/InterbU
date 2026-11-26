# InterviewGenAI — Offline AI-Powered Interview Simulator

InterviewGenAI is a **100% local, privacy-first interview simulation platform**. It parses a candidate's resume (PDF or text), extracts a structured JSON profile using a local quantized LLaMA model via Ollama, dynamically generates personalized questions, adapts follow-ups in real time based on answer quality, and generates a downloadable PDF performance report.

**No external API calls, no cloud AI services, and no CDN dependencies at runtime.**

---

## Tech Stack
- **Frontend:** React 19, Vite, TailwindCSS, React Router, Lucide Icons
- **Backend:** Node.js, Express.js, TypeScript, Zod, `pdf-parse`, Multer
- **Database:** MongoDB via Mongoose (with automatic local JSON file fallback in `backend/storage/data/` if MongoDB is stopped)
- **Local AI:** Ollama (`http://localhost:11434`) running quantized LLaMA (`llama3` 8B by default)

---

## Project Structure

```text
InterbU/
├── backend/
│   ├── .env.example
│   └── src/
│       ├── app/                 # Express app, routes (/api & /api/v1), middleware, DI container
│       ├── config/              # Environment validation (PORT, MONGO_URI, LLM_URL, MODEL_NAME)
│       ├── infrastructure/      # MongoDB connection + local file store fallback
│       └── modules/
│           ├── ai-orchestration/ # llmService.ts (Ollama + JSON repair/retry), OllamaAdapter, AIOrchestrator
│           ├── resume/          # PDF/text normalization + LLaMA structured profile extraction
│           ├── interview/       # Dynamic question generation + adaptive follow-up engine
│           ├── semantic-evaluation/ # 0-10 rubric evaluation (completeness, depth, clarity, verdict)
│           ├── reporting/       # Final report synthesis (categoryScores, topicWiseFeedback, recommendations)
│           └── ...
└── frontend/
    ├── index.html               # Offline-safe (no external font/script CDNs)
    └── src/
        ├── features/
        │   ├── resume/          # Resume upload + Profile Preview with inline editing
        │   ├── interview/       # Interview Setup (type, difficulty, question count, resume)
        │   ├── live-interview/  # Chat-style interview UI + Question X of N + End Interview
        │   ├── reports/         # Scorecard, SVG radar/bar chart, topic feedback, PDF download
        │   └── interview-history/ # Past sessions tracking
        └── services/api/        # Typed REST client
```

---

## Setup Instructions (100% Offline After Setup)

### 1. Install Prerequisites
1. **Node.js (v20 or v22+):** Download from nodejs.org.
2. **MongoDB Community Server:** Install locally and ensure MongoDB is running on `mongodb://localhost:27017`.
3. **Ollama:** Download and install from ollama.com.

### 2. Pull the Local LLaMA Model
In your terminal:
```bash
ollama pull llama3
```
Verify Ollama is running:
```bash
ollama serve
```
(Ollama usually runs automatically as a background service on `http://localhost:11434`.)

### 3. Configure Environment Variables
Inside `backend/.env` (already pre-configured, or copy from `backend/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/interviewgenai
AI_PROVIDER=ollama
LLM_URL=http://localhost:11434
MODEL_NAME=llama3
LLM_TIMEOUT_MS=60000
DEFAULT_MAIN_QUESTIONS=8
```

### 4. Install Dependencies
From the `InterbU` root folder:
```bash
npm run install:all
```

### 5. Run Backend & Frontend
From inside `InterbU`, start both servers with a single command:
```bash
npm run dev
```

Or run them in two separate terminals:

**Terminal 1 (Backend on port 5000):**
```bash
npm run dev:backend
```

**Terminal 2 (Frontend on port 5173):**
```bash
npm run dev:frontend
```

Open `http://localhost:5173` in your browser!

---

## Key REST Endpoints
Both `/api/v1/*` and `/api/*` are mounted:
- `GET /api/health` — Backend, MongoDB, and local Ollama model status
- `POST /api/resume/upload` — Upload PDF/TXT (or `{ resumeText }`), normalize text, extract & save JSON profile
- `PUT /api/v1/resumes/:id/analysis` — Save user edits to the extracted profile
- `POST /api/interview/start` — Create/start an interview session and generate the personalized opening question
- `POST /api/interview/answer` — Evaluate candidate answer (0–10 rubric) and return adaptive follow-up or next topic question
- `POST /api/interview/end` — Finish session early or on completion and generate the report
- `GET /api/interview/report/:sessionId` — Fetch generated performance report
- `GET /api/sessions` — List past interview sessions

---

## Running Tests
Backend unit and adaptive-engine integration tests (uses `AI_PROVIDER=mock` so tests run fast without waiting on GPU/CPU inference):
```bash
npm run test:backend
```
