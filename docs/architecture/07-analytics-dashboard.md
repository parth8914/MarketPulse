# Module 7 — Analytics Dashboard (Phase 8 implementation)

The dashboard is implemented at `frontend/src/pages/DashboardPage.jsx` and served by `GET /api/analytics/dashboard`. See [analytics-dashboard.md](../../analytics-dashboard.md) for KPI definitions, formulas, query parameters, role visibility, timezone semantics, response shape, aggregation performance controls, indexes, and tests.

Backend paths:
- `backend/src/routes/analytics.routes.js`
- `backend/src/controllers/analytics.controller.js`
- `backend/src/services/analytics.service.js`
- `backend/src/validators/analytics.schemas.js`

All figures are derived from MongoDB records. Admins receive global analytics; Sales Managers receive their team scope; Sales Representatives receive their assigned scope; Marketing Managers receive company, buying-intent, and campaign metrics without sales pipeline data. Date windows use IANA timezone local-midnight boundaries and a maximum 731-day range.
