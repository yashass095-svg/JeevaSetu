# Week 1 progress

## Completed foundation

- Created the Next.js App Router frontend with TypeScript and Tailwind CSS.
- Added a FastAPI application, CORS configuration, health endpoint, and
  placeholder routes for users, donations, inspections, NGOs, and recovery
  requests.
- Added the landing page, authenticated login, shared navigation, and dashboards
  for donor, inspector, NGO, recovery partner, and admin roles.
- Connected Firebase Authentication and Cloud Firestore for donor signup,
  Firestore-backed dashboards, donation creation, inspection decisions, NGO
  acceptance/decline/pickup/distribution, and recovery referral updates.
- Added role-based, deny-by-default Firestore rules and Firebase CLI rules
  deployment configuration. New public signups receive only the donor role;
  staff roles require trusted provisioning.
- Added TypeScript interfaces, Pydantic models, Firebase environment
  configuration, database design, and run instructions.
- Documented that food safety decisions belong to an authorized human
  inspector; no AI safety decision is implemented.

## Local run commands

Frontend: `cd E:\JeevaSetu\frontend` then `npm run dev`.

Backend: `cd E:\JeevaSetu\backend`, create `.venv` with
`py -3 -m venv .venv`, install with
`.\.venv\Scripts\python.exe -m pip install -r requirements.txt`, then run
`.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`.

## Still deferred

- Deployment and live verification of Firestore rules against the configured
  Firebase project.
- Verified role assignment for staff accounts and production authorization.
- Real NGO/recovery-partner onboarding, notifications, and operational
  monitoring.
- Map-based pickup coordination, Leaflet/OpenStreetMap, and location validation.
- Automated test coverage, deployment, privacy review, and pilot readiness
  checks.

## Safety and pilot note

The FastAPI resource routes are placeholders; the frontend currently writes
directly through the Firebase Web SDK. Do not enter real personal or
food-safety data until access controls, retention, and operational procedures
have been reviewed.
