# LearnSphere

**Learn smarter. Grow further.**  
*Your Personal AI Learning Companion*

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.1-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Gemini AI](https://img.shields.io/badge/Gemini-LLM_%26_Embeddings-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)

LearnSphere is a full-stack AI-powered personal learning companion built for school students, college learners, and competitive-exam aspirants. It brings together syllabus tracking, smart timetable scheduling, **Hybrid RAG (BM25 + pgvector semantic search + Reciprocal Rank Fusion)** tutoring over uploaded PDFs, AI quiz generation, descriptive answer evaluation, structured notes, active-recall flashcards, focus timers, reminders, and live progress analytics in a responsive Light and Dark mode interface.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technical Architecture](#technical-architecture)
- [Hybrid RAG Pipeline](#hybrid-rag-pipeline)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Database Design](#database-design)
- [Screenshots](#screenshots)
- [Testing](#testing)
- [Future Improvements](#future-improvements)
- [Author and Contribution](#author-and-contribution)

---

## Project Overview

### What LearnSphere Does
LearnSphere consolidates a student's entire study workflow into one authenticated workspace: organizing subjects and syllabus chapters, uploading PDF notes, generating conflict-free study schedules, chatting with an AI tutor grounded in uploaded documents, practicing quizzes and descriptive answers, reviewing flashcards, and tracking study streaks and weak topics.

### Problem It Solves
Students often juggle disconnected tools for schedules, PDFs, flashcards, timers, and generic AI chatbots that hallucinate outside their course syllabus. LearnSphere connects every study artifact to PostgreSQL and grounds AI tutor responses directly in the student's uploaded PDFs with verifiable chunk citations and a strict-source guardrail.

### Who Can Use It
- **School Students (`SCHOOL`):** Structured daily goals, simple concept explanations, and revision reminders.
- **College Students (`COLLEGE`):** PDF-grounded tutoring over lecture slides, structured notes, and descriptive answer feedback.
- **Competitive-Exam Learners (`COMPETITIVE`):** Priority-weighted timetables, difficulty-tagged syllabus mastery, and targeted weak-topic analytics.

### How AI Personalizes the Experience
- Adapts explanations, notes, quizzes, and flashcards to the user's `educationLevel` (`SCHOOL`, `COLLEGE`, or `COMPETITIVE`).
- Grounds AI Tutor responses in the user's own uploaded PDFs via Hybrid RAG.
- Evaluates descriptive answers against optional marking schemes and flags weak topics (`< 75%`) in analytics.

---

## Key Features

- **AI Study Tutor:** Multi-turn conversational tutor (`TutorConversation`, `TutorMessage`) with step-by-step explanations, examples, analogies, quick-check questions, and follow-up suggestions.
- **Hybrid RAG Architecture:** Combines **pgvector** semantic cosine similarity and **BM25** lexical keyword scoring using **Reciprocal Rank Fusion (RRF)** in `backend/src/services/ai/ragRetriever.js`.
- **Gemini Text Embeddings:** Generates 768-dimensional normalized vectors via `gemini-embedding-001` (`backend/src/services/ai/embeddingClient.js`).
- **Semantic Search & PostgreSQL + pgvector:** Stores `vector(768)` embeddings in `study_material_chunks` indexed with an HNSW cosine index (`vector_cosine_ops`).
- **BM25 Keyword Retrieval:** Tokenizes text with stop-word removal (`k1 = 1.5`, `b = 0.75`) plus multi-word phrase/stem bonuses to preserve exact-term precision.
- **PDF Text Extraction & Chunking:** Validates `%PDF-` file signatures, extracts text with `pdf-parse`, and chunks documents into 700-character segments with 120-character overlap.
- **Context-Grounded Answers & Citations:** Maps validated 1-based `citedPassageIndices` returned by the LLM back to exact database chunks (file name, chunk index, excerpt, and score).
- **Strict Uploaded Material Only Mode:** Deterministic guardrail (`strictSourceMode`) that refuses to answer from general model weights when no matching PDF passages are retrieved.
- **Smart Study Planner:** Generates daily and weekly timetables weighted by exam proximity, topic difficulty, and priority; includes revision sessions, capacity-deficit warnings, and missed-task reorganization.
- **AI Quiz Generation:** Generates `MULTIPLE_CHOICE` and `SHORT_ANSWER` quizzes across `EASY`, `MEDIUM`, and `HARD` difficulties, grades attempts, and stores attempt history.
- **Answer Evaluation:** Evaluates descriptive answers with criteria breakdowns, keyword analysis, missing points, improvement suggestions, an improved sample answer, and an explicit AI-estimate disclaimer.
- **Notes & Flashcards:** Generates structured notes (key concepts, definitions, examples, formulas) and Q&A flashcards with flip animations and `NEW` / `NEEDS_REVISION` / `KNOWN` status tracking.
- **Progress Analytics:** Recharts dashboards computed from live PostgreSQL records (daily/weekly study hours, subject-wise study time, quiz score trend, planned vs. completed sessions, strong/weak topics, and syllabus completion).
- **Focus Timer & Reminders:** Persistent Pomodoro/custom focus timer (`FocusTimerContext`) that logs `StudySession` records to subjects, paired with `ReminderContext` alerts and browser notifications.
- **Light & Dark Themes:** Global `ThemeContext` with CSS custom properties, Tailwind v4 `dark` variant, `localStorage` persistence, `prefers-color-scheme` detection, and a pre-paint inline script in `frontend/index.html` to prevent theme flash.

---

## Technical Architecture

```mermaid
flowchart TD
    FE["Frontend (React 19 + Vite + Tailwind CSS v4)"] -->|"/api/* (Axios + httpOnly JWT Cookie)"| API["Backend REST API (Node.js + Express 5)"]

    API --> DB["PostgreSQL + Prisma ORM"]
    API --> GEMINI["Gemini API (LLM + Embeddings)"]
    API --> RAG["Hybrid RAG Pipeline"]

    subgraph RAG_PIPE["Hybrid RAG Pipeline (backend/src/services/ai/)"]
        direction TB
        PDF["PDF Extraction (pdf-parse)"]
        CHUNK["Text Chunking (700 chars / 120 overlap)"]
        EMB["Gemini Embeddings (gemini-embedding-001, 768-dim)"]
        VEC["pgvector Semantic Search (HNSW Cosine)"]
        BM25["BM25 Keyword Search (k1=1.5, b=0.75)"]
        RRF["Reciprocal Rank Fusion (k=60, Top 5)"]
        RESP["Context-Grounded AI Response + Citations"]

        PDF --> CHUNK --> EMB --> VEC
        CHUNK --> BM25
        VEC --> RRF
        BM25 --> RRF
        RRF --> RESP
    end

    RAG --> RAG_PIPE
```

### Component Responsibilities
- **Frontend (`frontend/src/`):** Single-page React application with React Router v7, `AuthContext`, `ThemeContext`, `FocusTimerContext`, `ReminderContext`, Axios API services (`withCredentials: true`), and Recharts visualizations.
- **Backend REST API (`backend/src/`):** Express 5 server with Helmet, CORS, Morgan, cookie-based JWT auth (`requireAuth`), Zod request validation (`validateBody`, `validateQuery`, `validateParams`), per-user AI rate limiting (`aiRateLimit`), and centralized Prisma/API error handling (`errorHandler.js`).
- **PostgreSQL + Prisma (`backend/prisma/`):** Relational persistence across 16 models plus `pgvector` `vector(768)` storage for study material chunks.
- **Gemini API (`llmClient.js` & `embeddingClient.js`):** Backend-only HTTP calls via Node's native `fetch` to Gemini endpoints (`:generateContent` for structured JSON generation and `:embedContent` / `:batchEmbedContents` for embeddings). Also supports `openai-compatible` endpoints for LLM text generation.

---

## Hybrid RAG Pipeline

LearnSphere's AI Tutor uses a **two-stage Hybrid RAG pipeline** that combines dense semantic vector retrieval with sparse lexical BM25 retrieval. Embedding generation and LLM answer generation are strictly decoupled:

- **Embedding Model (`embeddingClient.js`):** `gemini-embedding-001` (`:embedContent` for `RETRIEVAL_QUERY`, `:batchEmbedContents` for `RETRIEVAL_DOCUMENT`) outputting **768-dimensional** L2-normalized vectors.
- **Answer Generation Model (`llmClient.js`):** Configured `LLM_MODEL` (e.g., `gemini-3.5-flash-lite` via `:generateContent` with `responseMimeType: "application/json"` and Zod schema validation).

```mermaid
flowchart LR
    subgraph INGEST["1. Document Ingestion & Indexing"]
        U["PDF Upload (Multer)"] --> E["Extract Text (pdf-parse)"]
        E --> C["Chunk Text (700 chars, 120 overlap)"]
        C --> EB["Batch Embed Chunks (gemini-embedding-001, 768d)"]
        EB --> PG["Atomic Transaction: Save Chunks + vector(768) in PostgreSQL"]
    end

    subgraph QUERY["2. Query Retrieval & Grounded Generation"]
        Q["Student Question + Topic"] --> QE["Embed Query (RETRIEVAL_QUERY, 768d)"]
        Q --> BM["BM25 + Phrase Scoring"]
        QE --> VS["pgvector Cosine Similarity (1 - <=>, HNSW)"]
        BM --> RRF["Reciprocal Rank Fusion (RRF, k=60)"]
        VS --> RRF
        RRF --> TOP5["Top 5 Passages"]
        TOP5 --> GUARD{"strictSourceMode & 0 passages?"}
        GUARD -->|Yes| NF["Deterministic Not-Found Guardrail (No LLM Call)"]
        GUARD -->|No| LLM["Gemini LLM (:generateContent, JSON Schema)"]
        LLM --> CIT["Map citedPassageIndices -> Verified Chunks"]
    end
```

### Step-by-Step Pipeline Breakdown
1. **PDF Text Extraction (`backend/src/utils/pdfExtractor.js`):** Verifies the `%PDF-` binary signature (`hasPdfSignature`) and extracts cleaned text via `PDFParse` (`pdf-parse` v2.4.5).
2. **Text Chunking (`chunkDocumentText` in `ragRetriever.js`):** Splits extracted text into **700-character** chunks with **120-character** overlap, preferring paragraph (`\n\n`), sentence (`. `), newline, or space boundaries.
3. **Embedding Generation (`generateEmbeddingsBatch` / `generateEmbedding`):** Calls Gemini `gemini-embedding-001` with `outputDimensionality: 768` and L2-normalizes each vector (`normalizeVector`). If the embedding API is temporarily unavailable, indexing logs a warning and still persists text chunks so PDF uploads never fail.
4. **768-Dimensional Vector Storage (`pgvector`):** Stores embeddings in `study_material_chunks.embedding` (`vector(768)`) using an atomic Prisma transaction (`createManyAndReturn` + batched `UPDATE ... FROM unnest(...)`) and indexes them with `HNSW (vector_cosine_ops)`.
5. **Cosine Similarity Semantic Retrieval (`retrieveSemanticPassages`):** Executes a user-scoped `$queryRaw` cosine similarity query (`1 - (c."embedding" <=> $vector::vector)`) with a minimum similarity threshold (`0.32`).
6. **BM25 Keyword Retrieval (`scoreChunksWithBm25`):** Computes BM25 scores (`k1 = 1.5`, `b = 0.75`) with stop-word filtering plus exact-phrase and multi-term overlap bonuses.
7. **Reciprocal Rank Fusion (`fuseWithReciprocalRankFusion`):** Combines BM25 and semantic rankings via `score = Σ 1 / (60 + rank)`, boosting passages that score well in both lexical and semantic retrieval.
8. **Top-5 Passage Selection:** Passes the top `5` fused passages (`topK = 5`) into `buildTutorPrompt` (`promptTemplates.js`), or falls back automatically to BM25 if query embedding fails.
9. **Gemini Answer Generation (`askTutorWithAi`):** Sends retrieved passages, conversation history (last 10 messages), and grounding instructions to `callLlmStructured`, validating the output against `tutorResponseSchema`.
10. **Citation Mapping & Strict-Source Guardrails:** Maps 1-based `citedPassageIndices` back to real database chunks (preventing fabricated citations). When `strictSourceMode` is enabled and 0 passages match, the tutor returns a deterministic not-found response without calling the LLM.

> **Note on Other AI Modules:** Quiz, Notes, and Flashcards generation (`quizAi.service.js`, `notesAi.service.js`, `flashcardAi.service.js`) currently load subject/material text via `contextLoader.js` (`resolveSubjectContext`, up to 9,000 characters) rather than the Hybrid RAG pipeline.

---

## Technology Stack

| Layer | Technologies & Installed Versions |
|---|---|
| **Frontend** | React `19.0.0`, Vite `6.3.0`, Tailwind CSS `4.1.0` (`@tailwindcss/vite`), React Router DOM `7.5.0`, Axios `1.22.0`, Lucide React `1.0.0`, Recharts `3.0.0` |
| **Backend** | Node.js (ES Modules), Express `5.1.0`, Zod `3.24.0`, Multer `2.5.0`, `pdf-parse` `2.4.5`, Helmet `8.1.0`, CORS `2.8.5`, Morgan `1.10.0`, `cookie-parser` `1.4.7`, `dotenv` `16.5.0` |
| **Database** | PostgreSQL with `pgvector` extension (`vector(768)` + HNSW index), Prisma `6.6.0` (`@prisma/client`) |
| **AI & RAG** | Gemini REST API (`gemini-embedding-001` for 768-dim embeddings, configured `LLM_MODEL` for generation), OpenAI-compatible chat completions support, custom BM25 + RRF engine |
| **Authentication** | `bcrypt` `6.0.0` password hashing, `jsonwebtoken` `9.0.2` stored in `httpOnly` `sb_token` cookies |
| **Deployment** | Managed PostgreSQL (e.g., Neon), Node.js host for `backend/`, static SPA host (e.g., Vercel / Netlify / Cloudflare Pages) for `frontend/dist` |

---

## Project Structure

```text
studdy buddy/
├── package.json                            # Root workspace convenience scripts
├── README.md
├── backend/
│   ├── .env.example                        # Backend environment template
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma                   # 16 PostgreSQL models + pgvector column
│   │   └── migrations/                     # 9 Prisma SQL migrations (incl. pgvector)
│   └── src/
│       ├── app.js                          # Express app, Helmet, CORS, cookies, routes
│       ├── server.js                       # HTTP server bootstrap & graceful shutdown
│       ├── config/
│       │   ├── db.js                       # PrismaClient singleton
│       │   └── env.js                      # Environment loader & validation helpers
│       ├── controllers/                    # HTTP request handlers
│       ├── middleware/                     # auth, aiRateLimit, validate, upload, errorHandler
│       ├── routes/                         # Express /api/* route definitions
│       ├── services/                       # Domain services (planner, tutor, quiz, analytics, etc.)
│       │   └── ai/
│       │       ├── aiSchemas.js            # Zod schemas for structured LLM JSON
│       │       ├── contextLoader.js        # Subject/material text loader (Quiz/Notes/Flashcards)
│       │       ├── embeddingClient.js      # Gemini gemini-embedding-001 client (768-dim)
│       │       ├── llmClient.js            # Gemini & OpenAI-compatible LLM client
│       │       ├── promptTemplates.js      # Reusable system/user prompt builders
│       │       ├── ragRetriever.js         # Chunking, BM25, pgvector search, RRF, backfill
│       │       ├── tutorAi.service.js      # RAG tutor orchestration & citation mapping
│       │       └── ...                     # quizAi, notesAi, flashcardAi, evaluationAi services
│       ├── utils/                          # ApiError, fileStorage, ownership, pdfExtractor, studyScheduler
│       └── validators/                     # Zod schemas for API inputs
└── frontend/
    ├── .env.example                        # Frontend environment template
    ├── index.html                          # Pre-paint theme script + root mount
    ├── package.json
    ├── vite.config.js                      # Vite config + /api proxy to localhost:5000
    └── src/
        ├── App.jsx                         # ThemeProvider, AuthProvider, routes
        ├── index.css                       # Tailwind v4 @theme tokens & dark mode variables
        ├── context/                        # ThemeContext, AuthContext, FocusTimerContext, ReminderContext
        ├── hooks/                          # useHealthCheck, useAiAction
        ├── services/                       # axiosClient & domain API wrappers
        ├── components/                     # auth, common, dashboard, evaluations, home, illustrations, layout, planner, quizzes, subjects
        └── pages/                          # DashboardPage, SubjectsPage, SubjectDetailPage, StudyPlannerPage, AiTutorPage, QuizzesPage, AnswerEvaluationPage, NotesPage, FlashcardsPage, ProgressPage, FocusTimerPage, RemindersPage, SettingsPage, LoginPage, RegisterPage, ForgotPasswordPage
```

---

## Installation and Setup

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10`
- **PostgreSQL** `>= 14` with the **`pgvector`** extension available (e.g., Neon, Supabase, or local PostgreSQL with `pgvector` installed)
- **Gemini API Key** (for LLM generation and `gemini-embedding-001` embeddings)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd "studdy buddy"
```

### 2. Install Dependencies
Install both backend and frontend dependencies from the project root:
```bash
npm run install:all
```
Or install each workspace separately:
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure Environment Variables
Create `backend/.env` and `frontend/.env` from the provided templates:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Fill in `DATABASE_URL`, `JWT_SECRET`, `LLM_PROVIDER`, `LLM_MODEL`, and `LLM_API_KEY` in `backend/.env` (see [Environment Variables](#environment-variables)).

### 4. Set Up PostgreSQL, Enable `pgvector`, and Run Migrations
The migration `20261224122000_pgvector_embeddings` automatically executes `CREATE EXTENSION IF NOT EXISTS vector;` and creates the `vector(768)` column and HNSW index.

Apply all migrations and generate the Prisma client:
```bash
npm --prefix backend run prisma:deploy
npm run prisma:generate
```
*(For local schema development migrations, use `npm run prisma:migrate`.)*

### 5. Start the Backend and Frontend
Run the backend and frontend in separate terminals from the project root:
```bash
# Terminal 1: Start Express API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Start Vite dev server (http://localhost:5173)
npm run dev:frontend
```
Vite proxies `/api/*` requests to `http://localhost:5000` in development (`frontend/vite.config.js`).

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development` or `production` |
| `PORT` | No | `5000` | Express server port |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string for Prisma |
| `JWT_SECRET` | **Yes** | — | JWT signing secret (minimum 16 characters) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token expiration duration |
| `AUTH_COOKIE_NAME` | No | `sb_token` | `httpOnly` cookie name for JWT session |
| `LLM_PROVIDER` | **Yes** | `openai-compatible` | `gemini` or `openai-compatible` |
| `LLM_API_BASE_URL` | Conditional | Gemini v1beta URL | Required for `openai-compatible`; optional override for Gemini |
| `LLM_API_KEY` | **Yes** | — | Backend-only LLM & embedding API key |
| `LLM_MODEL` | **Yes** | — | LLM model name (e.g., `gemini-2.5-flash` or `gemini-3.5-flash-lite`) |
| `LLM_EMBEDDING_MODEL` | No | `gemini-embedding-001` | Gemini embedding model name |
| `LLM_EMBEDDING_DIMENSIONS` | No | `768` | Output dimensionality for `pgvector` (`vector(768)`) |

#### Safe `backend/.env` Example
```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/study_buddy?sslmode=require

JWT_SECRET=replace-with-a-random-secret-at-least-16-chars
JWT_EXPIRES_IN=7d

LLM_PROVIDER=gemini
LLM_API_BASE_URL=
LLM_API_KEY=your-gemini-api-key
LLM_MODEL=gemini-3.5-flash-lite
LLM_EMBEDDING_MODEL=gemini-embedding-001
LLM_EMBEDDING_DIMENSIONS=768
```

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `/api` | API base URL (`/api` in dev, or deployed `https://.../api` URL in production) |

> Never place `LLM_API_KEY`, `JWT_SECRET`, or `DATABASE_URL` in `frontend/.env`.

---

## API Documentation

All routes are mounted under `/api` (`backend/src/routes/index.js`). Protected routes require a valid `sb_token` cookie (or `Authorization: Bearer <token>`).

| Group | Method & Endpoint | Auth | Purpose |
|---|---|---|---|
| **Health** | `GET /api/health` | Public | API, PostgreSQL, auth, and AI config status |
| **Auth** | `POST /api/auth/register` | Public | Register user and set `httpOnly` JWT cookie |
| | `POST /api/auth/login` | Public | Authenticate user and set JWT cookie |
| | `POST /api/auth/logout` | Public | Clear session cookie |
| | `GET /api/auth/me` | Required | Get current authenticated user profile |
| **Subjects & Syllabus** | `GET / POST /api/subjects` | Required | List or create user subjects |
| | `GET / PATCH / DELETE /api/subjects/:id` | Required | Read, update, or delete a subject |
| | `GET / POST / PATCH / DELETE /api/syllabus-topics` | Required | Manage syllabus topics and completion status |
| **Study Materials (PDF)** | `POST /api/study-materials/upload` | Required | Upload PDF, extract text, chunk, and embed |
| | `GET /api/study-materials/:id/download` | Required | Download uploaded PDF securely |
| | `GET / PATCH / DELETE /api/study-materials/:id` | Required | Manage uploaded study material records |
| **Study Planner** | `GET / POST / PATCH / DELETE /api/study-plans` | Required | Manage study plan tasks |
| | `POST /api/study-plans/generate` | Required | Generate priority/exam-aware timetable |
| | `POST /api/study-plans/reorganize` | Required | Reschedule missed or pending tasks |
| **AI Tutor (Hybrid RAG)** | `GET / POST /api/tutor/conversations` | Required | List or create tutor conversations |
| | `GET / DELETE /api/tutor/conversations/:id` | Required | Load conversation history or delete chat |
| | `POST /api/tutor/conversations/:id/messages` | Required | Ask question using Hybrid RAG + save turn |
| **Quizzes & Questions** | `GET / POST /api/quizzes` | Required | List or create quizzes |
| | `POST /api/quizzes/generate` | Required | Generate and save AI quiz (`MULTIPLE_CHOICE` / `SHORT_ANSWER`) |
| | `POST /api/quizzes/:id/submit` | Required | Grade quiz submission and record `QuizAttempt` |
| | `GET / DELETE /api/quiz-attempts` | Required | View or delete quiz attempt history |
| **Answer Evaluation** | `GET / POST /api/evaluations` | Required | Evaluate descriptive answers and list history |
| **Notes & Flashcards** | `GET / POST / PATCH / DELETE /api/notes` | Required | Manage notes (`POST /api/notes/generate` for AI notes) |
| | `GET / POST / PATCH / DELETE /api/flashcards` | Required | Manage flashcards (`POST /api/flashcards/generate` for AI cards) |
| **Focus, Reminders & Analytics** | `GET / POST / PATCH / DELETE /api/study-sessions` | Required | Log and manage Focus Timer study sessions |
| | `GET / POST / PATCH / DELETE /api/reminders` | Required | Manage study, revision, and exam reminders |
| | `GET /api/analytics/overview` | Required | Compute live study hours, streak, quiz trends, and strong/weak topics |
| **AI Utility** | `GET /api/ai/status` & `POST /api/ai/test-connection` | Required | Inspect backend AI readiness and test LLM connectivity |

---

## Database Design

LearnSphere uses **16 Prisma models** in `backend/prisma/schema.prisma`, all isolated by `userId` (directly or via `Subject`):

- **Core Learning & RAG Models:**
  - `User` (`id`, `name`, `email`, `password`, `educationLevel`, `createdAt`)
  - `Subject` (`id`, `name`, `description`, `examDate`, `userId`)
  - `SyllabusTopic` (`id`, `chapter`, `title`, `description`, `difficulty`, `completionStatus`, `orderIndex`, `subjectId`)
  - `StudyMaterial` (`id`, `fileName`, `fileType`, `filePath`, `fileSize`, `extractedText`, `subjectId`)
  - `StudyMaterialChunk` (`id`, `materialId`, `chunkIndex`, `content`, `wordCount`, `embedding Unsupported("vector(768)")?`, `embeddingModel`, `createdAt`) — stores 768-dimensional embeddings in PostgreSQL via `pgvector` with an HNSW cosine index (`study_material_chunks_embedding_hnsw_idx`).
  - `TutorConversation` & `TutorMessage` — persist chat threads, linked subject/topic/material context, and structured AI replies (including `citations` and `notFoundInSource`).
- **Productivity & Assessment Models:**
  - `StudyPlan` & `StudySession`
  - `Quiz`, `Question`, & `QuizAttempt`
  - `AnswerEvaluation`
  - `Note`, `Flashcard`, & `Reminder`

---

## Screenshots

> Add your captured application screenshots to `docs/screenshots/` and update the image links below.

| View | Preview |
|---|---|
| **Dashboard (Light Mode)** | `![Dashboard Light Mode](docs/screenshots/dashboard-light.png)` |
| **Dashboard (Dark Mode)** | `![Dashboard Dark Mode](docs/screenshots/dashboard-dark.png)` |
| **AI Study Tutor & Hybrid RAG Citations** | `![AI Study Tutor Citations](docs/screenshots/ai-tutor-citations.png)` |
| **Smart Study Planner** | `![Study Planner](docs/screenshots/study-planner.png)` |
| **AI Quiz Generator** | `![Quiz Generator](docs/screenshots/quiz-generator.png)` |
| **Descriptive Answer Evaluator** | `![Answer Evaluator](docs/screenshots/answer-evaluator.png)` |
| **Notes & Flashcards** | `![Notes and Flashcards](docs/screenshots/notes-flashcards.png)` |
| **Progress Analytics** | `![Progress Analytics](docs/screenshots/progress-analytics.png)` |

---

## Testing

The following verification checks and end-to-end tests were executed against the live Express server, Vite frontend, Neon PostgreSQL (`pgvector`), and Gemini API:

- **Hybrid RAG & Backfill Verification (`e2e_hybrid_rag_test.mjs`):**
  - Existing chunk backfill (`9/9` chunks updated from `NULL` to `768`-dim `gemini-embedding-001` vectors).
  - Verified `vector_dims("embedding") === 768` in PostgreSQL.
  - Verified BM25 lexical retrieval (`score = 2.119`), semantic cosine retrieval on paraphrased queries with zero keyword overlap (`BM25 hits = 0`, `similarity = 0.6813`), and Hybrid RRF retrieval (`retrievalMode = hybrid-rrf`).
  - Verified AI Tutor grounded citations, deterministic `strictSourceMode` guardrail (`notFoundInSource = true` on unrelated queries), and cross-user isolation (`0` leaked passages for a second user).
- **`P2028` Transaction Regression & Multi-Turn Tutor Test (`e2e_p2028_regression.mjs`):**
  - Uploaded an 8-page PDF generating **72 chunks** and indexed all chunks + 768-dim embeddings in a batched PostgreSQL transaction without `P2028` transaction timeouts.
  - Verified sequential multi-turn questions in Conversation 1 (`citations = 5`), switching to Conversation 2, and reloading Conversation 1 with all 4 messages persisted.
- **Full-Stack E2E Check (`e2e_fullstack_check.mjs`) & Frontend Build:**
  - Verified `npm --prefix frontend run build` (`2987` modules transformed) and `npm --prefix backend run prisma:validate`.
  - Verified end-to-end workflows across auth, subjects/PDF upload, planner, quizzes, answer evaluation, tutor RAG, notes, flashcards, focus timer, reminders, analytics, and cross-user isolation.

---

## Future Improvements

- Extend Hybrid RAG (`ragRetriever.js`) to **Quiz**, **Notes**, and **Flashcard** generation so large multi-chapter PDFs are retrieved semantically instead of using `contextLoader.js` prefix slicing.
- Add automated retrieval quality benchmarks (precision@k, recall@k, MRR) across sample academic PDFs.
- Add embedding support for `openai-compatible` endpoints (`/embeddings`) alongside Gemini `gemini-embedding-001`.
- Add structured observability, health metrics, and automated CI test pipelines for production monitoring and scalability.

---

## Author and Contribution

**Author:** [Your Name](https://github.com/your-github-username)

Contributions, issues, and feature requests are welcome. Feel free to fork the repository, open an issue, or submit a pull request.

This project is open for educational and portfolio showcase use. Add a `LICENSE` file (such as MIT) if you distribute it publicly.
