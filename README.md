# InterviewGenAI — 100% Offline AI Interview Simulator

InterviewGenAI is a local, privacy-first interview simulation platform built with **JavaScript** (React + TailwindCSS, Node.js + Express, MongoDB/Mongoose, `pdf-parse`, and a local LLaMA model via **Ollama**). No resume data leaves your machine and no external API or CDN calls are made at runtime.

---

## Folder Structure

```text
InterbU/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                  # Express app, CORS, /api/health, routes
│   │   ├── server.js               # Server entry point
│   │   ├── config/
│   │   │   ├── env.js              # .env loader
│   │   │   └── db.js               # MongoDB connection (+ JSON fallback)
│   │   ├── controllers/
│   │   │   ├── resumeController.js
│   │   │   ├── interviewController.js
│   │   │   └── sessionController.js
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Candidate.js
│   │   │   ├── Session.js
│   │   │   ├── Response.js
│   │   │   └── Report.js
│   │   ├── routes/
│   │   │   ├── resumeRoutes.js
│   │   │   ├── interviewRoutes.js
│   │   │   └── sessionRoutes.js
│   │   ├── services/
│   │   │   ├── llmService.js       # Single reusable Ollama client + prompts
│   │   │   ├── resumeService.js    # PDF/TXT extraction + normalization
│   │   │   ├── interviewService.js # Dynamic Q&A + adaptive follow-up engine
│   │   │   └── reportService.js    # Report aggregation + storage
│   │   └── utils/
│   │       ├── errors.js
│   │       ├── fileStore.js
│   │       ├── jsonValidator.js
│   │       ├── logger.js
│   │       └── textNormalizer.js
│   └── tests/
│       └── api.test.js
└── frontend/
    ├── index.html                  # Zero external font/CDN links
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        │   ├── LoadingSpinner.jsx
        │   ├── Navbar.jsx
        │   └── ScoreBarChart.jsx   # Offline SVG chart
        ├── hooks/
        │   └── useInterviewContext.jsx
        ├── pages/
        │   ├── UploadPage.jsx
        │   ├── ProfilePreviewPage.jsx
        │   ├── InterviewSetupPage.jsx
        │   ├── InterviewChatPage.jsx
        │   ├── ReportPage.jsx      # Includes offline PDF export
        │   └── PastSessionsPage.jsx
        ├── services/
        │   └── api.js
        └── styles/
            └── globals.css         # Includes @media print PDF styling
```

---

## Setup Instructions

### 1. Prerequisites
- **Node.js** (v18+ or v22+)
- **MongoDB** Community Server running locally on `mongodb://localhost:27017`
- **Ollama** installed locally from https://ollama.com

### 2. Pull the Local LLaMA Model
Start Ollama and pull `llama3` (quantized 8B model):
```bash
ollama serve
ollama pull llama3
```

### 3. Install Dependencies
From the `InterbU` root folder:
```bash
npm run install:all
```

### 4. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and verify values:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/interviewgenai
LLM_URL=http://localhost:11434
MODEL_NAME=llama3
MAX_MAIN_QUESTIONS=8
USE_MOCK_LLM=false
```
> **Note:** If you want to test the UI/API before installing Ollama, set `USE_MOCK_LLM=true` in `backend/.env`.

### 5. Run the Project
Open two terminals inside `InterbU`:
- **Backend:** `npm run dev:backend` (runs on `http://localhost:5000`)
- **Frontend:** `npm run dev:frontend` (runs on `http://localhost:5173`)

### 6. Run Tests
```bash
npm run test:backend
npm run build:frontend
```

---

## REST API Endpoints
- `GET /api/health` — Backend, MongoDB, and Ollama status
- `POST /api/resume/upload` — Upload PDF/TXT or paste text, extract & save profile
- `GET /api/resume` / `GET /api/resume/:candidateId` — List or fetch candidate profile
- `PUT /api/resume/:candidateId` — Save edited candidate profile
- `POST /api/interview/start` — Create session and generate first personalized question
- `POST /api/interview/answer` — Evaluate answer (`weak`/`average`/`good`) and return follow-up or next question
- `POST /api/interview/end` — Finish session and generate report
- `GET /api/interview/report/:sessionId` — Fetch final report
- `GET /api/sessions` / `GET /api/sessions/:sessionId` — List past sessions or load full session history
