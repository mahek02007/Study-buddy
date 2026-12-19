# Study Buddy

Study Buddy is a full-stack AI-powered personal learning companion for school students, college students, and competitive-exam learners.

> **Current Stage:** Project Foundation (`v0.1.0`)  
> The modular React + Vite + Tailwind CSS frontend, Express + Prisma + PostgreSQL backend shell, live `/api/health` check, environment templates, and soft pastel design system are configured. Feature modules (authentication, AI tutor chat, notes, quizzes, analytics) will be built in subsequent steps.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Lucide React, Recharts
- **Backend:** Node.js, Express 5, CORS, Helmet, Morgan, dotenv, Zod
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Auth (ready to wire):** JWT (`jsonwebtoken`) & `bcrypt`
- **AI Integration (backend-only):** LLM API configured via `backend/.env`

---

## Folder Structure

```text
studdy buddy/
├── package.json                    # Root convenience scripts
├── .gitignore
├── README.md
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css               # Tailwind CSS v4 + pastel @theme tokens
│       ├── components/
│       │   ├── common/             # Button, Card, Badge, StatusPill
│       │   ├── home/               # SystemStatusSection, RoadmapSection
│       │   ├── illustrations/      # StudyMascot SVG illustration
│       │   └── layout/             # Navbar, Footer, PageContainer
│       ├── hooks/
│       │   └── useHealthCheck.js   # Polls GET /api/health
│       ├── pages/
│       │   └── HomePage.jsx
│       ├── services/
│       │   ├── apiClient.js        # Fetch wrapper (no API keys in frontend)
│       │   └── healthService.js
│       └── utils/
│           └── cn.js
└── backend/
    ├── .env.example
    ├── package.json
    ├── prisma/
    │   └── schema.prisma           # PostgreSQL datasource + starter User model
    └── src/
        ├── server.js               # HTTP server bootstrap & graceful shutdown
        ├── app.js                  # Express middleware & route mounting
        ├── config/
        │   ├── env.js              # Environment loader & config flags
        │   └── db.js               # PrismaClient singleton & DB health check
        ├── controllers/
        │   └── health.controller.js
        ├── middleware/
        │   ├── notFound.js
        │   └── errorHandler.js
        ├── routes/
        │   ├── index.js            # Central API router (/api)
        │   └── health.routes.js    # GET /api/health
        ├── services/
        │   └── health.service.js   # Real DB & env readiness report
        └── utils/
            └── ApiError.js
```

---

## Setup Instructions

### 1. Prerequisites

- **Node.js** `>= 20` (tested with Node 24)
- **npm** `>= 10`
- **PostgreSQL** `>= 14` (local install or hosted instance such as Neon / Supabase / Railway)

### 2. Install Dependencies

From the project root:

```bash
npm run install:all
```

Or install each workspace individually:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Configure Environment Variables

Copy the example environment files and fill in your real values:

**Windows PowerShell:**
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

**macOS / Linux:**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with:
- `DATABASE_URL` — your PostgreSQL connection string
- `JWT_SECRET` — a strong random string (at least 16 characters)
- `LLM_API_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` — your LLM provider settings (kept strictly server-side)

> **Security note:** Never add private API keys or database credentials to `frontend/.env`.

### 4. Generate Prisma Client & Run Migrations

Once `DATABASE_URL` is configured and PostgreSQL is running:

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Run the Application Locally

Start the backend and frontend in separate terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
npm run dev:backend
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
npm run dev:frontend
```

The Vite dev server proxies `/api/*` requests to `http://localhost:5000`. Open `http://localhost:5173` to view the Study Buddy foundation page and inspect the live `GET /api/health` status.

---

## Available Root Scripts

| Command | Description |
| --- | --- |
| `npm run install:all` | Install dependencies for both backend and frontend |
| `npm run dev:backend` | Start Express API with `node --watch` |
| `npm run dev:frontend` | Start Vite React development server |
| `npm run build:frontend` | Create production build in `frontend/dist` |
| `npm run prisma:generate` | Generate Prisma Client from `backend/prisma/schema.prisma` |
| `npm run prisma:migrate` | Run Prisma development migrations against PostgreSQL |

---

## API Health Endpoint

- `GET /` — Basic API running message
- `GET /api/health` — Returns live status for the Express server, PostgreSQL connection (via Prisma), and boolean configuration flags for JWT auth and LLM integration (never exposing secret values).
