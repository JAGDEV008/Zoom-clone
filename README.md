# MeetNow: Video Meeting Management Platform

A full-stack, Zoom-inspired web application for creating instant meetings, joining
with a Meeting ID or invitation link, scheduling meetings, and managing upcoming and
recent meetings. Built as an SDE Full-Stack take-home assignment.

> **Important:** this version does **not** include live audio/video. The meeting room
> manages the meeting, participants and invitations. See
> [Assumptions and limitations](#assumptions-and-limitations).

## Features

**Mandatory**
- Dashboard with New Meeting, Join and Schedule actions, plus Upcoming and Recent lists
- Instant meetings: unique 10-digit Meeting ID, shareable invitation link, saved in SQLite
- Join by Meeting ID or invitation link, with a display name and clear errors
- Schedule meetings: title, description, date, time, duration, validated on client and server
- Meeting details page and a meeting room (ID, status, your name, participants, copy link, leave)

**Bonus**
- Responsive layout (desktop, tablet, mobile)
- Settings: edit name and email, upload a profile photo, default meeting duration
- Host controls: mute all participants (status flag) and remove participants
- Host can end the meeting for everyone

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), TypeScript, HTML5, CSS3 (CSS Modules) |
| Backend | Python, FastAPI |
| Database | SQLite via SQLAlchemy |

Additional libraries and why:

| Library | Reason |
|---|---|
| SQLAlchemy | ORM, constraints, safe parameterised queries |
| pydantic-settings | Reads configuration from environment variables |
| python-multipart | Required by FastAPI for file (photo) uploads |
| uvicorn | ASGI server that runs FastAPI |
| pytest, httpx | API tests |
| lucide-react | Icons (avoids copying proprietary Zoom assets) |

## Project structure

```
zoom-clone/
├── backend/
│   ├── app/
│   │   ├── main.py            # app, CORS, routers, static uploads
│   │   ├── core/              # config, error classes, utilities
│   │   ├── db/                # engine/session, seed data
│   │   ├── models/            # SQLAlchemy models
│   │   ├── schemas/           # Pydantic request/response models
│   │   ├── services/          # business logic
│   │   └── api/routes/        # REST endpoints
│   ├── tests/                 # pytest suite
│   └── requirements.txt
└── frontend/
    └── src/
        ├── app/               # pages (routing)
        ├── components/        # layout, dashboard, meeting, settings, ui
        ├── lib/               # API client, validators, formatting, session
        └── types/             # TypeScript interfaces
```

## Database schema

Three tables. A separate "sessions" table was deliberately skipped: `started_at`,
`ended_at` and `status` on `meetings` cover it.

**users**: the default signed-in user (authentication is not required).
`id` PK, `full_name`, `email` UNIQUE, `avatar_path` (nullable), `created_at`.

**meetings**
`id` PK, `meeting_code` UNIQUE (10 digits), `host_id` FK to users, `title`, `description`,
`meeting_type` (instant | scheduled), `status` (scheduled | live | ended | cancelled),
`scheduled_start`, `duration_minutes` (5 to 1440), `started_at`, `ended_at`, `created_at`.
Constraints: CHECK on type, status and duration. Index on `(host_id, status, scheduled_start)`.

**meeting_participants**
`id` PK, `meeting_id` FK to meetings (ON DELETE CASCADE), `user_id` FK to users (NULL for
guests), `display_name`, `role` (host | participant), `status` (joined | left | removed),
`is_muted`, `joined_at`, `left_at`. Index on `(meeting_id, status)`.

**Relationships:** one user hosts many meetings; one meeting has many participants.
One participant row is one person's attendance, so rejoining creates a new row.
This also powers "Recent meetings".

**Design decisions**
- The invitation link is `/join/{meeting_code}`; the code is already unique, so no token table.
- All timestamps are stored in UTC and converted to local time in the browser.
- `PRAGMA foreign_keys=ON` is enabled on every connection (SQLite ignores FKs by default).
- Meeting codes come from Python's `secrets` module; the UNIQUE constraint plus a retry on
  `IntegrityError` guarantees uniqueness.
- Participant names are snapshots; renaming a user does not rewrite meeting history.

## Local setup

Prerequisites: Node.js 20+, Python 3.10+.

### Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs. The database file and sample data are created
automatically on first start.

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | backend | SQLAlchemy URL, e.g. `sqlite:///./zoomclone.db` |
| `FRONTEND_ORIGINS` | backend | Comma-separated allowed CORS origins |
| `UPLOAD_DIR` | backend | Folder for uploaded profile photos |
| `NEXT_PUBLIC_API_URL` | frontend | Base URL of the API, e.g. `http://localhost:8000/api/v1` |

## Tests

```powershell
cd backend
python -m pytest -v
```

39 tests cover health, dashboard lists, instant meetings, join (valid, invalid, ended,
dashes in ID), scheduling validation, host start, host controls, profile, photo upload
validation, and permission checks (guests get 403).

## API overview (prefix `/api/v1`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET, PATCH | `/users/me` | Read / update profile |
| POST, DELETE | `/users/me/avatar` | Upload / remove profile photo |
| POST | `/meetings/instant` | Create an instant meeting |
| POST | `/meetings/schedule` | Schedule a meeting |
| GET | `/meetings/upcoming`, `/meetings/recent` | Dashboard lists |
| GET | `/meetings/{code}` | Meeting details |
| GET | `/meetings/{code}/validate` | Does it exist, is it joinable |
| POST | `/meetings/{code}/start` | Host starts or re-enters |
| POST | `/meetings/{code}/join` | Join with a display name |
| POST | `/meetings/{code}/leave` | Leave |
| POST | `/meetings/{code}/end` | Host ends for everyone |
| GET | `/meetings/{code}/participants` | Participants currently inside |
| POST | `/meetings/{code}/mute-all` | Host: mute all |
| DELETE | `/meetings/{code}/participants/{id}?by=` | Host: remove a participant |

Errors share one shape: `{ "detail": "...", "code": "MEETING_NOT_FOUND" }`.
Status codes: 201 created, 403 forbidden, 404 not found, 409 conflict, 413 too large,
422 validation.

## Sample data

On first start the database is seeded with a default user ("Demo User"), 4 upcoming
meetings and 4 ended meetings with participants. Seeding runs only when the database is
empty, so restarts never duplicate data.

## Assumptions and limitations

- A default user is always signed in; there is no authentication (not required).
- **No real audio/video.** That needs WebRTC, a signaling server (WebSockets), STUN/TURN,
  and an SFU for larger groups. It is a documented future improvement.
- "Mute" is a stored status flag, not real audio control.
- The room refreshes participants by polling every 5 seconds (no WebSockets).
- Without login, the browser tab's participant id (sessionStorage) identifies a person.
  Host actions are checked on the server against the participant's role.
- A removed participant can rejoin through the invitation link (no ban list).
- Email is not verified.
- No migration tool: schema changes on an existing database need a reset or Alembic.

## Deployment (Vercel)

This monorepo deploys to Vercel as two projects from the same GitHub repository (plus a managed PostgreSQL database such as Neon, Supabase, or Vercel Postgres because Vercel's filesystem is ephemeral):

1. **Create a PostgreSQL database** (e.g., Neon or Supabase free tier) and copy its connection string (`postgresql://...`).
2. **Deploy Backend (`Root Directory`: `backend`)**
   - Uses `backend/vercel.json`, `backend/api/index.py`, and `backend/requirements.txt`.
   - Set environment variables:
     - `DATABASE_URL` = your PostgreSQL connection string
     - `FRONTEND_ORIGINS` = `http://localhost:3000` (update with your deployed frontend URL after step 3)
3. **Deploy Frontend (`Root Directory`: `frontend`)**
   - Framework Preset: `Next.js`
   - Set environment variable:
     - `NEXT_PUBLIC_API_URL` = `https://<your-backend-project>.vercel.app/api/v1`
4. **Update Backend CORS**: set `FRONTEND_ORIGINS` on the backend Vercel project to your deployed frontend URL (e.g., `https://<your-frontend-project>.vercel.app`) and redeploy the backend.
