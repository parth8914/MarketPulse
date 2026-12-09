# MarketPulse — System Architecture

**Implementation status:** Phases 1–6 have been implemented on feature branches. Later modules remain target architecture; implemented behavior and deviations are documented below and in docs/.

## 1. Project overview

MarketPulse is a B2B sales and marketing intelligence platform. It helps teams maintain target-company records, manage contacts and sales leads, track website engagement, calculate buying intent, run marketing campaigns, monitor analytics, and coordinate follow-up tasks and notifications.

### Technology stack

| Layer | Technology |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Routing and API | React Router, Axios or Fetch |
| UI and charts | Tailwind CSS or Bootstrap; Recharts or Chart.js |
| Backend | Node.js, Express.js, REST APIs |
| Data layer | MongoDB, Mongoose |
| Authentication | JWT and bcrypt |
| Realtime | Socket.IO |
| File uploads | Multer where required |
| Development tools | Git, GitHub, Postman |

## 2. High-level architecture

React frontend -> HTTPS REST API -> Express routes/authentication -> controllers/validation -> domain services -> Mongoose models -> MongoDB.

Cross-cutting services include JWT verification, password hashing, company-scoped intent scoring, and durable activity history.

## 3. Module architecture

### Module 1 — Authentication and authorization
Implemented in the repository. Authentication routes and middleware validate credentials, hash passwords, verify JWTs, enforce role policy, and protect state-changing requests with CSRF controls. See docs/authentication.md.

### Module 2 — Company and account management
Implemented in the repository. Company CRUD is validated and record-scoped. Intent score fields are server-owned and cannot be set through company create/update payloads. See docs/companies.md.

### Module 3 — Contact and Lead Management
Implemented in the repository. Contact and Lead services validate relationships, assignment scope, stage transitions, and embedded lead history. See docs/contacts-leads.md.

### Module 4 — Website Activity and Visitor Tracking
Implemented in the repository. Activity ingestion validates an allowlisted event, typed metadata, opaque visitor session, and exact registered website Origin. Company identity and event time are server-derived. A unique visitorSession/eventId index prevents replay duplicates. See docs/website-activity-tracking.md.

### Module 5 — Buying Intent Scoring Engine
Implemented in the repository. See docs/intent-scoring.md.

- Versioned policy defines event points, the 30-minute repeated-visit window, classification thresholds, and 100-point maximum.
- Every validated Activity is persisted once under the visitorSession/eventId unique index. Its immutable scoreWeight is assigned by the server; WEBSITE_VISIT base points are zero.
- A repeated visit is a WEBSITE_VISIT from the same visitor session at least 30 minutes after the previous website visit in that session. Each qualifying return earns 10 points.
- One aggregation snapshot computes Activity count, category totals, and repeated-visit count from the persisted event ledger.
- Score is min(100, raw points). Low is 0–39, Medium is 40–69, High is 70–100.
- Company stores intentScore, intentLevel, category counts/points, rawTotal, cappedPoints, intentScoreUpdatedAt, and intentScoringVersion.
- Recalculation replaces the snapshot rather than applying deltas. An atomic compare-and-set on intentScoringVersion prevents concurrent stale writes; retries recompute from persisted events.
- Existing authenticated company list/detail APIs expose the score and explanation under their existing record-scope policy. Client payloads cannot write score fields.

### Module 6 — Marketing Campaign Management
Target architecture. Campaigns will define audiences and associate target accounts. Campaign membership and attribution semantics must be documented before implementation.

### Module 7 — Analytics Dashboard
Target architecture. Metrics must be database-backed, bounded, date-aware, and role-scoped.

### Module 8 — Tasks and Notifications
Target architecture. Tasks require validated ownership and lifecycle; notifications must be persisted before private realtime delivery.

## 4. Cross-cutting standards

- Validate body, path, and query inputs on the server.
- Keep business logic in services and controllers thin.
- Treat browser identity, company IDs, timestamps, and scores as untrusted.
- Use unique indexes for idempotency and atomic conditional updates for concurrency.
- Enforce company record access server-side for every list and detail operation.
- Add unit tests for deterministic rules and opt-in database integration tests for persistence and race-sensitive behavior.
