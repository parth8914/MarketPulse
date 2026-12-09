# MarketPulse

MarketPulse is an educational B2B sales and marketing intelligence platform. This repository currently contains the Phase 1 project foundation: a React/Vite frontend, an Express API, MongoDB connectivity through Mongoose, validated environment configuration, and a health endpoint.

## Technology

- Frontend: React 18, Vite
- Backend: Node.js 20+, Express 4
- Database: MongoDB, Mongoose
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
├── architecture.md
├── implementation-plan.md
└── README.md
```

## Prerequisites

- Node.js 20 or newer (npm is included).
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
