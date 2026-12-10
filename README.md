# MarketPulse

MarketPulse is an educational B2B sales and marketing intelligence platform. The integrated application includes authentication/authorization, company and contact/lead management, website activity tracking, buying-intent scoring, marketing campaigns, analytics, and task management with persistent real-time notifications. Phase 10 adds integration/security hardening, CI checks, and a sample container deployment.

## Technology

- Frontend: React 18, Vite
- Backend: Node.js 22+ (CI uses Node.js 24), Express 4
- Database: MongoDB, Mongoose
- Realtime: Socket.IO with cookie-session authentication and per-user notification rooms
- Configuration validation: Zod
- API middleware: Helmet, CORS, Morgan
- Tests: Node test runner and Supertest

## Repository structure

```text
AI/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment and database setup
│   │   ├── middleware/      # 404 and centralized error handling
│   │   ├── routes/          # API route modules
│   │   ├── app.js           # Express application factory
│   │   └── server.js        # Database startup and HTTP lifecycle
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── authentication.md
│   ├── companies.md
│   └── contacts-leads.md
├── implementation-plan.md
└── README.md
```

## Prerequisites

- Node.js 22 or newer (Node.js 24 LTS is used in CI and production images) (npm is included).
- MongoDB running locally, or a MongoDB connection URI from a hosted deployment.
- Git.

## Quick start (root scripts)

From the repository root, install all dependencies and run both applications:

```bash
npm install
npm run install:all
npm run dev
```

This starts the API on `http://localhost:5000` and the frontend on `http://localhost:5173`. Configure `backend/.env` and `frontend/.env` as described below before starting. The root `npm install` installs the development process runner; `npm run install:all` installs each application.

To run backend tests or build the frontend from the root:

```bash
npm test
npm run build
```

## 1. Clone the repository

```bash
git clone https://github.com/parth8914/AI.git
cd AI
```

## 2. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and set values for your environment:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/marketpulse
CLIENT_ORIGIN=http://localhost:5173
```

For a hosted MongoDB database, replace `MONGODB_URI` with the connection string supplied by your database provider. Do not commit `.env` or share database credentials.

Start the API in development mode:

```bash
npm run dev
```

The API waits for MongoDB to connect before it starts listening. It is available at `http://localhost:5000`.

## 3. Configure the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The starter page checks the API health endpoint and displays its connection state.

Only public configuration belongs in variables prefixed with `VITE_`; Vite embeds these values into the browser bundle. Never put database credentials, private API keys, or signing secrets in frontend environment files.

## 4. Verify the API

With MongoDB and the backend running:

```bash
curl http://localhost:5000/api/health
```

Expected response:

```json
{
  "success": true,
  "message": "MarketPulse API is running"
}
```

If MongoDB becomes unavailable, the endpoint returns HTTP 503 with `success: false`. Unknown API paths return HTTP 404 in the shared error response format.

## 5. Useful commands

Backend (run inside `backend/`):

| Command | Purpose |
|---|---|
| `npm run dev` | Start API with Nodemon |
| `npm start` | Start API in production mode |
| `npm test` | Run backend HTTP tests |
| `npm run check` | Check JavaScript syntax for core entry files |

Frontend (run inside `frontend/`):

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production frontend bundle |
| `npm run preview` | Preview production bundle locally |

## Configuration reference

### Backend

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to development |
| `PORT` | No | API port; defaults to 5000 |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `CLIENT_ORIGIN` | Yes | Comma-separated exact frontend origins allowed by CORS |

The backend validates configuration at startup and exits with a readable error if required values are missing or invalid. CORS does not use a wildcard origin. Requests without an Origin header (for example, curl) are allowed; browser origins must match the configured allowlist.

### Frontend

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | No | Backend base URL; defaults to `http://localhost:5000` |

## Phase 1 scope

Included:
- Frontend and backend initialization.
- MongoDB connection and startup failure handling.
- Environment validation.
- Secure baseline middleware and explicit CORS origins.
- Centralized 404/error handling.
- API health endpoint.
- Development, production, and test scripts.
- Frontend-to-backend health connectivity check.

Not included:
- Authentication, users, JWT, or password handling.
- Company, contact, lead, campaign, analytics, activity, task, or notification modules.
- Socket.IO, file uploads, or business services.

These are intentionally deferred to later implementation phases.

## Testing and acceptance checklist

- [ ] Install backend dependencies from a clean clone.
- [ ] Install frontend dependencies from a clean clone.
- [ ] Start MongoDB and verify the backend connects before listening.
- [ ] Verify missing/invalid `MONGODB_URI` prevents API startup.
- [ ] Verify `CLIENT_ORIGIN` accepts exact configured origins and rejects unlisted browser origins.
- [ ] Verify `GET /api/health` returns the expected JSON when MongoDB is connected.
- [ ] Verify health endpoint returns HTTP 503 when MongoDB is disconnected.
- [ ] Verify unknown routes return HTTP 404 with a consistent JSON error.
- [ ] Run `npm test` inside `backend/`.
- [ ] Run `npm run check` inside `backend/`.
- [ ] Run `npm run build` inside `frontend/`.
- [ ] Open the frontend and confirm it reports backend connectivity.
- [ ] Confirm real `.env` files are ignored by Git and only sanitized examples are committed.

## Related documentation

- [System architecture](./architecture.md)
- [Implementation plan](./implementation-plan.md)


## Phase 2 — Authentication and authorization

Phase 2 adds account registration/login, signed JWT sessions in HttpOnly cookies, CSRF protection, logout/session revocation, profile/password management, and Admin-only role management.

### Additional backend environment variables

Update `backend/.env` using the values in `backend/.env.example`:

```env
JWT_SECRET=your-generated-random-secret-at-least-32-characters
JWT_TTL_SECONDS=3600
JWT_ISSUER=marketpulse-api
JWT_AUDIENCE=marketpulse-web
BCRYPT_ROUNDS=12
```

Generate a secret with `openssl rand -base64 48`. Keep it private and do not commit it. The backend exits at startup if JWT_SECRET is missing or too short.

### Authentication setup

1. Install updated dependencies: run `npm run install:all` from the repository root.
2. Ensure MongoDB is running and both environment files are configured.
3. Start both apps with `npm run dev`.
4. Register an account at `http://localhost:5173/register`. Public registration always creates a Sales Representative; role fields are rejected.
5. To bootstrap the first administrator, register the intended account, then from `backend/` run `npm run promote-admin -- admin@example.com`. This is a trusted database operator command, not a public endpoint.
6. Sign in at `http://localhost:5173/login`.

### Authentication endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public, allowlisted Origin |
| POST | `/api/auth/login` | Public, rate limited |
| GET | `/api/auth/me` | Authenticated |
| POST | `/api/auth/logout` | Authenticated + CSRF |
| PATCH | `/api/auth/profile` | Authenticated + CSRF |
| PATCH | `/api/auth/password` | Authenticated + CSRF |
| GET | `/api/users` | Admin |
| PATCH | `/api/users/:id/role` | Admin + CSRF |

JWTs are stored only in HttpOnly cookies and are never returned in JSON or localStorage. Browser requests use credentials. Authenticated mutations send the CSRF token returned by login or `/api/auth/me`. The cookie is SameSite=Lax and becomes Secure in production. Production deployments must use HTTPS and exact trusted frontend origins.

See [Authentication documentation](./docs/authentication.md) for token lifecycle, roles, first-admin setup, and security details.

### Phase 2 tests

From the repository root run:

```bash
npm test
npm run build
```

The backend JWT tests cover valid, missing, tampered, expired, wrong-issuer, wrong-audience, and wrong-algorithm tokens. For full persistence/API verification, run against a dedicated test MongoDB database and test registration, login, session revocation, and role permissions.

Phase 2 establishes identity and role primitives. Company/lead record scope for Sales Managers and Sales Representatives, and campaign-specific permissions for Marketing Managers, must be applied in those future business-module routes.

## Phase 3 — Company and account management

Phase 3 adds the Company model, strict Zod validation, a service/controller/route API layer, server-side search/filter/sort/pagination, role and record scope, soft archival, and React company list/details/form screens.

### Company API

All company endpoints require an authenticated session. Mutating requests require the CSRF token from login or GET /api/auth/me.

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/companies | Admin, Sales Manager, Sales Representative, Marketing Manager (scoped/read-only policy) |
| POST | /api/companies | Admin, Sales Manager, Sales Representative |
| GET | /api/companies/:id | Scoped record access |
| PUT | /api/companies/:id | Admin, Sales Manager, assigned Sales Representative |
| DELETE | /api/companies/:id | Admin, Sales Manager; soft archive |

List parameters: search, industry, location, size, status, minIntent, maxIntent, page, limit, sortBy, sortOrder. Pagination is server-side (default 20, maximum 100). Sort fields are allowlisted.

### Role scope

- Admin: global company access; must assign created companies to an active sales user.
- Sales Manager: companies assigned to themselves or active direct reports; assignment limited to direct reports.
- Sales Representative: companies assigned to themselves; no reassignment or archival.
- Marketing Manager: read-only access to non-archived companies for campaign audience research.

The trusted User.manager ObjectId relationship drives team scope. Public registration and profile endpoints cannot modify it. Populate this reference through trusted administration until a team-management UI is delivered.

### Data integrity

Company CRUD rejects client-supplied intentScore, intentLevel, ownership, and archive metadata. Intent score starts at zero and is reserved for the future backend scoring service. DELETE marks the record archived and preserves the document and its references; it does not cascade into future CRM relationships.

See docs/companies.md for request/query schemas and response behavior.

### Phase 3 verification

Backend tests: npm test --prefix backend. Frontend component tests: npm test --prefix frontend. Frontend production build: npm run build --prefix frontend. MongoDB-backed persistence and authorization verification still requires execution against a dedicated test database.

## Phase 4 — Contact & Lead Management

Phase 4 adds Contact and Lead Mongoose models, strict request validation, relationship and assignment checks, role/team-scoped CRUD APIs, validated lead-stage transitions, embedded lead audit history, and React contact and pipeline screens.

- Contacts: list/search/create/read/update/soft archive; company relationship is validated on creation and immutable through ordinary updates.
- Leads: list/search/filter/create/read/update/soft archive; company/contact relationships are validated and immutable through ordinary updates.
- Lead workflow: New → Contacted → Qualified → Proposal → Negotiation → Converted; any open stage may be marked Lost. Converted and Lost are terminal.
- Lead assignment: Admins can assign to active sales users; Sales Managers can assign to themselves or direct reports; Sales Representatives cannot reassign.
- History records creation, details updates, assignment changes, stage transitions and archival with actor and timestamp.
- Sales Managers see themselves and active direct reports; Sales Representatives see their own assigned records; Admins have global access. Marketing Managers do not access this sales module.

See [docs/contacts-leads.md](./docs/contacts-leads.md) for request examples, endpoints, transitions, permissions and test commands.

Verification commands: `npm test --prefix backend`, `npm test --prefix frontend`, `npm run build --prefix frontend`. The MongoDB integration test runs only when `MONGODB_TEST_URI` points to a disposable test database.


## Phase 5 — Website activity tracking

Phase 5 adds privacy-conscious website event ingestion, company-bound visitor sessions, replay-safe event persistence, rate limiting, intent score recalculation, and a company activity timeline.

See [docs/website-activity-tracking.md](./docs/website-activity-tracking.md) for the complete event lifecycle, SDK usage, API contract, access policy, rate limits, and security limitations.


## Phase 6 — Buying intent scoring

The backend computes company intent from persisted, validated website activities. The versioned scoring policy defines event weights, a 30-minute repeated-website-visit rule, Low/Medium/High thresholds, and a 100-point cap. Scores are recalculated from the Activity ledger and written using an atomic compare-and-set version so event retries cannot double-count. Company list/detail responses expose the score and explainable breakdown.

See [docs/intent-scoring.md](./docs/intent-scoring.md) for formulas, API behavior, event processing, concurrency, and test coverage.


## Phase 7 — Marketing Campaign Management

Phase 7 adds authorized campaign CRUD, server-side audience filtering by industry/location/size/minimum intent, frozen CampaignAccount audience snapshots, unique campaign-company membership, explicit Converted Lead attribution, campaign performance metrics, and React campaign/audience-builder screens. Only Admin and Marketing Manager roles can manage campaigns. See [docs/marketing-campaigns.md](./docs/marketing-campaigns.md) for lifecycle, snapshot semantics, attribution rules, endpoints, and examples.


## Phase 8 — Analytics Dashboard

Phase 8 adds a database-driven analytics dashboard with MongoDB aggregation pipelines for lead status, monthly lead generation, companies by industry, high-intent companies, campaign performance, and sales representative performance. KPI formulas, role/team visibility, timezone-aware date filtering, query limits, and index strategy are documented in [docs/analytics-dashboard.md](./docs/analytics-dashboard.md).


## Phase 10 — Integration and production readiness

The current release review, four-role authorization matrix, security findings, known limitations, and release gates are maintained in [docs/production-readiness.md](./docs/production-readiness.md).

### Production container example

The repository includes backend/Dockerfile, frontend/Dockerfile, deploy/nginx.conf, docker-compose.production.yml, and .dockerignore. The example exposes only the web reverse proxy; the API and MongoDB remain on the private Docker network. Terminate TLS at a trusted ingress/load balancer and set CLIENT_ORIGIN to the exact public HTTPS origin.

Copy .env.production.example to a private .env.production file and replace every placeholder. Create the file with MONGO_INITDB_ROOT_USERNAME, MONGO_INITDB_ROOT_PASSWORD, MONGODB_URI, CLIENT_ORIGIN, and a randomly generated JWT_SECRET (at least 32 characters). The MongoDB URI must URL-encode credentials and use authSource=admin. Do not commit .env.production.

Validate and start the stack:

    docker compose --env-file .env.production -f docker-compose.production.yml config
    docker compose --env-file .env.production -f docker-compose.production.yml build
    docker compose --env-file .env.production -f docker-compose.production.yml up -d

### Production caveats

- CI now audits backend/frontend dependencies and runs MongoDB-backed role and API security tests.
- The repository currently has no committed package lockfiles; add them and use npm ci before a reproducible production release.
- Use one API replica until a shared rate-limit store, Socket.IO adapter, and distributed due-reminder scheduler are configured.
- Run the complete browser workflow, HTTPS deployment smoke tests, load/soak tests, and backup/restore verification before onboarding production users.
- Phase 10 CI passed on the reviewed PR head (60 backend tests, 5 frontend tests, high-severity dependency audit gates, frontend build, and both container builds). Backend audit retains two moderate development-tool findings; no high/critical findings remain. This is not a claim of a completed penetration test or production deployment. See the release gate checklist in the production readiness report.
