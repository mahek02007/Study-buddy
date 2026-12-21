# Study Buddy

**Study Buddy** is a full-stack AI-powered personal learning companion designed for school students, college students, and competitive-exam learners. Built with a soft pastel interface (lavender, peach, mint, cream, and white), it combines syllabus tracking, smart timetable scheduling, RAG-powered AI tutoring, quizzes, descriptive answer evaluation, notes, flashcards, focus sessions, reminders, and live progress analytics backed by PostgreSQL.

---

## Key Features

- **Authentication & User Isolation:** Registration, login, logout, and protected routes using `bcrypt` password hashing and `httpOnly` JWT cookies (`sb_token`). Every resource is strictly scoped to the authenticated user.
- **Subjects, Syllabus & PDF Study Materials:** Create subjects with optional exam dates, manage syllabus topics (pending/completed + completion percentage), upload PDFs (`multer` + `pdf-parse`), and automatically chunk extracted text for Retrieval-Augmented Generation (RAG).
- **Smart Study Planner:** Generates conflict-free daily and weekly timetables prioritizing difficult topics and approaching exam dates, schedules revision sessions, warns when available hours are insufficient, tracks planned vs. completed time, and reorganizes missed sessions.
- **AI Study Tutor (RAG):** Interactive subject/topic-aware chatbot that retrieves relevant passages from your uploaded PDFs before answering, cites sources, refuses to invent unsupported claims, and persists conversation history in PostgreSQL.
- **AI Quiz Generator:** Generates MCQ and descriptive quizzes grounded in selected subjects, topics, or uploaded PDFs across Easy, Medium, and Hard difficulty levels, grades submissions, shows explanations, and records quiz attempt history.
- **Descriptive Answer Evaluator:** Evaluates student answers against optional marking schemes or reference answers, providing AI-estimated marks (clearly labeled as estimates), strengths, missing points, improvement suggestions, and an improved sample answer.
- **AI Notes & Flashcards:** Generates structured notes (key concepts, definitions, examples, formulas) and Q&A flashcards from topics or uploaded PDFs, with full CRUD editing, card flipping, and "Known" / "Needs Revision" tracking.
- **Focus Timer, Reminders & Progress Analytics:** Persistent Pomodoro/custom focus timer that logs completed study sessions to subjects, reminders with browser notifications, and Recharts analytics dashboards (total/weekly study hours, streak, subject breakdown, quiz history, strong/weak topics, and planned vs. completed sessions).

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express 5, Zod, Helmet, CORS, Morgan, Multer, `pdf-parse`
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Auth:** `bcrypt` + `jsonwebtoken` (`httpOnly` cookie)
- **AI Integration (Backend-only):** Gemini API (`LLM_PROVIDER=gemini`) or OpenAI-compatible APIs (`LLM_PROVIDER=openai-compatible`)

---

## Project Structure

```text
studdy buddy/
├── package.json                  # Root workspace convenience scripts
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma         # PostgreSQL models & relations
│   │   └── migrations/           # Prisma SQL migrations
│   ├── uploads/                  # Uploaded study material PDFs (gitignored)
│   └── src/
│       ├── server.js             # Express bootstrap & graceful shutdown
│       ├── app.js                # Middleware, CORS, cookies, routes
│       ├── config/               # env.js, db.js
│       ├── controllers/          # HTTP controllers
│       ├── middleware/           # auth, errorHandler, notFound, validate
│       ├── routes/               # /api/* Express routers
│       ├── services/             # Business logic + services/ai/*
│       └── utils/                # ApiError, pdfChunker, etc.
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js            # Vite + /api dev proxy to :5000
    └── src/
        ├── App.jsx               # Routes & protected layout
        ├── context/              # AuthContext, FocusTimerContext, ReminderContext
        ├── components/           # Layout, dashboard, and reusable UI components
        ├── hooks/                # useHealthCheck, useAiAction
        ├── pages/                # Dashboard, Subjects, Planner, Tutor, Quizzes, etc.
        └── services/             # Axios client & domain API services
```

---

## Local Setup & Installation

### 1. Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`
- **PostgreSQL** `>= 14` (local PostgreSQL or hosted PostgreSQL such as Neon, Supabase, or Railway)

### 2. Install Dependencies

From the project root:

```bash
npm run install:all
```

Or individually:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure Environment Variables

Copy the example files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

#### Backend (`backend/.env`)

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | Runtime environment (`development` or `production`) | `development` |
| `PORT` | Yes | Express server port | `5000` |
| `CLIENT_ORIGIN` | Yes | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `DATABASE_URL` | Yes | PostgreSQL connection string for Prisma | `postgresql://user:pass@localhost:5432/study_buddy?schema=public` |
| `JWT_SECRET` | Yes | Secret for signing JWTs (minimum 16 characters) | `replace-with-a-long-random-secret` |
| `JWT_EXPIRES_IN` | No | JWT expiration duration (default `7d`) | `7d` |
| `LLM_PROVIDER` | Yes | `gemini` or `openai-compatible` | `gemini` |
| `LLM_API_BASE_URL` | Conditional | Required for `openai-compatible` (optional override for Gemini) | `https://api.openai.com/v1` |
| `LLM_API_KEY` | Yes | Backend-only LLM API key (never expose in `frontend/.env`) | `your-api-key` |
| `LLM_MODEL` | Yes | Model identifier for the chosen provider | `gemini-3.5-flash-lite` |

#### Frontend (`frontend/.env`)

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | Base API URL (`/api` in dev for Vite proxy, or full backend `/api` URL in production) | `/api` |

> **Security Note:** Never place `LLM_API_KEY`, `JWT_SECRET`, or `DATABASE_URL` in `frontend/.env`. Any `VITE_*` variable is bundled into public client JavaScript.

### 4. Run Database Migrations

Generate the Prisma client and apply all migrations:

```bash
npm run prisma:generate
npm --prefix backend exec prisma migrate deploy
```

(For creating new schema migrations during development, use `npm run prisma:migrate`.)

---

## Commands to Run the Application

### Development Mode

Start the backend and frontend in separate terminals from the project root:

```bash
# Terminal 1: Express API server (http://localhost:5000)
npm run dev:backend

# Terminal 2: Vite React dev server (http://localhost:5173)
npm run dev:frontend
```

The Vite dev server automatically proxies `/api/*` requests to `http://localhost:5000` (configured in `frontend/vite.config.js`).

### Production Build Check

```bash
# Build frontend static assets into frontend/dist/
npm run build:frontend

# Validate Prisma schema
npm --prefix backend run prisma:validate
```

---

## Deployment Instructions

### 1. Provision PostgreSQL
Create a managed PostgreSQL database (e.g., **Neon**, **Supabase**, **RDS**, or **Railway**) and copy its connection string as `DATABASE_URL` (include `?sslmode=require` if required by your provider).

### 2. Deploy the Backend (Render / Railway / Fly.io / VPS)
1. Set the root/working directory to `backend`.
2. **Build command:**
   ```bash
   npm install && npx prisma generate && npx prisma migrate deploy
   ```
3. **Start command:**
   ```bash
   npm start
   ```
4. Configure production environment variables in your host dashboard:
   - `NODE_ENV=production`
   - `PORT=5000` (or provider-assigned port)
   - `CLIENT_ORIGIN=https://your-frontend-domain.com`
   - `DATABASE_URL=...`
   - `JWT_SECRET=...` (strong random 32+ char string)
   - `JWT_EXPIRES_IN=7d`
   - `LLM_PROVIDER=gemini` (or `openai-compatible`)
   - `LLM_API_KEY=...`
   - `LLM_MODEL=...`
5. Ensure persistent storage or external object storage is mounted if keeping uploaded PDFs across container restarts (`backend/uploads/`).

### 3. Deploy the Frontend (Vercel / Netlify / Cloudflare Pages)
1. Set the root directory to `frontend`.
2. **Build command:** `npm run build`
3. **Output directory:** `dist`
4. Set environment variable:
   - `VITE_API_URL=https://your-backend-domain.com/api`
5. Configure SPA fallback rewrites so client-side routes (e.g., `/planner`, `/tutor`, `/login`) serve `index.html`.
6. **Cross-Origin Cookies:** Because authentication uses an `httpOnly` cookie (`sb_token`) with `SameSite=Lax` in dev and `SameSite=None; Secure` in production (`NODE_ENV=production`), ensure both frontend and backend use HTTPS in production and `CLIENT_ORIGIN` matches the exact frontend origin.
