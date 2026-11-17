# JeevaSetu

**An Intelligent Surplus Food Redistribution and Organic Waste Recovery System**

JeevaSetu is a fifth-semester BE mini-project and a small-scale pilot for ATME
College of Engineering and its nearby area. It connects food donors, authorized
human inspectors, NGOs, and recovery partners. It is not designed as a
city-wide deployment.

> **Food safety is a human decision.** The application records an authorized
> inspector's suitability decision; it does not use AI to decide whether food
> is safe to eat.

## Week 1 foundation

- Next.js, React, TypeScript, and Tailwind CSS frontend.
- FastAPI backend with a health endpoint and placeholder resource routes.
- Five role dashboards and a development-only mock role login.
- A browser-local demo store for donation, inspection, NGO pickup/distribution,
  and organic recovery workflows.
- TypeScript and Python data models, Firebase configuration placeholders, and
  database design notes.

Mock data is stored in this browser's local storage. Firebase Authentication
and Firestore are **not connected** until project credentials and security
rules are configured.

## Requirements

- Node.js 20.9 or later and npm.
- Python 3.10 or later.
- Windows PowerShell.

## Run the project on Windows

Open two PowerShell terminals in `E:\JeevaSetu`.

### 1. Start the frontend

```powershell
cd E:\JeevaSetu\frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
Choose **Explore the pilot** to select a development role, or use the
landing-page demo links.

### 2. Start the backend

The backend uses a virtual environment stored inside this project folder.
Create it and install dependencies once:

```powershell
cd E:\JeevaSetu\backend
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start FastAPI:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Check `http://127.0.0.1:8000/health` for the health response and
`http://127.0.0.1:8000/docs` for the interactive API documentation.

If the Python launcher is unavailable, create the environment with
`python -m venv .venv` instead.

## Project layout

```text
E:\JeevaSetu
├── frontend
│   ├── app                 # Landing, login, and dashboard routes
│   ├── components          # Shared UI and role dashboards
│   ├── lib                 # Demo store and Firebase placeholders
│   ├── types               # Shared domain types
│   └── public
├── backend
│   ├── app
│   │   ├── models           # Pydantic data models
│   │   └── routes           # API resource placeholders
│   └── requirements.txt
└── docs                    # Database design and Week 1 progress
```

## Development notes

- Demo users use fixed IDs such as `demo-donor` and `demo-inspector`. The role
  selector is for development only and is **not authentication or access
  control**.
- Dashboard data is seeded locally and changes persist in the current browser.
  Use the browser's site-data controls to clear the demo and restore its seed.
- The backend routes intentionally return empty collections / placeholder
  responses; Week 1 does not connect them to Firestore.
- Firebase environment variable names are listed in `frontend/.env.example`.
  Never commit real credentials.
- Read [docs/database-design.md](docs/database-design.md) for collection
  fields and [docs/week1-progress.md](docs/week1-progress.md) for completed and
  deferred work.

## Next steps

Configure Firebase Authentication and Firestore rules, replace mock identity
with verified role claims, connect the API to Firestore, and add tests and
deployment configuration before using real participant data.
