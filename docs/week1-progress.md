# Week 1 progress

## Completed foundation

- Created the Next.js App Router frontend with TypeScript and Tailwind CSS.
- Added a FastAPI application, CORS configuration, health endpoint, and
  placeholder routes for users, donations, inspections, NGOs, and recovery
  requests.
- Added the landing page, mock role login, shared navigation, and dashboards
  for donor, inspector, NGO, recovery partner, and admin roles.
- Added local demo data with browser persistence, donation creation, human
  inspection decisions, NGO acceptance/decline/pickup/distribution, and
  recovery referral status updates.
- Added TypeScript interfaces, Pydantic models, Firebase configuration
  placeholders, database design, and run instructions.
- Documented that food safety decisions belong to an authorized human
  inspector; no AI safety decision is implemented.

## Local run commands

Frontend: `cd E:\JeevaSetu\frontend` then `npm run dev`.

Backend: `cd E:\JeevaSetu\backend`, create `.venv` with
`py -3 -m venv .venv`, install with
`.\.venv\Scripts\python.exe -m pip install -r requirements.txt`, then run
`.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`.

## Deferred to Week 2+

- Firebase project creation, Authentication, Firestore persistence, and
  security rules.
- Verified role assignment and production authorization (the demo role picker
  is not authentication).
- Real NGO/recovery-partner onboarding, notifications, and operational
  monitoring.
- Map-based pickup coordination, Leaflet/OpenStreetMap, and location validation.
- Automated test coverage, deployment, privacy review, and pilot readiness
  checks.

## Safety and pilot note

This is a development demo with seeded sample data. Do not enter real personal
or food-safety data until authentication, access controls, retention, and
operational procedures have been reviewed.
