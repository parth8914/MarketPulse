# MarketPulse — Implementation Plan

> Status: Phases 1–9 integrated on main; Phase 10 hardening PR checks pass and review is pending.  
> Source of truth: [architecture.md](./architecture.md)  
> Repository state at plan creation: initial documentation only; subsequent implementation status is recorded by phase below.  
> Scope: Build the educational B2B sales and marketing intelligence platform described in the architecture. Implemented phase status is recorded in the phase sections and architecture.md.

## 1. Delivery principles

1. Build in dependency order: foundation → identity/access → core CRM data → activity/scoring → campaigns/analytics → tasks/realtime → hardening.
2. Deliver each phase as a working vertical slice: model, service, controller, route, UI, tests, and documentation.
3. Enforce security on the backend. Frontend route guards are a usability feature, not an authorization boundary.
4. Keep business logic in services; keep controllers focused on HTTP input/output.
5. Treat client-provided identity, roles, scores, timestamps, and ownership as untrusted.
6. Prefer small, reviewable commits and keep `.env`, credentials, tokens, and generated secrets out of Git.
7. Update `architecture.md` when an implementation decision differs from the proposed design.

## 2. Target repository structure

Create this structure unless the implementation discovers a strong reason to adjust it:

```text
AI/
  architecture.md
  implementation-plan.md
  README.md
  .gitignore
  .env.example
  backend/
    package.json
    src/
      app.js
      server.js
      config/
        database.js
        env.js
      models/
      routes/
      controllers/
      services/
      middleware/
      validators/
      sockets/
      utils/
    tests/
  frontend/
    package.json
    index.html
    src/
      main.jsx
      App.jsx
      components/
      pages/
      context/
      hooks/
      routes/
      services/
      utils/
    tests/
```

The exact module files should be introduced with their respective phases instead of creating empty placeholder files for every feature at once.

## 3. Phase-by-phase execution plan

### Phase 1 — Project foundation and developer setup

**Goal:** Establish a runnable React frontend, Express backend, MongoDB connection, and predictable local development workflow.

**Tasks**
- Confirm supported Node.js version and choose npm as the package manager.
- Scaffold React and Express applications.
- Add scripts for development, production start, linting, and tests.
- Configure environment loading and validate required environment variables at startup.
- Add MongoDB/Mongoose connection lifecycle and graceful server shutdown.
- Configure Express JSON parsing, CORS allowlist, request logging, centralized 404 handling, and centralized error handling.
- Add a sanitized `.env.example`, `.gitignore`, and setup instructions.
- Add a health endpoint such as `GET /api/health`.

**Deliverables**
- Frontend starts locally.
- Backend starts locally and connects to the configured database.
- Health check returns a safe status response.
- No secret is committed or exposed in frontend configuration.

**Acceptance checks**
- A clean clone can be installed using the README instructions.
- Missing required environment variables cause a clear startup error.
- Database connection failure is surfaced without silently starting a broken service.
- Frontend can call the backend health endpoint.

**Dependencies:** None.

### Phase 2 — Authentication, users, and authorization (Module 1)

**Goal:** Implement secure account creation, login, user identity, and role/record-level access control before exposing business data.

**Backend tasks**
- Define the User schema with normalized unique email, password hash, role, active status, and timestamps.
- Implement registration validation, duplicate-email handling, bcrypt password hashing, and safe response serialization.
- Implement login with generic credential failure messages and bcrypt comparison.
- Sign JWTs with a server-only secret, explicit issuer/audience as appropriate, minimal claims, and an expiry.
- Add authentication middleware to verify signature, allowed algorithm, issuer/audience where configured, and expiry.
- Add role authorization middleware and reusable record/team-scope checks.
- Add login rate limiting and consistent authentication errors.
- Define logout/revocation behavior and document the chosen token transport.
- Add profile read/update and password-change endpoints with current-password verification as appropriate.

**Frontend tasks**
- Build registration and login pages.
- Add an AuthProvider or equivalent state layer.
- Implement protected routes and role-aware navigation.
- Add sign-out and session-expiry handling.
- Centralize API calls and attach credentials according to the selected transport.

**Security decision required before implementation**
Choose one token transport deliberately:
- Prefer an HttpOnly, Secure, SameSite cookie design for browser sessions, with CSRF protection appropriate to the deployment; or
- Use bearer tokens with a documented XSS threat assessment and storage policy.

Do not place long-lived bearer tokens in localStorage by default. If refresh tokens are introduced, use rotation, storage controls, and server-side revocation. Clearing a stateless access token in the browser is not server-side revocation.

**Deliverables**
- Register/login/logout flows.
- User and authentication middleware.
- Role checks for Admin, Sales Manager, Sales Representative, and Marketing Manager.
- Documented token and password handling policy.

**Acceptance checks**
- Valid registration stores only a password hash.
- Duplicate email is rejected.
- Valid login succeeds; invalid credentials return a generic error.
- Missing, malformed, tampered, and expired tokens are rejected.
- Every role is tested against allowed and denied routes.
- Users cannot grant themselves roles or alter ownership by changing request payloads.
- Safe user responses never include password hashes or secrets.

**Dependencies:** Phase 1.

### Phase 3 — Company and account management (Module 2)

**Repository status:** Implemented on feature/phase-3-company-management; see docs/companies.md. Runtime verification against MongoDB is pending.

**Goal:** Build the central company record system and its permission-aware list/detail workflows.

**Backend tasks**
- Define Company schema and validated enums for size and status.
- Add indexes for common filters and sorting.
- Implement list, create, detail, update, and archive/delete behavior.
- Support allowlisted search, filters, sorting, and server-side pagination.
- Enforce role and record-scope policy on every operation.
- Keep intent score server-controlled.
- Decide archival behavior where company records have historical references.

**Frontend tasks**
- Build CompanyListPage, CompanyDetailsPage, CompanyForm, filters, and table.
- Implement pagination, loading, empty, error, and validation states.
- Render score and status as read-only server-derived values.

**Deliverables**
- Company CRUD/API and user interface.
- Search/filter/pagination.
- Company index and validation strategy.

**Acceptance checks**
- CRUD operations are covered by API tests.
- Invalid IDs, enum values, and numeric fields are rejected.
- Users cannot view or edit out-of-scope companies.
- Pagination metadata is consistent and large datasets are not loaded in one request.
- Clients cannot write the authoritative intent score.

**Dependencies:** Phases 1–2.

### Phase 4 — Contact and lead management (Module 3)

**Repository status:** Implemented on feature/phase-4-contact-lead-management; see docs/contacts-leads.md. Runtime verification remains pending.

**Goal:** Connect people and sales opportunities to companies and users.

**Backend tasks**
- Define Contact and Lead schemas with references and timestamps.
- Define lead stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost.
- Implement contact/lead list, create, detail, update, assignment, and history endpoints.
- Validate referenced company, contact, and assignee records.
- Restrict assignment to eligible active users and permitted team scope.
- Record lead status transitions and actor/time metadata if audit history is required.
- Emit internal domain events for assignment and status changes.

**Frontend tasks**
- Build contact list/form and company contacts panel.
- Build lead list, details, form, pipeline/status controls, and assignment controls.
- Show data appropriate to each role.

**Deliverables**
- Contact and lead CRUD.
- Lead assignment and stage transitions.
- Relationship and access validation.

**Acceptance checks**
- Invalid or unauthorized references cannot be linked.
- Sales Representatives see only permitted assigned leads.
- Sales Managers see their allowed team scope.
- Lead status and assignment changes are validated and auditable.
- Relationship deletion/archive behavior does not silently corrupt history.

**Dependencies:** Phases 1–3.

### Phase 5 — Website activity and visitor tracking (Module 4)

**Goal:** Capture approved demonstration-site engagement and associate it with a company timeline.

**Backend tasks**
- Define Activity schema, event allowlist, metadata allowlist, session identifier, timestamp, and idempotency key.
- Implement `POST /api/activities` ingestion and authorized activity retrieval.
- Validate payload size, event type, session data, and company association.
- Add rate limiting and duplicate-event handling.
- Treat browser-provided company identity and timestamps as untrusted.
- Associate demonstration users/visitors with companies through an explicit project-appropriate flow.
- Trigger the scoring service only after a valid activity is persisted.

**Frontend/demo-site tasks**
- Add event tracking for homepage, product, pricing, brochure, and enquiry actions.
- Generate/reuse a demonstration session ID.
- Display company activity history in timestamp order.

**Deliverables**
- Event ingestion API.
- Activity persistence and company timeline.
- Documented visitor/company association method.

**Acceptance checks**
- Allowed event types are stored and unknown types rejected.
- Oversized, malformed, and rate-limited requests are handled safely.
- Replayed event IDs do not create duplicate activity effects.
- The company timeline only exposes records to authorized users.
- No unnecessary personal data is collected.

**Dependencies:** Phases 1–3. Lead creation from an enquiry can integrate with Phase 4.

### Phase 6 — Buying intent scoring engine (Module 5)

**Repository status:** Implemented on feature/phase-6-buying-intent-scoring; pending CI and review.

**Goal:** Calculate reproducible, backend-owned company intent scores from validated, persisted website activities.

**Scoring policy**
- Homepage +5; product page +10; pricing page +20; brochure download +15; contact form submission +30.
- A WEBSITE_VISIT earns +10 when it is at least 30 minutes after the previous website visit in the same visitor session.
- Scores are capped at 100; 0–39 is Low, 40–69 is Medium, and 70–100 is High.
- Policy is centralized and versioned in backend/src/config/intent-scoring.config.js.

**Implementation**
- Activity unique index on (visitorSession, eventId) prevents duplicate event persistence.
- Score recomputes from the persisted Activity ledger, with repeat visits evaluated in event-time order.
- A single aggregation snapshot supplies activity count and score inputs.
- Company score, classification, explanation, timestamp, and intentScoringVersion are updated with an atomic compare-and-set; stale concurrent writers retry.
- Breakdown exposes category counts/points, repeated-visit totals, rawTotal, and cappedPoints.
- Existing company list/detail APIs return score details under existing record-level access rules; strict schemas reject client-supplied score fields.

**Verification**
- Unit tests cover event weights, the 50-point example, classification boundaries, repeat-visit points, and score cap.
- Opt-in MongoDB integration test covers duplicate delivery, breakdown persistence, repeated visits, and scoring version.
- docs/intent-scoring.md records formulas, event flow, retry behavior, atomicity, and database requirements.

**Acceptance checks**
- The 5 + 10 + 20 + 15 example returns 50 / Medium.
- Replayed event IDs do not create extra Activities or extra score.
- Concurrent recalculations cannot overwrite a newer version.
- Score remains between 0 and 100 and classification always derives from that score.
- Company API writes reject client-provided score and breakdown fields.

**Dependencies:** Phases 3 and 5.

### Phase 7 — Marketing campaign management (Module 6)

**Goal:** Enable marketing users to define campaigns and select target companies.

**Backend tasks**
- Define Campaign and CampaignAccount schemas.
- Implement create/list/detail/update/archive endpoints.
- Validate dates, status, audience criteria, and score thresholds.
- Build an audience query service using industry, location, size, and minimum intent score.
- Implement target-account association and duplicate prevention.
- Decide whether campaign membership is a fixed snapshot or a live audience query. Prefer a snapshot if historical campaign reporting must remain reproducible.
- Define how enquiries and conversions are attributed to campaigns.

**Frontend tasks**
- Build CampaignListPage, CampaignForm, audience builder, CampaignDetailsPage, and target account selection.
- Display audience and campaign performance details.

**Deliverables**
- Campaign CRUD.
- Audience selection and target-account mapping.
- Explicit membership and attribution semantics.

**Acceptance checks**
- Only permitted marketing/admin roles can manage campaigns.
- Audience filters return expected companies.
- Duplicate campaign-account relationships are prevented.
- Start/end dates and status transitions are validated.
- Campaign metrics use documented attribution rules.

**Dependencies:** Phases 2–3 and 6.

### Phase 8 — Analytics dashboard (Module 7)

**Goal:** Produce database-backed metrics and visualizations with correct access scope.

**Backend tasks**
- Define metric semantics before writing aggregation pipelines:
  - Conversion-rate numerator and denominator.
  - Open-pipeline lead stages.
  - Revenue pipeline value rules.
  - Reporting timezone and date boundaries.
  - Team and role visibility.
- Implement `GET /api/analytics/dashboard`.
- Build bounded MongoDB aggregation pipelines for KPIs and chart series.
- Add date filters and query limits.
- Optimize with indexes after examining query plans and realistic data volume.

**Frontend tasks**
- Build KPI cards and charts for:
  - Leads by status.
  - Companies by industry.
  - Monthly lead generation.
  - Campaign performance.
  - High-intent companies.
  - Sales-representative performance.
- Add date/filter controls and loading, empty, and error states.

**Deliverables**
- Analytics API and dashboard.
- Metric definitions and role-scope rules.

**Acceptance checks**
- Metrics are computed from database records, never hardcoded.
- Aggregations match hand-verified test fixtures.
- Users cannot infer out-of-scope team data.
- Date boundaries and timezone behavior are tested.
- Queries are bounded and sufficiently indexed.

**Dependencies:** Phases 3, 4, 6, and 7.

### Phase 9 — Tasks and notifications (Module 8)

**Goal:** Coordinate follow-ups and deliver durable notifications, including realtime updates.

**Backend tasks**
- Define Task and Notification schemas.
- Implement task create/list/detail/update and status lifecycle.
- Validate assignees and optional company/lead references.
- Define overdue semantics: derive from due date and completion state, or use a scheduled state transition; choose one authoritative approach.
- Implement notification triggers for high intent, lead assignment, approaching task due date, lead status change, and campaign target reached.
- Persist notifications before attempting realtime delivery.
- Authenticate Socket.IO connections using the same trusted identity mechanism as HTTP.
- Join only a server-derived private user room; never trust arbitrary client room names.
- Implement notification history and read-state endpoints.
- Handle reconnects by loading durable notification history.

**Frontend tasks**
- Build TaskListPage, TaskForm, status controls, and NotificationCenter.
- Connect the authenticated Socket.IO client.
- Update notifications live while retaining server-backed history.

**Deliverables**
- Task management API/UI.
- Notification persistence and REST history.
- Authenticated realtime delivery.

**Acceptance checks**
- Task role and relationship restrictions are enforced.
- Each configured event creates the expected recipient notification.
- Unauthenticated sockets are rejected.
- A user cannot subscribe to another user's room.
- Offline recipients still receive persisted notifications in history.
- Reconnects do not create duplicate notifications.

**Dependencies:** Phases 2–4 and 6–7.

### Phase 10 — End-to-end integration, security, and release

**Goal:** Verify complete user journeys and prepare a stable runnable release.

**Tasks**
- Run full integration tests across authentication, company, lead, activity, scoring, campaign, analytics, task, and notification flows.
- Test all roles against both allowed and forbidden actions.
- Add API contract checks and consistent error response validation.
- Review validation, rate limits, CORS, cookie/CSRF policy if applicable, security headers, and request logging.
- Review dependency vulnerabilities and remove unused packages.
- Verify secrets are not present in Git history, logs, test snapshots, or frontend bundles.
- Add realistic seed data through a controlled development-only script.
- Add deployment configuration, production environment documentation, and health checks.
- Run a clean-install and production-build test.
- Update README and architecture documentation to match implemented behavior.

**End-to-end scenarios**
1. Admin registers/manages users and assigns roles.
2. Sales Manager creates a company and assigns a lead.
3. Sales Representative records activity and updates a lead.
4. Activity updates the company intent score exactly once.
5. Marketing Manager creates a campaign and selects matching accounts.
6. Dashboard reflects updated company, lead, and campaign data.
7. A high-intent or assignment event creates a durable notification.
8. The assigned user receives a realtime notification and can view it later in history.

**Acceptance checks**
- All critical user journeys pass.
- All role/record-scope negative tests pass.
- No known critical/high security issue remains unreviewed.
- Production build and database startup are reproducible.
- Setup, environment variables, API overview, and known limitations are documented.

**Dependencies:** All prior phases.

## 4. Cross-cutting implementation standards

### API conventions
- Prefix routes with `/api`.
- Use consistent JSON response and error shapes.
- Validate body, path parameters, and query parameters on the server.
- Use appropriate HTTP status codes.
- Paginate collection endpoints and allowlist sort/filter fields.
- Never expose password hashes, signing secrets, internal stack traces, or private tokens.

### Data and database conventions
- Use Mongoose schemas with required fields, enum validation, timestamps, and references where appropriate.
- Define indexes from real query patterns.
- Validate ObjectIds and handle missing referenced documents.
- Define deletion/archive behavior before adding relationships.
- Use atomic updates or transactions where multi-document consistency is required and supported by the deployment.

### Code quality
- Keep route definitions declarative and controllers thin.
- Put business rules and orchestration in services.
- Keep validation schemas separate from persistence models where useful.
- Use shared error classes and centralized error middleware.
- Add unit tests for services and integration tests for API authorization and persistence.
- Keep frontend API logic in a shared service layer rather than duplicating fetch logic in pages.

## 5. Testing matrix

| Area | Essential tests |
|---|---|
| Foundation | Environment validation, DB connection failure, health endpoint |
| Authentication | Registration, duplicate email, password hashing, login, expiry, tampering |
| Authorization | All roles, record ownership, team scope, privilege escalation |
| Companies | CRUD, filters, pagination, invalid IDs, archive behavior |
| Contacts/leads | References, assignment, stage validation, history |
| Activities | Event allowlist, payload validation, rate limit, idempotency |
| Scoring | Weights, repeated visit rule, threshold boundaries, cap, concurrency |
| Campaigns | Role access, audience matching, membership uniqueness, attribution |
| Analytics | Aggregation correctness, date boundaries, visibility, query bounds |
| Tasks | Assignment, due date, status transitions, overdue behavior |
| Notifications | Trigger rules, persistence, read state, recipient scope |
| Socket.IO | Authentication, private-room isolation, reconnect behavior |
| Release | Clean install, production build, secret scan, end-to-end scenarios |

## 6. Suggested work-item breakdown

Use one issue or task per independently testable deliverable. Suggested labels: `phase-1` through `phase-10`, `backend`, `frontend`, `database`, `security`, `testing`, and `documentation`.

A phase should not be marked complete until:
- Its code and tests are committed.
- Its acceptance checks pass.
- Its API and schema behavior are documented.
- Any new architecture decisions are recorded.
- The integrated application still starts and builds.

## 7. Decisions to resolve early

| Decision | Recommended implementation-time resolution |
|---|---|
| JWT transport | Select secure cookie + CSRF or bearer-token design; document threat model |
| Token lifecycle | Set access expiry and define refresh/revocation policy if needed |
| Password reset | Decide whether it is in project scope; never expose reset tokens |
| Repeated visits | Define session/user key and time window |
| Score behavior | Define cumulative vs decay/reset behavior and event idempotency |
| Campaign audience | Snapshot membership for reproducible reports, unless live targeting is required |
| Conversion rate | Write exact numerator, denominator, and time window |
| Pipeline revenue | Define eligible stages and missing-value behavior |
| Overdue tasks | Derived status or scheduled transition; do not maintain conflicting sources of truth |
| Deployment | Select hosting, MongoDB environment, HTTPS, CORS origins, and secret storage |

## 8. Recommended first implementation sprint

Start with a small foundation sprint, not all eight feature modules at once:

1. Create `backend/` and `frontend/` scaffolds.
2. Add environment validation, MongoDB connection, and health endpoint.
3. Add centralized Express error handling and a shared frontend API client.
4. Add basic CI checks for install, lint, and test.
5. Write setup instructions and verify a clean clone can run both applications.

**Sprint exit criterion:** The frontend loads, the backend health endpoint responds, and the backend connects to MongoDB using environment-provided configuration. No authentication or business module should be considered complete at this stage.

## 9. Definition of done

MarketPulse is ready for its initial release when all nine modules are implemented to the documented scope, role and record-level permissions are enforced server-side, sensitive credentials are handled safely, business metrics are database-backed, activity scoring is duplicate-safe, notifications are durable and user-scoped, tests pass, and the repository documentation accurately reflects the shipped code.


## Phase 5 — Website activity and visitor tracking

Phase 5 implements first-party website event ingestion, opaque visitor sessions, server-derived company association, event idempotency, bounded rate limiting, post-persistence intent scoring, and a company activity timeline.

- Activity allowlist: homepage, product, pricing, brochure, contact submission, and general/repeated website visits.
- Visitor sessions are associated through a company-issued site key hash plus exact registered website Origin. Clients cannot submit company IDs or timestamps.
- Event metadata is typed and allowlisted; no PII or form values are collected.
- A unique visitor-session/event-ID index prevents replay duplicates. Scoring recomputes from persisted activities and is capped at 100.
- Public ingestion limits: 20 session creations/IP/hour and 30 events/IP/minute.
- Authenticated activity history follows company record scope. Admin and Sales Manager can issue/rotate site keys.

See [docs/website-activity-tracking.md](./docs/website-activity-tracking.md). Verification: `npm test` and `npm run build` from the repository root; MongoDB-backed flows should be exercised against a dedicated disposable test database.


## Phase 7 — Marketing Campaign Management (implemented on feature branch)

- Campaign and CampaignAccount models with unique membership and immutable selection-time company snapshots.
- Admin/Marketing Manager-only APIs, strict validation, date/status lifecycle rules, audience preview and snapshot refresh while Draft.
- Server-side company eligibility by industry, location, size, and intent threshold; client IDs only narrow the eligible set.
- Explicit campaign-specific attribution for Converted Leads and performance metrics.
- React campaign list, creation form, audience builder/preview, detail, performance, and conversion attribution.
- Documentation: docs/marketing-campaigns.md.


## Phase 8 — Analytics Dashboard (implemented on feature branch)

- KPI formulas defined for companies, high-intent accounts, lead totals, conversions, conversion rate, open pipeline, revenue pipeline value, and active campaigns.
- Aggregation pipelines provide lead stages, monthly generation, companies by industry, top high-intent accounts, campaign performance, and sales-representative performance.
- Date filters use timezone-aware local calendar boundaries and a maximum 731-day range.
- Role/team scope mirrors CRM: Admin global, Sales Manager direct-report team, Sales Representative self, Marketing Manager company and campaign analytics only.
- React dashboard includes KPI cards, interactive bar charts, tables, filters, and loading/empty/error states.
- Documentation: `docs/analytics-dashboard.md`.


## Phase 9 — Tasks and Notifications (implemented on feature branch)

- Task CRUD/status APIs with server-side assignee, team-scope, and linked company/lead validation.
- Pending, In Progress, Completed, and Cancelled lifecycle; Overdue is derived at read time for non-terminal tasks whose due date has passed.
- Five-minute due-soon scanner with a unique task/due-date reminder key and persisted scan watermark.
- Durable, recipient-scoped notifications with unique deduplication keys and read/unread endpoints.
- Lead assignment/status, high-intent threshold, task assignment/due-soon, and campaign audience target triggers.
- Socket.IO authenticates the existing HttpOnly JWT cookie and persisted session, then joins only the server-derived per-user room.
- React TaskListPage and NotificationCenter load history over HTTP and receive live notification events; reconnect refreshes history.
- Documentation: [docs/tasks-notifications.md](./docs/tasks-notifications.md) and [docs/architecture/08-task-management-notifications.md](./docs/architecture/08-task-management-notifications.md).


## Phase 10 — Integration, Security and Production Release (in review)

- Added four-role MongoDB-backed integration coverage across company, lead, task, campaign, analytics capability and notification boundaries.
- Added API security tests for unauthenticated module routes, CORS allow/deny behavior, Helmet headers, CSRF validation and trusted-proxy configuration.
- Added public registration rate limiting, exact HTTPS production-origin validation, explicit trusted proxy hops, and Socket.IO disconnect behavior on logout/password change/expiry.
- Added same-origin API/socket proxy support and sample Dockerfiles, Nginx configuration and production Compose topology.
- Added dependency audit and backend syntax checks to CI; the CI job uses a MongoDB 7 service and separate integration-test databases.
- Updated architecture and README to describe the actual cookie/session, role-scope, task-overdue, notification and deployment behavior.

Release gates still open:
- Commit package lockfiles and use npm ci for deterministic builds.
- Confirm npm audit is clean for the exact locked dependency graph.
- Configure shared rate-limit storage, Socket.IO adapter and a distributed due-reminder scheduler before horizontal scaling.
- Run a complete browser-driven end-to-end journey, production HTTPS smoke test, load/soak test, and backup/restore drill.
- Complete an external security review/penetration test before onboarding production customer data.

See docs/production-readiness.md. Phase 10 is not considered production-release approved until all release gates are satisfied.
