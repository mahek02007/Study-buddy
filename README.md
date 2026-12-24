<div align="center">

# LearnSphere

*Learn smarter. Grow further.*  
*Your Personal AI Learning Companion*

A full-stack AI-powered learning workspace combining syllabus management, smart study planning, Hybrid RAG document tutoring, assessments, active recall tools, and live study analytics.

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.1-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Gemini AI](https://img.shields.io/badge/Gemini-LLM_%26_Embeddings-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)

</div>

---

## Project Overview

LearnSphere is a full-stack AI learning platform designed to organize a student's complete academic workflow inside a single authenticated workspace. It brings together subject and syllabus tracking, PDF study material uploads, priority-based timetable scheduling, an AI Study Tutor grounded in uploaded documents, AI-generated quizzes, descriptive answer evaluation, structured notes, flashcards, a persistent focus timer, reminders, and PostgreSQL-backed progress analytics.

Students frequently switch between disconnected calendars, PDF viewers, flashcard apps, and generic AI chatbots that hallucinate answers outside their course material. LearnSphere solves this fragmentation by persisting every subject, syllabus topic, study session, and uploaded PDF in PostgreSQL and grounding AI Tutor responses directly in the student's own documents using Hybrid Retrieval-Augmented Generation (RAG) with source citations and a strict-source guardrail.

Built for school students (`SCHOOL`), college learners (`COLLEGE`), and competitive-exam aspirants (`COMPETITIVE`), LearnSphere adapts AI output complexity to each user's education level while keeping all API keys and data processing isolated on the backend.

---

## Key Features

| Feature Area | Implemented Capabilities |
|---|---|
| **AI Tutor** | Multi-turn conversational tutor (`TutorConversation`, `TutorMessage`) with step-by-step explanations, examples, analogies, quick-check questions, and follow-up suggestions. |
| **Hybrid RAG Document Q&A** | Combines **pgvector** cosine similarity and **BM25** keyword scoring via **Reciprocal Rank Fusion (RRF)**, returning verifiable chunk citations and supporting a deterministic `strictSourceMode` guardrail. |
| **PDF Upload & Processing** | Validates `%PDF-` file signatures, stores PDFs on the backend, extracts text with `pdf-parse`, and chunks content into 700-character segments with 120-character overlap. |
| **Smart Study Planner** | Generates daily and weekly timetables weighted by exam dates, difficulty, and priority; includes revision blocks, capacity-deficit warnings, and missed-task reorganization. |
| **AI Quiz Generator** | Creates `MULTIPLE_CHOICE` and `SHORT_ANSWER` quizzes across `EASY`, `MEDIUM`, and `HARD` difficulties, grades submissions, and records `QuizAttempt` history. |
| **Answer Evaluation** | Evaluates descriptive answers with optional marking schemes across relevance, factual accuracy, keyword coverage, completeness, and clarity, with an explicit AI-estimate disclaimer. |
| **Notes & Flashcards** | Generates structured study notes (key concepts, definitions, examples, formulas) and active-recall flashcards with flip UI and `NEW` / `NEEDS_REVISION` / `KNOWN` tracking. |
| **Progress Analytics** | Recharts dashboards computed from live PostgreSQL records: daily/weekly study hours, subject study time, quiz score trends, planned vs. completed sessions, strong/weak topics, and syllabus completion. |
| **Focus Timer & Reminders** | Persistent Pomodoro/custom focus timer (`FocusTimerContext`) that logs `StudySession` records, paired with `ReminderContext` alerts and browser notifications. |
| **Light & Dark Themes** | Global `ThemeContext` using CSS custom properties, Tailwind CSS v4 `dark` variant, `localStorage` persistence (`sb_theme`), system preference detection, and a pre-paint script to prevent theme flash. |

---

## Application Screenshots

| View | Preview |
|---|---|
| **AI Study Tutor (Hybrid RAG)** | ![LearnSphere AI Study Tutor](docs/screenshots/ai-tutor.jpg) |
| **Subjects & Syllabus** | ![LearnSphere Subjects and Syllabus](docs/screenshots/subjects.jpg) |
| **Descriptive Answer Evaluator** | ![LearnSphere Answer Evaluator](docs/screenshots/answer-evaluator.jpg) |
| **AI Flashcards** | ![LearnSphere AI Flashcards](docs/screenshots/flashcards.jpg) |
| **Progress Analytics** | ![LearnSphere Progress Analytics](docs/screenshots/analytics.jpg) |
| **Focus Timer** | ![LearnSphere Focus Timer](docs/screenshots/focus-timer.jpg) |
| **Quiz Generator** | ![LearnSphere Quiz Generator](docs/screenshots/quizzes.jpg) |
| **AI Notes & Summaries** | ![LearnSphere AI Notes](docs/screenshots/notes.jpg) |
| **Dashboard** | `[Placeholder: docs/screenshots/dashboard.jpg — LearnSphere Dashboard]` |
| **Study Planner** | `[Placeholder: docs/screenshots/study-planner.jpg — LearnSphere Study Planner]` |

---

## System Architecture

```mermaid
flowchart LR
    U["User (Browser)"] --> FE["React Frontend (Vite + Tailwind CSS)"]
    FE -->|"/api/* (Axios + httpOnly JWT Cookie)"| BE["Express Backend (Node.js)"]
    BE --> AUTH["Auth Middleware (JWT + Zod Validation + Rate Limit)"]
    AUTH --> ROUTES["API Routes (/api/*)"]
    ROUTES --> DB["PostgreSQL Database (Prisma ORM + pgvector)"]
    ROUTES --> AI["AI Services (Gemini LLM + Embeddings + Hybrid RAG)"]
```

- **React Frontend (`frontend/src/`):** Manages routing (`react-router-dom`), theme state (`ThemeContext`), session state (`AuthContext`), background timer/reminder state (`FocusTimerContext`, `ReminderContext`), and Recharts visualizations.
- **Express Backend (`backend/src/`):** Enforces security headers (`helmet`), CORS, request logging (`morgan`), cookie-based JWT verification (`requireAuth`), Zod schema validation, and centralized error handling (`errorHandler.js`).
- **PostgreSQL & AI Services:** Separates relational/vector persistence (`Prisma` + `pgvector`) from backend-only LLM (`llmClient.js`) and embedding (`embeddingClient.js`) calls.

---

## Hybrid RAG Architecture

```mermaid
flowchart TB
    subgraph INGEST["Ingestion Pipeline"]
        A["PDF Upload"] --> B["Text Extraction (pdf-parse)"]
        B --> C["Chunking (700 chars, 120 overlap)"]
        C --> D["Gemini Embeddings (gemini-embedding-001, 768d)"]
        D --> E["PostgreSQL + pgvector (HNSW Index)"]
    end

    subgraph RETRIEVAL["Retrieval & Generation Pipeline"]
        Q["User Query"] --> BM["BM25 Retrieval"]
        Q --> SEM["Semantic Retrieval (pgvector Cosine)"]
        BM --> RRF["RRF Ranking (k=60)"]
        SEM --> RRF
        RRF --> TOP["Top Relevant Passages (Top 5)"]
        TOP --> LLM["Gemini Response (Structured JSON)"]
        LLM --> CIT["Source Citations"]
    end
```

### Stage Summary
1. **PDF Upload & Text Extraction:** `uploadPdfMaterial` validates the `%PDF-` signature and extracts text via `pdf-parse` (`pdfExtractor.js`).
2. **Chunking:** `chunkDocumentText` splits text into 700-character chunks with 120-character overlap along paragraph and sentence boundaries (`ragRetriever.js`).
3. **Gemini Embeddings:** `generateEmbeddingsBatch` encodes chunks using `gemini-embedding-001` (`768` output dimensions, L2-normalized) and stores them atomically in `study_material_chunks.embedding`.
4. **BM25 + Semantic Retrieval:** At query time, `scoreChunksWithBm25` computes lexical BM25 scores (`k1 = 1.5`, `b = 0.75`) while `retrieveSemanticPassages` queries `pgvector` cosine similarity (`1 - (embedding <=> query_vector)`).
5. **RRF Ranking & Grounded Generation:** `fuseWithReciprocalRankFusion` merges both rankings (`score = Σ 1 / (60 + rank)`), passes the top 5 passages to Gemini (`:generateContent`), and maps `citedPassageIndices` back to verified database chunks.

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React (`19.0.0`), Vite (`6.3.0`), React Router DOM (`7.5.0`), Axios (`1.22.0`), Recharts (`3.0.0`), Lucide React (`1.0.0`) |
| Styling | Tailwind CSS (`4.1.0` via `@tailwindcss/vite`) |
| Backend | Node.js (ES Modules), Express (`5.1.0`), Zod (`3.24.0`), Multer (`2.5.0`), `pdf-parse` (`2.4.5`) |
| Database | PostgreSQL |
| ORM | Prisma (`6.6.0` / `@prisma/client`) |
| Vector Search | pgvector (`vector(768)` + HNSW `vector_cosine_ops` index) |
| AI Model | Gemini REST API (`LLM_MODEL`, e.g., `gemini-3.5-flash-lite`) + OpenAI-compatible support |
| Embeddings | `gemini-embedding-001` (`768` dimensions) |
| Authentication | JWT (`jsonwebtoken` `9.0.2` in `httpOnly` cookies) and `bcrypt` (`6.0.0`) |

---

## Project Structure

```text
studdy buddy/
├── package.json                            # Root convenience scripts
├── README.md
├── backend/
│   ├── .env.example                        # Backend environment template
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma                   # 16 PostgreSQL models + vector(768) column
│   │   └── migrations/                     # 9 Prisma SQL migrations (incl. pgvector)
│   └── src/
│       ├── app.js                          # Express app, middleware, and route mounting
│       ├── server.js                       # Server startup and graceful shutdown
│       ├── config/
│       │   ├── db.js                       # PrismaClient singleton
│       │   └── env.js                      # Environment loader and readiness checks
│       ├── controllers/                    # Express route controllers
│       ├── middleware/                     # auth, aiRateLimit, validate, upload, errorHandler
│       ├── routes/                         # /api/* Express routers
│       ├── services/                       # Domain services (planner, tutor, quiz, analytics)
│       │   └── ai/
│       │       ├── aiSchemas.js            # Zod schemas for structured LLM JSON
│       │       ├── contextLoader.js        # Context loader for Quiz, Notes, Flashcards
│       │       ├── embeddingClient.js      # Gemini gemini-embedding-001 client
│       │       ├── llmClient.js            # Gemini & OpenAI-compatible LLM client
│       │       ├── promptTemplates.js      # System/user prompt templates
│       │       ├── ragRetriever.js         # Chunking, BM25, pgvector search, RRF, backfill
│       │       └── tutorAi.service.js      # Hybrid RAG tutor & citation mapping
│       ├── utils/                          # ApiError, fileStorage, ownership, pdfExtractor, studyScheduler
│       └── validators/                     # Zod request validators
└── frontend/
    ├── .env.example                        # Frontend environment template
    ├── index.html                          # Pre-paint theme script + root mount
    ├── package.json
    ├── vite.config.js                      # Vite config + /api dev proxy to :5000
    ├── public/
    │   └── favicon.svg                     # LearnSphere SVG favicon
    └── src/
        ├── App.jsx                         # Providers and React Router routes
        ├── index.css                       # Tailwind v4 @theme tokens & dark mode CSS vars
        ├── context/                        # ThemeContext, AuthContext, FocusTimerContext, ReminderContext
        ├── hooks/                          # useHealthCheck, useAiAction
        ├── services/                       # axiosClient & API service modules
        ├── components/                     # auth, common (BrandLogo), dashboard, evaluations, home, illustrations, layout, planner, quizzes, subjects
        └── pages/                          # DashboardPage, SubjectsPage, SubjectDetailPage, StudyPlannerPage, AiTutorPage, QuizzesPage, AnswerEvaluationPage, NotesPage, FlashcardsPage, ProgressPage, FocusTimerPage, RemindersPage, SettingsPage, LoginPage, RegisterPage, ForgotPasswordPage
```

---

## Installation and Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/mahek02007/Study-buddy.git
   ```

2. **Navigate to the project folder:**
   ```bash
   cd Study-buddy
   ```
   *(If your local checkout directory is `studdy buddy`, open that folder.)*

3. **Install dependencies:**
   ```bash
   npm run install:all
   ```

4. **Configure environment variables:**
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
   Populate `DATABASE_URL`, `JWT_SECRET`, `LLM_PROVIDER`, `LLM_MODEL`, and `LLM_API_KEY` in `backend/.env` (see [Environment Variables](#environment-variables)).

5. **Set up the database:**
   Ensure a PostgreSQL 14+ instance (local or hosted, e.g., Neon) is running with the `pgvector` extension available, and set `DATABASE_URL` in `backend/.env`.

6. **Run Prisma migrations and generate the client:**
   ```bash
   npm --prefix backend run prisma:deploy
   npm run prisma:generate
   ```

7. **Start the backend:**
   ```bash
   npm run dev:backend
   ```
   The API server starts on `http://localhost:5000`.

8. **Start the frontend:**
   In a second terminal from the project root:
   ```bash
   npm run dev:frontend
   ```
   The Vite dev server starts on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:5000`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Purpose | Example Placeholder |
|---|---|---|
| `NODE_ENV` | Runtime environment (`development` or `production`) | `development` |
| `PORT` | Express server port | `5000` |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string for Prisma | `postgresql://USER:PASSWORD@HOST:5432/study_buddy?sslmode=require` |
| `JWT_SECRET` | Secret for signing JWT cookies (min 16 characters) | `replace-with-a-random-secret-at-least-16-chars` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `AUTH_COOKIE_NAME` | `httpOnly` cookie name (optional, defaults to `sb_token`) | `sb_token` |
| `LLM_PROVIDER` | AI provider mode (`gemini` or `openai-compatible`) | `gemini` |
| `LLM_API_BASE_URL` | Base URL (required for `openai-compatible`; optional for Gemini) | `https://api.openai.com/v1` |
| `LLM_API_KEY` | Backend-only API key for Gemini / LLM & embeddings | `your-gemini-api-key` |
| `LLM_MODEL` | LLM model identifier for text/JSON generation | `gemini-3.5-flash-lite` |
| `LLM_EMBEDDING_MODEL` | Gemini embedding model (optional, defaults to `gemini-embedding-001`) | `gemini-embedding-001` |
| `LLM_EMBEDDING_DIMENSIONS` | Embedding vector dimension (optional, defaults to `768`) | `768` |

### Frontend (`frontend/.env`)

| Variable | Purpose | Example Placeholder |
|---|---|---|
| `VITE_API_URL` | Backend API base URL (`/api` in dev for Vite proxy, or full backend URL in production) | `/api` |

> Never place `LLM_API_KEY`, `JWT_SECRET`, or `DATABASE_URL` in `frontend/.env`.

---

## Database Design

LearnSphere uses **16 Prisma models** defined in `backend/prisma/schema.prisma`, scoped to each authenticated `User`:

- **Core Academic & RAG Models:** `User`, `Subject`, `SyllabusTopic`, `StudyMaterial`, `StudyMaterialChunk` (`embedding Unsupported("vector(768)")?`, `embeddingModel`), `TutorConversation`, `TutorMessage`.
- **Planning, Assessment & Productivity Models:** `StudyPlan`, `StudySession`, `Quiz`, `Question`, `QuizAttempt`, `AnswerEvaluation`, `Note`, `Flashcard`, `Reminder`.

```mermaid
erDiagram
    User ||--o{ Subject : owns
    User ||--o{ StudyPlan : schedules
    User ||--o{ Reminder : sets
    User ||--o{ AnswerEvaluation : submits
    User ||--o{ TutorConversation : starts
    User ||--o{ Note : writes

    Subject ||--o{ SyllabusTopic : contains
    Subject ||--o{ StudyMaterial : stores
    Subject ||--o{ StudySession : logs
    Subject ||--o{ Quiz : generates
    Subject ||--o{ Flashcard : organizes

    StudyMaterial ||--o{ StudyMaterialChunk : splits_into
    TutorConversation ||--o{ TutorMessage : has
    Quiz ||--o{ Question : includes
    Quiz ||--o{ QuizAttempt : records
```

Migration `20261224122000_pgvector_embeddings` enables `CREATE EXTENSION IF NOT EXISTS vector;`, adds `embedding vector(768)` and `embeddingModel` to `study_material_chunks`, and creates an HNSW index (`study_material_chunks_embedding_hnsw_idx` using `vector_cosine_ops`).

---

## API Documentation

All endpoints are mounted under `/api` (`backend/src/routes/index.js`). Protected routes require a valid `sb_token` cookie (or `Authorization: Bearer <token>`).

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new user and issue `httpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Authenticate credentials and issue JWT cookie |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/auth/me` | Return current authenticated user profile |
| `GET` | `/api/health` | Return API, database, auth, and AI readiness status (public) |

### Study Materials

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/subjects` | List authenticated user's subjects |
| `POST` | `/api/subjects` | Create a new subject |
| `GET` / `PATCH` / `DELETE` | `/api/subjects/:id` | Read, update, or delete a subject |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/syllabus-topics` | Manage syllabus topics and completion status |
| `POST` | `/api/study-materials/upload` | Upload PDF, extract text, chunk, and generate embeddings |
| `GET` | `/api/study-materials/:id/download` | Download uploaded PDF securely |
| `GET` / `PATCH` / `DELETE` | `/api/study-materials/:id` | List, update, or delete study material records |

### AI Tutor

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/tutor/conversations` | List user's tutor conversations |
| `POST` | `/api/tutor/conversations` | Create a new tutor conversation |
| `GET` / `DELETE` | `/api/tutor/conversations/:id` | Fetch conversation history or delete conversation |
| `POST` | `/api/tutor/conversations/:id/messages` | Run Hybrid RAG retrieval, generate AI reply, and save messages |
| `GET` / `POST` | `/api/ai/status` & `/api/ai/test-connection` | Check backend AI configuration and test LLM connectivity |

### Study Planner

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` | `/api/study-plans` | List or create study plan tasks |
| `PATCH` / `DELETE` | `/api/study-plans/:id` | Update status/details or delete a study plan task |
| `POST` | `/api/study-plans/generate` | Generate priority- and exam-aware daily/weekly timetable |
| `POST` | `/api/study-plans/reorganize` | Reschedule missed or pending tasks |

### Quizzes

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` | `/api/quizzes` | List or create quizzes |
| `POST` | `/api/quizzes/generate` | Generate and save AI quiz (`MULTIPLE_CHOICE` / `SHORT_ANSWER`) |
| `POST` | `/api/quizzes/:id/submit` | Grade quiz submission and save `QuizAttempt` |
| `GET` / `DELETE` | `/api/quiz-attempts` | List or delete quiz attempt history |
| `GET` / `POST` | `/api/evaluations` | Evaluate descriptive answers and list evaluation history |

### Notes and Flashcards

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/notes` | Manage notes (`POST /api/notes/generate` for AI notes) |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/flashcards` | Manage flashcards (`POST /api/flashcards/generate` for AI cards) |

### Analytics

| Method | Endpoint | Description |
|---|---|---|
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/study-sessions` | Log and manage Focus Timer study sessions |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/reminders` | Manage study, revision, and exam reminders |
| `GET` | `/api/analytics/overview` | Compute live study hours, streak, quiz history, and strong/weak topics |

---

## AI and RAG Implementation

- **Implemented in AI Study Tutor (`tutorAi.service.js`, `ragRetriever.js`, `embeddingClient.js`):**
  - **Embedding Generation:** Uses Gemini `gemini-embedding-001` (`768` dimensions, L2-normalized) via native `fetch`—kept separate from LLM answer generation (`:generateContent`).
  - **Atomic Indexing & Backfill:** `indexMaterialChunks` prepares chunks and embeddings before deleting old rows inside a batched `prisma.$transaction` (`createManyAndReturn` + parameterized `UPDATE ... FROM unnest(...)`), preventing `P2028` transaction timeouts. Existing chunks with `NULL` embeddings are backfilled via `ensureChunkEmbeddings` / `backfillAllChunkEmbeddings`.
  - **Hybrid Retrieval + RRF:** `retrieveRelevantPassages` runs `scoreChunksWithBm25` (`k1 = 1.5`, `b = 0.75`) and `retrieveSemanticPassages` (`pgvector` cosine similarity, `minSimilarity = 0.32`), fusing both lists via Reciprocal Rank Fusion (`RRF_K = 60`, `topK = 5`).
  - **Fallback & Guardrails:** If embedding generation fails during upload or query time, the system logs a warning and falls back to BM25 (`retrievalMode = "bm25-fallback"`). When `strictSourceMode` is enabled and 0 passages match, `askTutorWithAi` returns a deterministic not-found response without calling the LLM, and `citedPassageIndices` are validated against actual retrieved chunks.
- **Direct Context Injection in Other AI Features (Planned for RAG Upgrade):**
  - Quiz (`quizAi.service.js`), Notes (`notesAi.service.js`), and Flashcards (`flashcardAi.service.js`) generation currently use `resolveSubjectContext` (`contextLoader.js`), which passes up to 9,000 characters of subject/material text directly to the LLM rather than `ragRetriever.js`.

---

## Testing

The following local verification checks were run against the Express backend, Vite frontend, Neon PostgreSQL (`pgvector`), and Gemini API:

- **Frontend Build & Prisma Validation:**
  - `npm --prefix frontend run build` succeeded (`2988` modules transformed, `0` errors).
  - `npm --prefix backend run prisma:validate` passed.
- **Live Branding, Title & Favicon Check:**
  - Verified `http://localhost:5173/` serves `<title>LearnSphere — Your Personal AI Learning Companion</title>`, `/favicon.svg` returns `200`, and `http://localhost:5000/` returns `{ "name": "LearnSphere API", "status": "running" }`.
- **Hybrid RAG & Backfill Verification (`e2e_hybrid_rag_test.mjs`):**
  - Backfilled `9/9` existing chunks to `768`-dim `gemini-embedding-001` vectors (`vector_dims("embedding") === 768`).
  - Verified BM25 lexical retrieval (`score = 2.119`), semantic cosine retrieval on a paraphrased query with zero keyword overlap (`BM25 hits = 0`, `similarity = 0.6813`), Hybrid RRF retrieval (`retrievalMode = hybrid-rrf`), grounded citations, `strictSourceMode`, and cross-user isolation (`0` leaked passages).
- **`P2028` Transaction Regression & Multi-Turn Tutor Test (`e2e_p2028_regression.mjs`):**
  - Indexed a 72-chunk, 8-page PDF with `pgvector` embeddings without `P2028` transaction timeouts, and verified multi-turn Q&A with 5 citations, conversation switching, and message persistence.

---

## Future Improvements

- Extend Hybrid RAG retrieval (`ragRetriever.js`) to **Quiz**, **Notes**, and **Flashcard** generation.
- Add automated retrieval quality benchmarks (precision@k, recall@k, MRR) and unit/integration test suites in CI.
- Add embedding support for `openai-compatible` `/embeddings` endpoints alongside Gemini `gemini-embedding-001`.
- Add production observability, structured logging, and object storage support for uploaded PDFs.

---

## Author

- **Project:** LearnSphere
- **Author:** [Mahek Tamboli](https://github.com/mahek02007)
- **Repository:** [https://github.com/mahek02007/Study-buddy](https://github.com/mahek02007/Study-buddy)

---

**LearnSphere – Learn smarter. Grow further.**
