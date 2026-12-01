# Student Risk Identification and Intervention Platform

**Problem Statement 1 · Team 104 – Random 7**

**Team repository:** [SE-SEP2026-Team-104](https://github.com/23f3001593/SE-SEP2026-Team-104)

## Project Overview

A full-stack Student Risk Identification and Intervention Platform built with **React + Vite + Tailwind CSS** on the frontend and **Flask + SQLAlchemy + Supabase (PostgreSQL)** on the backend. It provides role-based dashboards for Students, Teaching Assistants (TAs), and Administrators.

## Features

- **Authentication & Role-Based Access:** Session-based login, student registration, and password updates via Flask API (`/api/login`, `/api/register`, `/api/me`, `/api/logout`, `/api/change-password`).
- **Student Dashboard:** Profile, academic summary, calculated risk status, course and project progress, policy quiz, and help resources.
- **TA Dashboard:** Assigned course overview, assigned students list, risk filtering, individual student details, and email copying.
- **Admin Dashboard:** Programme-wide student directory, risk breakdown, TA and admin management, and audit log.

## Technology Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router DOM, Lucide React
- **Backend:** Python, Flask, Flask-SQLAlchemy, Werkzeug (`pbkdf2:sha256` password hashing)
- **Database:** Supabase (PostgreSQL)

## Requirements

- Node.js LTS and npm
- Python 3.9+ and `pip`
- A Supabase PostgreSQL database connection string (`DATABASE_URL`)

## Run the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/23f3001593/SE-SEP2026-Team-104.git
cd SE-SEP2026-Team-104
```

### 2. Configure the backend environment

Create `backend/.env` (this file is gitignored and should never be committed):

```env
DATABASE_URL=postgresql://postgres:<PASSWORD>@db.<PROJECT-REF>.supabase.co:5432/postgres
FLASK_SECRET_KEY=<YOUR-RANDOM-SECRET-KEY>
```

### 3. Install backend dependencies & start Flask

```bash
cd backend
pip install flask flask-sqlalchemy psycopg2-binary python-dotenv werkzeug
python3 -c "from app import app; app.run(host='127.0.0.1', port=5001, debug=False)"
```

*(Port `5001` is used by default to avoid macOS AirPlay Receiver conflict on port `5000`. Vite proxies `/api` requests to `http://localhost:5001`.)*

### 4. Install frontend dependencies & start Vite

In a new terminal from the project root:

```bash
npm install
npm run dev
```

Open the local URL printed in the terminal (usually `http://localhost:5173`).

## Demo Login Accounts

Choose the matching role on the login page:

| Role | ID | Password |
|---|---|---|
| Student | `22F9000001` | `Student@123` |
| Teaching Assistant | `23F9000052` | `TA@123` |
| Administrator | `ADM-001` | `Admin@123` |

IDs are case-insensitive; passwords are case-sensitive.

## Source Code Overview

- `src/App.jsx` — Application routes, session restoration (`/api/me`), and authentication handlers.
- `src/api.js` — Fetch wrapper (`apiRequest`) for `/api/*` requests.
- `src/pages/` — Login/registration and role-based dashboards:
  - `LoginRegister.jsx`
  - `StudentDashboard.jsx`
  - `TADashboard.jsx`
  - `AdminDashboard.jsx`
- `backend/app.py` — Flask app entry point and blueprint registration.
- `backend/models.py` — SQLAlchemy models (`Admin`, `Student`, `TA`, `Course`, `Project`, `StudentProgress`, `TermProgressCourse`, `TermProgressProject`).
- `backend/auth.py`, `backend/student.py`, `backend/ta.py`, `backend/admin.py`, `backend/risk.py` — API routes and risk calculation logic.

## Notes

- `backend/.env` is excluded via `.gitignore` — share database credentials privately with teammates.
- Newly registered students without a `level_start_term` will show `"Not assessed"` for risk until their academic term is set.

## Team

**Team 104 – Random 7**
