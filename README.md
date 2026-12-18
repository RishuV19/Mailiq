<div align="center">

<img src="docs/images/mailiq-hero.jpg" alt="MailIQ — AI-Powered Email Triage & Deadline Voice Alerts" width="100%" />

# MailIQ

### AI-Powered Email Triage & Deadline Voice-Alert SaaS

*Never miss a critical submission, assessment, or grant deadline — MailIQ scans your Gmail inbox with **Google Gemini**, isolates real mandatory deadlines, and places an automated **Twilio voice call** 3 hours before cutoff (or immediately if urgent).*

[![Live App](https://img.shields.io/badge/Live%20App-stacksprint--uv4q.vercel.app-4f53ec?style=for-the-badge&logo=vercel&logoColor=white)](https://stacksprint-uv4q.vercel.app)
[![API Health](https://img.shields.io/badge/API%20Health-Online-10b981?style=for-the-badge&logo=express&logoColor=white)](https://stacksprint-uv4q.vercel.app/api/health)
[![React 18](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61dafb?style=for-the-badge&logo=react&logoColor=0f172a)](https://react.dev)
[![Gemini AI](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-6366f1?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![PostgreSQL](https://img.shields.io/badge/Database-Neon%20PostgreSQL-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech)

**[Live Application](https://stacksprint-uv4q.vercel.app)** · **[API Health Check](https://stacksprint-uv4q.vercel.app/api/health)** · **[Repository](https://github.com/RishuV19/Mailiq)**

</div>

---

## Screenshots

### 1. Product Landing & Interactive Triage Simulator
Showcases MailIQ's 3-stage pipeline with a live interactive inbox-to-call simulator before sign-in.

![MailIQ Landing Page](docs/images/ss-landing.png)

### 2. Three-Panel Glassmorphic Inbox & AI Triage Breakdown
Inspects email threads grouped by sender pockets, highlights detected deadlines, displays Gemini's structured reasoning & required action, and tracks Twilio voice-call alerts.

![MailIQ Dashboard & AI Triage](docs/images/ss-dashboard.png)

### 3. Opportunity Radar
Continuously surfaces time-sensitive **Hackathons & Sprints**, **Internships**, **Scholarships & Grants**, and **Open Source Programs** directly from your inbox with urgency prioritization.

![MailIQ Opportunity Radar](docs/images/ss-radar.png)

### 4. Two-Mode Phone Authentication
First-time users verify via **Firebase Phone OTP + invisible reCAPTCHA** and set a password; returning users sign in directly with phone + password backed by `HttpOnly` JWT session cookies.

![MailIQ Authentication Flow](docs/images/ss-login.png)

---

## Key Features

- **Gemini AI Deadline Triage (`gemini-2.5-flash`)** — Evaluates emails containing time-sensitive signals and outputs strict structured JSON (`is_real_deadline`, `action_required`, `deadline_datetime`, `reasoning`, `trigger_call`), rejecting newsletters and promotional noise.
- **Smart Voice-Call Escalation (Twilio REST API)**
  - **> 3 hours before deadline**: Schedules a pending call in PostgreSQL (`scheduled_calls`) to fire 3 hours prior to the deadline.
  - **≤ 3 hours (or immediate cutoff)**: Places a live voice call right away using TwiML `<Say voice="alice">` with sanitized subject speech.
- **Sender Pockets & Smart Keyword Folders** — Groups conversations by sender and lets users define custom keyword rules (`keyword_filters`) that automatically route matching emails into sidebar folders.
- **Opportunity Radar** — Dedicated discovery panel matching inbox opportunities against selectable categories (`hackathons`, `internships`, `scholarships`, `open_source`).
- **Defense-in-Depth Security**
  - Drops bulk/marketing emails before AI inference via `List-Unsubscribe` and `Precedence: bulk | list | junk` header checks.
  - PostgreSQL **Circuit Breaker** (`call_logs`) caps Twilio alerts at **2 calls per sender per 24 hours** and deduplicates per `gmail_message_id`.
  - Parameterized SQL (`pg`), `helmet` security headers, origin-restricted CORS, global & auth rate limiting (`express-rate-limit`), and Zod startup env validation.

---

## Architecture & Triage Flow

```mermaid
flowchart LR
    A[Gmail Inbox via OAuth2] --> B[Security Pre-Filter\nList-Unsubscribe / Bulk Check]
    B -->|Marketing / No Deadline| C[Dropped]
    B -->|Candidate Email| D[Gemini 2.5 Flash\nStructured JSON Triage]
    D --> E[(PostgreSQL\ntriage_results)]
    D -->|trigger_call = true| F{Circuit Breaker\n< 2 calls / 24h?}
    F -->|Blocked| G[Logged & Skipped]
    F -->|Allowed & > 3h left| H[(scheduled_calls\nfire_at = deadline - 3h)]
    F -->|Allowed & <= 3h left| I[Twilio Voice Call\nREST API]
    H -->|Cron / Scheduler| I
```

### Repository Structure

```text
Mailiq/
├── api/
│   └── index.mjs               # Vercel Serverless Express entry point (/api/*)
├── backend/
│   ├── scripts/make_call.py    # Legacy Python Twilio script (replaced by native fetch in prod)
│   └── src/
│       ├── app.js              # Express app, routes, /api/health & /api/cron/process-calls
│       ├── server.js           # Standalone Node HTTP server + node-cron scheduler
│       ├── config/             # Zod env validation, Neon/local PG pool, Firebase Admin
│       ├── db/                 # schema.sql, migrations, and unified init_all.sql
│       ├── middlewares/        # JWT HttpOnly cookie auth, Helmet, CORS, rate limiters
│       ├── routes/             # /api/auth, /api/gmail, /api/triage
│       └── services/           # Gemini AI, Gmail OAuth2, Twilio Voice, Circuit Breaker, Scheduler
├── frontend/
│   └── src/
│       ├── components/         # Navbar, Pocket, EmailCard, EmailDetailPanel, KeywordFilter, RadarPanel
│       ├── context/            # Two-mode Firebase OTP + password AuthContext
│       └── pages/              # LoginPage & DashboardPage
├── docs/images/                # Hero banner & UI screenshots
├── docker-compose.yml          # Local PostgreSQL 16 container
├── render.yaml                 # Alternative Render Blueprint configuration
└── vercel.json                 # Unified full-stack Vercel build, SPA/API rewrites & cron
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide Icons, Axios |
| **Backend** | Node.js 24, Express 4, Zod, `express-validator`, `express-rate-limit`, `helmet`, `node-cron` |
| **Database** | PostgreSQL 16 (Neon Serverless in production, Docker/local PG in development) |
| **AI Engine** | Google Gemini (`@google/generative-ai`, `gemini-2.5-flash`) |
| **Auth** | Firebase Phone Auth + Admin SDK, `bcryptjs`, JWT in `HttpOnly` cookies |
| **Email & Voice** | Gmail API (`googleapis` OAuth2), Twilio Voice REST API |
| **Deployment** | Vercel Full-Stack (Static Frontend + Serverless `/api/*` + Neon PostgreSQL) |

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | API & PostgreSQL connectivity health check |
| `GET` | `/api/cron/process-calls` | Process due `scheduled_calls` rows (Vercel Cron / scheduler) |
| `POST` | `/api/auth/check-user` | Check if phone number is registered |
| `POST` | `/api/auth/register` | Verify Firebase OTP `idToken` + set password + issue cookie |
| `POST` | `/api/auth/login` | Phone + password login + issue cookie |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/auth/me` | Return authenticated user profile |
| `GET` | `/api/gmail/auth` | Start Google OAuth2 consent flow |
| `GET` | `/api/gmail/callback` | Exchange OAuth2 code for tokens and store in PostgreSQL |
| `GET` | `/api/gmail/status` | Check Gmail connection status |
| `DELETE` | `/api/gmail/disconnect` | Remove stored Gmail tokens |
| `GET` | `/api/gmail/emails` | Fetch inbox messages (up to 100) |
| `GET/POST/DELETE` | `/api/gmail/filters` | Manage custom smart keyword folders |
| `POST` | `/api/triage/process` | Run pre-filter + Gemini AI triage + call scheduling |
| `GET` | `/api/triage/results` | Fetch persisted triage states per message |
| `GET` | `/api/triage/scheduled` | List scheduled calls |
| `GET` | `/api/triage/history` | List placed Twilio call logs |

---

## Local Development

### 1. Start PostgreSQL
```bash
docker-compose up -d
```
Or initialize an existing PostgreSQL database with all tables:
```bash
psql "$DATABASE_URL" -f backend/src/db/init_all.sql
```

### 2. Configure & Run Backend
```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, JWT_SECRET, FIREBASE_SERVICE_ACCOUNT, GOOGLE_CLIENT_*, GEMINI_API_KEY, TWILIO_*
npm install
npm run dev
```

### 3. Configure & Run Frontend
```bash
cd frontend
cp .env.example .env
# Fill in VITE_FIREBASE_* keys and VITE_API_BASE_URL=/api
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Production Deployment

This repository deploys full-stack on **Vercel** (`vercel.json` + `api/index.mjs` + **Neon PostgreSQL**) and also includes a `render.yaml` blueprint for Render.

### External Console Checklist for Live Auth & Gmail
- **Firebase Console → Authentication → Settings → Authorized domains**: ensure `stacksprint-uv4q.vercel.app` is added.
- **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client**: ensure `https://stacksprint-uv4q.vercel.app/api/gmail/callback` is listed under **Authorized redirect URIs**.
