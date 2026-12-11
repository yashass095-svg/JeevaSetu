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
- Five role dashboards backed by Firebase Authentication and Cloud Firestore.
- Firestore-backed donation, inspection, NGO pickup/distribution, and organic
  recovery workflows with role-based security rules.
- TypeScript and Python data models, Firebase configuration placeholders, and
  database design notes.

Firebase configuration is read from `frontend/.env.local`; never commit that
file. The six required `NEXT_PUBLIC_FIREBASE_*` keys are listed in
`frontend/.env.example`.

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
Use **Open pilot** to sign in or create a donor account. Staff accounts need
trusted role provisioning as described below.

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
│   ├── lib                 # Firebase Auth and Firestore services
│   ├── types               # Shared domain types
│   └── public
├── backend
│   ├── app
│   │   ├── models           # Pydantic data models
│   │   └── routes           # API resource placeholders
│   └── requirements.txt
├── docs                    # Database design and Week 1 progress
├── firebase.json           # Firestore rules deployment configuration
└── firestore.rules         # Role-based, deny-by-default rules
```

## Development notes

- New accounts are donor-only. Enable Email/Password under Firebase Console →
  Authentication → Sign-in method. Create staff users in Firebase
  Authentication, then create `users/{uid}` in Firestore with their verified
  role (`inspector`, `ngo`, `recovery`, or `admin`); do not allow clients to
  assign privileged roles.
- For the exact profile schema and the secure process for provisioning an
  existing Auth account with no role profile, follow
  [docs/database-design.md](docs/database-design.md#trusted-administrator-provisioning).
- Deploy the root `firestore.rules` before testing. The rules are deny-by-default
  and require authentication and a role profile for protected operations.
  With the Firebase CLI installed, deploy them using
  `firebase deploy --only firestore:rules --project <firebase-project-id>`.
- Donations are stored in `food_donations`, with the Firestore document ID
  exposed as `id` in the UI. Inspection, recovery, and NGO decline records use
  their own collections.
- The backend routes intentionally return empty collections / placeholder
  responses; the frontend writes directly to Firestore using the Firebase Web
  SDK.
- Read [docs/database-design.md](docs/database-design.md) for collection
  fields, roles, and rules. For local setup, copy
  `frontend/.env.example` to `frontend/.env.local`, fill in all six Firebase
  web-app values, and restart Next.js.

## Next steps

The FastAPI routes remain placeholders. Review deployment, privacy, retention,
and operational procedures before using real participant data.
