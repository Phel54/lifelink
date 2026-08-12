# LifeLink — Blood Donor Registry & Emergency Matching System 🩸

**Author:** ISICHEI PHELIM CHIJIOKE (22424142) · 48-Hour Advanced Software Engineering Individual Project (developed with AI assistance, per the assignment brief)

> Hospitals scramble to find compatible donors in emergencies. LifeLink maintains a registry of
> voluntary donors (blood type, region, eligibility) and lets verified hospitals post blood
> requests; the system matches compatible, eligible donors in the same region, notifies them,
> collects pledges and tracks donations to completion — enforcing the 90-day rest period
> automatically.

## Monorepo layout

```
lifelink/
├── backend/    NestJS + Mongoose REST API  (deployed on Railway — backend/railway.json)
├── frontend/   Next.js 14 App Router UI    (deployed on Cloudflare Workers via OpenNext —
│               frontend/wrangler.jsonc, npm run deploy)
└── docs/       SRS, effort estimation (UCP), design spec + UML, UI mockup,
                testing report, technical debt plan, user manual, LaTeX sources
```

## Architecture (summary)

Three-tier client–server: Next.js (presentation) → NestJS stateless REST API with JWT + RBAC
(application; all business rules server-side) → MongoDB Atlas (data). The ABO/Rh compatibility
matrix and donor-eligibility rule are pure, unit-tested functions in `backend/src/matching/`.
Full design rationale and UML are in `docs/Design_Specification.md`.

## Running locally

Prerequisites: Node 20+, a MongoDB instance (local or Atlas).

```bash
# Backend
cd backend
cp .env.example .env        # set MONGO_URI, JWT_SECRET, CORS_ORIGIN
npm install
npm run build
npm run seed                # seeds admin + test accounts (see below)
npm start                   # API on :4000  (GET /health to verify)

# Frontend (separate terminal)
cd frontend
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev                 # UI on :3000
```

## Tests

```bash
cd backend
npm test          # unit tests: compatibility matrix (all 8 recipient rows), eligibility rule
npm run test:e2e  # integration/system tests: full value loop over HTTP + in-memory MongoDB
```

## Seeded test accounts

| Role | E-mail | Password | Notes |
|---|---|---|---|
| Admin | admin@lifelink.app | *(set via env / see submission doc)* | verification, user mgmt, stats |
| Hospital (verified) | hospital@lifelink.app | Hospital!Test26 | can post requests |
| Hospital (pending) | pending.hospital@lifelink.app | Hospital!Test26 | demonstrates verification flow |
| Donor | donor@lifelink.app | Donor!Test26 | O− donor, Greater Accra |

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | JWT signing secret |
| `JWT_EXPIRES` | backend | token lifetime (default 24h) |
| `CORS_ORIGIN` | backend | comma-separated allowed origins |
| `PORT` | backend | listen port (default 4000) |
| `SEED_ADMIN_EMAIL/PASSWORD` | backend | admin credentials for the seed script |
| `NEXT_PUBLIC_API_URL` | frontend | base URL of the API |

## Acknowledgements (external components)

NestJS, Next.js, React, Mongoose/MongoDB, Passport + passport-jwt, @nestjs/jwt, bcryptjs,
class-validator/class-transformer, Jest, Supertest, mongodb-memory-server, Google Fonts
(Baloo 2, Nunito Sans). Blood-compatibility rules follow standard ABO/Rh transfusion
compatibility; donor rest interval follows WHO donor-selection guidance (90 days).

## Medical disclaimer

Blood types are self-reported by donors and must always be confirmed by the hospital laboratory.
LifeLink is a donor-recruitment tool, not a clinical decision system.

## License

MIT — open source, as required by the assignment brief.
