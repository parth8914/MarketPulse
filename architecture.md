# MarketPulse — System Architecture

**Implementation status:** Phases 1–9 are integrated on main. Phase 10 production-readiness hardening is under review. Implemented behavior and known limitations are documented below and in docs/.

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

The application follows a layered MERN architecture. React components call REST endpoints; Express routes apply authentication and authorization middleware; controllers validate and translate HTTP requests; services implement business rules; Mongoose models persist data in MongoDB.

```text
+------------------------------------------------------+
|                    React Frontend                    |
| Login/Register | Dashboard | Companies | Leads       |
| Contacts | Activities | Campaigns | Tasks | Profile  |
+-----------------------------+------------------------+
                              |
                       Axios / Fetch
                         HTTPS REST
                              |
+-----------------------------v------------------------+
|                  Express API Server                  |
| Routes -> Authentication -> Role/Scope Authorization |
|              -> Controllers -> Services              |
+-----------------------------+------------------------+
                              |
                     Mongoose Models
                              |
+-----------------------------v------------------------+
|                       MongoDB                        |
| Users | Companies | Contacts | Leads | Activities    |
| Campaigns | CampaignAccounts | Tasks | Notifications |
+------------------------------------------------------+

Cross-cutting services:
- JWT verification and bcrypt password hashing
- Intent scoring triggered by recorded activities
- Socket.IO notification delivery
- Centralized validation and error handling
```

### Suggested backend structure

```text
backend/
  config/        # Database and environment configuration
  models/        # Mongoose schemas
  controllers/   # HTTP request/response handling
  routes/        # REST endpoint definitions
  middleware/    # Authentication, roles, validation, errors
  services/      # Business logic and orchestration
  utils/         # Shared helpers
  app.js         # Express app and middleware setup
  server.js      # HTTP server, DB connection, Socket.IO
```

A suggested frontend organization:

```text
frontend/src/
  components/    # Reusable UI components
  pages/         # Route-level screens
  context/       # Authentication and shared client state
  services/      # API client and endpoint wrappers
  hooks/         # Reusable React hooks
  routes/        # Protected routes and role guards
  utils/         # Shared formatting and validation
```

These are recommended structures, not existing paths confirmed in the repository.

## 3. Shared request lifecycle

For a protected operation:

1. A user interacts with a React page or component.
2. The frontend API client sends an HTTPS request to an Express endpoint.
3. Authentication middleware verifies the presented session/JWT and establishes the trusted user identity.
4. Authorization middleware checks the user's role and access to the requested record.
5. The controller validates request parameters and delegates business work to a service.
6. The service applies business rules and reads/writes through Mongoose.
7. MongoDB returns the result; the controller sends a safe JSON response.
8. React updates the interface and handles loading, success, empty, and error states.

Keep route handlers small and business logic in services. The frontend may hide unavailable features for usability, but backend authorization is the actual security boundary.

## 4. Module architecture

### Module 1 — Authentication and User Management

**Purpose:** Register and authenticate users, manage profiles/passwords, protect application pages and APIs, and enforce role-based access.

**Main components:**
- Frontend: RegisterPage, LoginPage, AuthProvider/auth state, ProtectedRoute, RoleGuard, ProfilePage.
- Backend: auth routes/controller/service, User model, authentication middleware, role authorization middleware.
- API baseline: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users`. Add profile and password-change endpoints as needed.

**Registration flow:**
1. Client submits name, email, and password.
2. Server validates the input and checks that the email is not already registered.
3. Server hashes the password with bcrypt.
4. User record is saved with the password hash, role, and timestamps.
5. Response returns only safe user fields; never return the password or hash.

**Login and API flow:**
1. Client submits email and password.
2. Server finds the user and compares the submitted password with the stored bcrypt hash.
3. On success, the server issues a signed JWT containing a minimal subject identifier and only necessary claims.
4. Client includes the credential on protected requests, commonly as an `Authorization: Bearer <token>` header or through a secure cookie-based session design.
5. Authentication middleware verifies signature and expiry and establishes trusted request identity.
6. Authorization middleware checks role and record scope before access is granted.

**Credential and token handling:**
- Store passwords only as bcrypt hashes; never store plaintext passwords.
- Keep JWT signing secrets and database credentials in environment variables or a managed secret store.
- Never expose secrets in frontend bundles, URLs, logs, Git history, or API responses.
- Use HTTPS in deployed environments and configure token expiration.
- Do not trust role or user IDs supplied by the client; derive identity and role from verified server-side state.
- Define logout semantics explicitly. Clearing a client-held stateless JWT does not revoke a copied token. Immediate revocation requires a server-side session/token denylist or a refresh-token rotation and revocation design.
- Choose and document token transport and storage deliberately. HttpOnly, Secure, SameSite cookies can reduce token exposure to JavaScript but require appropriate CSRF protection. Browser bearer-token storage requires an explicit XSS threat assessment.
- Consider login rate limits and generic credential failure messages.

**Roles from the project requirements:**
- **Admin:** manage users, assign roles, view application-wide records and analytics, manage settings.
- **Sales Manager:** view company accounts, manage sales representatives, assign companies/leads, monitor team conversion and sales analytics.
- **Sales Representative:** access assigned companies/leads, update lead status, create follow-ups, and record interactions.
- **Marketing Manager:** create campaigns, define audiences, select companies, and monitor campaign performance.

Apply record-level/team-level scope checks in addition to role checks.

### Module 2 — Company and Account Management

**Purpose:** Maintain the central database of potential customer companies and customers.

**Main components:** CompanyListPage, CompanyDetailsPage, CompanyForm, CompanyFilters, CompanyTable, company routes/controller/service, Company model.

**Company fields (implemented in backend/src/models/Company.js):**
- Company name and website
- Industry and location
- Employee count and annual revenue
- Company size: Small, Medium, Large
- Status: Prospect, Customer, Inactive
- Backend-calculated intent score (0–100) and intent level (Low, Medium, High); company CRUD never accepts score writes
- createdBy, assignedTo, archive metadata, and Mongoose creation/update timestamps

**API baseline:**
- `GET /api/companies` — list, search, filter, sort, paginate
- `POST /api/companies` — create
- `GET /api/companies/:id` — details
- `PUT /api/companies/:id` — update
- `DELETE /api/companies/:id` — delete/archive

**Request flow:** The frontend sends filters and pagination parameters; the server authenticates and scopes the request; the controller validates query values; the service builds a safe database query; Mongoose returns the page of company records and pagination metadata. Create/update/delete operations validate the record and caller permissions before writing.

**Relationships:** Companies are referenced by Contacts, Leads, Activities, and CampaignAccounts. Add indexes for frequently filtered or sorted fields such as name, industry, location, size, status, and intent score. Avoid loading all related records on the company list endpoint.

**Controls:** Validate ObjectIds, enum values, and numeric ranges. Do not allow clients to set authoritative intent scores. DELETE is a soft archive (isArchived, archivedAt, archivedBy) and does not cascade or physically delete company records. Admins have global access; Sales Managers are scoped to themselves and direct reports via the trusted User.manager reference; Sales Representatives are scoped to assignedTo; Marketing Managers have read-only access to non-archived companies. Search and sort fields are allowlisted and list endpoints are server-paginated. See docs/companies.md.

### Module 3 — Contact and Lead Management

**Implementation status:** Implemented on feature/phase-4-contact-lead-management. See [docs/contacts-leads.md](./docs/contacts-leads.md).

**Models:** Contact and Lead use Mongoose references to Company and User. Contact has first/last name, email, phone, designation, company, assignedTo, createdBy, soft-archive metadata and timestamps. Lead has opportunity name, required company, optional contact, contact details, stage, assignedTo, createdBy, estimated value, expected close date, notes, embedded history, soft-archive metadata and timestamps.

**Services:** CRM access service validates company visibility and active sales assignees; Contact service implements CRUD and archival; Lead service implements CRUD, assignment, transition and history workflows. Controllers remain thin and routes require the existing session and CSRF middleware for mutations.

**Lead stages:** New → Contacted → Qualified → Proposal → Negotiation → Converted. Any open stage may instead transition to Lost. Converted and Lost are terminal. Lead creation always starts at New; clients cannot submit stage or history.

**Role scope:** Admin has global access. Sales Managers access records assigned to themselves or active direct reports using User.manager. Sales Representatives access records assigned to themselves. Marketing Managers do not receive Contact or Lead access in this sales workflow. Server-side list and detail queries enforce scope; frontend visibility is not an authorization boundary.

**Relationship integrity:** New contacts/leads require an active company within the caller's scope. A lead contact must be active and belong to the same company and its assignment must be within the caller's permitted sales scope. Company/contact relationships cannot be changed through ordinary update endpoints. Assignees must be active Sales Managers or Sales Representatives and must be within the caller's permitted scope.

**History and retention:** Lead creation, field updates, assignment, stage transitions and archival append history events with actor and timestamp. Lead uses Mongoose optimistic concurrency; concurrent conflicting writes return 409. Contacts and Leads are soft archived; no cascade or physical delete is performed.

**UI:** ContactsPage supports list, search, create, edit and archive. LeadPipelinePage presents the seven stage columns and supports create, stage progression and marking Lost. LeadDetailsPage supports editable opportunity details, assignment controls and history display.

### Module 4 — Website Activity and Visitor Tracking

**Implementation status:** Implemented on `feature/phase-5-website-activity-tracking`. See [docs/website-activity-tracking.md](./docs/website-activity-tracking.md).

**Models:** Activity stores company, visitor session, event ID, allowlisted event type, relative page path, typed metadata, server timestamp and score weight. VisitorSession stores only a SHA-256 hash of the opaque visitor token, verified company association, exact origin, coarse first/last-seen values, visit count and 30-day expiry.

**Event allowlist:** `HOMEPAGE_VISIT`, `PRODUCT_PAGE_VISIT`, `PRICING_PAGE_VISIT`, `BROCHURE_DOWNLOAD`, `CONTACT_FORM_SUBMISSION`, and `WEBSITE_VISIT`. Zod rejects unknown properties, invalid event/path combinations and metadata not permitted for each event.

**Association:** An Admin or Sales Manager issues/rotates a website integration key from an authorized company profile. Only its SHA-256 hash is stored. The browser exchanges the key for a random 256-bit visitor token. The API binds that session to a company only when the key hash and exact request Origin match the registered Company.website origin. Events carry the opaque visitor token, not a company ID. The API derives company identity and event time on the server.

**Idempotency and scoring:** A unique compound index on `(visitorSession, eventId)` prevents concurrent/replayed inserts. Intent scoring runs only after a valid Activity insert and recomputes the score from persisted deduplicated events, making retries safe. Score is capped at 100.

**Rate limits:** Visitor session creation is limited to 20 requests/IP/hour; event ingestion is limited to 30 requests/IP/minute. Production edge/WAF limits are also recommended.

**API:** `POST /api/activities/tracking/session`, `POST /api/activities/tracking/events`, `GET /api/activities/companies/:id`, and authenticated/CSRF-protected `POST /api/activities/companies/:id/tracking-key`.

**Access:** Activity history requires an authenticated user and the existing company record-scope check. Admins have global access; Sales Managers see themselves and direct reports; Sales Representatives see assigned companies; Marketing Managers are denied.

**Privacy and limitations:** No IP, fingerprint, raw referrer, email, form values or full query string is stored. Site keys are public integration identifiers, not authentication secrets; Origin validation is not proof against arbitrary non-browser clients. Use a server-side signed integration for high-risk production deployments. See docs/website-activity-tracking.md.

### Module 5 — Buying Intent Scoring Engine

**Implementation status:** Implemented on feature/phase-6-buying-intent-scoring. See docs/intent-scoring.md.

- Central versioned policy defines the event weights, 30-minute repeat-visit window, classification thresholds, and 100-point cap.
- Every validated Activity is persisted once under the visitorSession/eventId unique index. Server-assigned scoreWeight is immutable; WEBSITE_VISIT base points are zero.
- A repeated visit is a WEBSITE_VISIT from the same visitor session at least 30 minutes after the previous website visit in that session. Each qualifying return earns 10 points.
- One aggregation snapshot computes Activity count, category totals, and repeated-visit count from the persisted event ledger.
- Score is min(100, raw points). Low is 0–39, Medium is 40–69, High is 70–100.
- Company stores intentScore, intentLevel, category counts/points, rawTotal, cappedPoints, intentScoreUpdatedAt, and intentScoringVersion.
- Recalculation replaces the snapshot rather than applying deltas. An atomic compare-and-set on intentScoringVersion prevents concurrent stale writes; retries recompute from persisted events.
- Existing authenticated company list/detail APIs expose the score and explanation under their existing record-scope policy. Client payloads cannot write score fields.

### Module 6 — Marketing Campaign Management

**Purpose:** Enable Marketing Managers to define campaigns, find target companies, associate target accounts, and measure outcomes.

**Main components:** CampaignListPage, CampaignForm, audience filters/builder, CampaignDetailsPage, target-company list; Campaign and CampaignAccount models; campaign routes/controller/service.

**Campaign fields:** Name, description, target industry, target location, minimum intent score, start/end dates, status (Draft, Active, Completed), createdBy reference, timestamps.

**Request flow:**
1. Marketing Manager creates a campaign and audience criteria.
2. Server validates role, fields, dates, and score threshold.
3. Audience service queries Companies matching industry, location, minimum intent, and company size.
4. Selected company IDs are associated through CampaignAccounts.
5. Campaign details show linked target accounts.
6. Analytics derive targeted companies, targeted contacts, enquiries, converted leads, and conversion rate.

**API baseline:** `GET /api/campaigns` and `POST /api/campaigns`. Update/delete/archive, audience selection, target-account, and performance endpoints are expected additions.

The implementation must decide whether campaign membership is a fixed snapshot or a live query. Snapshot membership keeps campaign reporting reproducible; live membership reflects current company criteria. Email delivery and advertising integrations are not required by the project brief; engagement may be simulated or recorded through the demonstration website.

### Module 7 — Analytics Dashboard

**Purpose:** Present authorized, database-backed business insights.

**Required metrics:** Total companies, total contacts, total leads, high-intent accounts, active campaigns, converted leads, conversion rate, and revenue pipeline (estimated value of open opportunities).

**Required charts:**
1. Leads by status
2. Companies by industry
3. Monthly lead generation
4. Campaign performance
5. High-intent companies
6. Sales-representative performance

**Main components:** DashboardPage, KPI cards, chart components, date/filter controls, loading/empty/error states; analytics route/controller/service; MongoDB aggregation pipelines.

**Request flow:** Dashboard requests `GET /api/analytics/dashboard`; server authenticates and scopes the query; analytics service aggregates Companies, Contacts, Leads, Campaigns, and related records; API returns metrics and chart series; React renders them using Recharts or Chart.js.

**Controls and performance:** Metrics must reflect database records, not hardcoded sample values. Scope analytics by role and team. Define conversion-rate denominator, open-pipeline criteria, and reporting timezone. Use indexes and constrained date ranges; use caching only when measured query cost warrants it.

### Module 8 — Task Management and Notifications

**Purpose:** Coordinate sales follow-ups and notify users about important business events.

**Main components:** TaskListPage, TaskForm, task status controls, NotificationCenter, Socket.IO client/server; Task and Notification models; task/notification routes, controllers, and services.

**Task fields:** Title/description, assignee, optional company and lead references, due date, status, timestamps, completion metadata. Stored status values: Pending, In Progress, Completed, Cancelled. Overdue is derived at read time when dueDate is in the past and the task is not Completed or Cancelled.

**Notification triggers:**
1. A high-intent company is identified.
2. A new lead is assigned.
3. A follow-up task is approaching its due date.
4. A lead changes status.
5. A campaign reaches its target.

**Notification data:** Recipient user, type, structured message/payload, related entity reference, read state/read timestamp, creation timestamp.

**Request and realtime flow:**
1. User creates or updates a task through REST.
2. Backend validates assignee and related records, then persists the task.
3. Domain services signal relevant business events.
4. Notification service writes a notification to MongoDB.
5. If the recipient has an authenticated Socket.IO connection, server emits to that user's private room.
6. NotificationCenter loads stored history through `GET /api/notifications`; realtime events update the UI.

Authenticate Socket.IO using the same trusted identity mechanism as HTTP. Derive the recipient room from the verified user identity; never accept arbitrary room subscriptions from the client. MongoDB remains the durable notification history, even if the user is offline. Persist before emitting. Overdue status can be derived from due date and completion state or maintained by a scheduled job; use one authoritative approach.



## 4A. Module architecture diagrams

The diagrams below are Mermaid flowcharts. They describe proposed component boundaries and data flow for each module; they are not source-code-derived runtime traces.

### Module 1 — Authentication and User Management

```mermaid
flowchart TD
    A[User] --> B[Login / Register Page]
    B --> C[Frontend Auth State]
    C --> D[POST /api/auth/login or /register]
    D --> E[Express Auth Route]
    E --> F[Input Validation]
    F --> G[Auth Service]
    G --> H{Operation}
    H -->|Register| I[bcrypt Hash Password]
    I --> J[(Users Collection)]
    H -->|Login| K[Compare Password Hash]
    J --> K
    K --> L[Issue Signed JWT]
    L --> M[Client Credential Handling]
    M --> N[Protected API Request]
    N --> O[JWT Authentication Middleware]
    O --> P[Role / Record-Scope Authorization]
    P --> Q[Controller and Service]
    Q --> R[(MongoDB)]
    R --> S[Safe JSON Response]
    S --> C
```

### Module 2 — Company and Account Management

```mermaid
flowchart TD
    A[Company List / Details UI] --> B[Search, Filter, Sort, Pagination]
    B --> C[Company REST API]
    C --> D[Authentication Middleware]
    D --> E[Role and Record-Scope Check]
    E --> F[Company Controller]
    F --> G[Company Service]
    G --> H[Validate Query or Company Fields]
    H --> I[(Companies Collection)]
    I --> J[Company Records + Pagination Metadata]
    J --> K[Company UI]
    K --> L[Company Details / Activity Timeline]
    L --> M[Contacts, Leads and Activities Services]
```

### Module 3 — Contact and Lead Management

```mermaid
flowchart TD
    A[Company / Contact / Lead UI] --> B[Contact or Lead REST API]
    B --> C[Authentication]
    C --> D[Role and Record-Scope Authorization]
    D --> E[Contact / Lead Controller]
    E --> F[Contact / Lead Service]
    F --> G{Validate Relationships}
    G --> H[(Companies Collection)]
    G --> I[(Users Collection: Assignees)]
    G --> J[(Contacts Collection)]
    F --> K[(Leads Collection)]
    K --> L[Lead Status / Assignment Event]
    L --> M[Task and Notification Services]
    K --> N[Lead List and Pipeline UI]
```

### Module 4 — Website Activity and Visitor Tracking

```mermaid
flowchart TD
    A[Demonstration ERP Website] --> B[Tracked Page / Download / Enquiry]
    B --> C[Event Client + Session ID]
    C --> D[POST /api/activities]
    D --> E[Activity Route]
    E --> F[Payload and Event Validation]
    F --> G[Company / Visitor Association]
    G --> H[Activity Service]
    H --> I[(Activities Collection)]
    H --> J[Intent Scoring Service]
    I --> K[Company Activity Timeline]
    J --> L[Company Score Update]
    L --> M[(Companies Collection)]
```

### Module 5 — Buying Intent Scoring Engine

```mermaid
flowchart TD
    A[Validated Activity Event] --> B[Scoring Service]
    B --> C[Check Processed Event / Idempotency]
    C --> D{Already Processed?}
    D -->|Yes| E[Skip Duplicate]
    D -->|No| F[Map Event Type to Points]
    F --> G[Apply Score Update Atomically]
    G --> H[Cap Score at 100]
    H --> I[Derive Low / Medium / High Intent]
    I --> J[(Companies Collection)]
    I --> K[Store or Build Score Breakdown]
    J --> L[Company List / Details UI]
    K --> L
    I --> M{High Intent?}
    M -->|Yes| N[Notification Service]
```

### Module 6 — Marketing Campaign Management

```mermaid
flowchart TD
    A[Marketing Manager] --> B[Campaign UI]
    B --> C[Campaign REST API]
    C --> D[Authentication and Role Check]
    D --> E[Campaign Controller]
    E --> F[Campaign Service]
    F --> G[Validate Campaign Criteria]
    G --> H[Audience Query Service]
    H --> I[(Companies Collection)]
    I --> J[Matching Target Accounts]
    J --> K[(CampaignAccounts Collection)]
    F --> L[(Campaigns Collection)]
    K --> M[Campaign Details]
    L --> M
    M --> N[Campaign Analytics]
    N --> O[Enquiries / Converted Leads / Conversion Rate]
```

### Module 7 — Analytics Dashboard

```mermaid
flowchart TD
    A[Dashboard Page] --> B[GET /api/analytics/dashboard]
    B --> C[Authentication]
    C --> D[Role and Data-Scope Authorization]
    D --> E[Analytics Controller]
    E --> F[Analytics Service]
    F --> G[MongoDB Aggregation Pipelines]
    G --> H[(Companies)]
    G --> I[(Contacts)]
    G --> J[(Leads)]
    G --> K[(Campaigns and CampaignAccounts)]
    H --> L[Metrics and Chart Series]
    I --> L
    J --> L
    K --> L
    L --> M[Safe Dashboard JSON]
    M --> N[KPI Cards and Charts]
```

### Module 8 — Task Management and Notifications

```mermaid
flowchart TD
    A[Task UI / Domain Event] --> B[Task or Domain REST Service]
    B --> C[Authentication and Authorization]
    C --> D[Task / Domain Service]
    D --> E[(Tasks Collection)]
    D --> F[Domain Event]
    F --> G[Notification Service]
    G --> H[(Notifications Collection)]
    G --> I[Socket.IO Server]
    J[Authenticated User Socket] --> I
    I --> K[Private User Room]
    K --> L[Live Notification in UI]
    H --> M[GET /api/notifications]
    M --> N[Notification Center / History]
    E --> O[Task List and Status UI]
```


## 5. Database collections and relationships

The project brief identifies these collections:

| Collection | Responsibility | Main relationships |
|---|---|---|
| Users | Application users and roles | Referenced by Leads, Tasks, Campaigns, Notifications |
| Companies | Target business accounts | Parent/reference for Contacts, Leads, Activities, CampaignAccounts |
| Contacts | People at companies | References Companies |
| Leads | Sales opportunities | References Companies, Contacts, Users |
| Activities | Website activity records | References Companies and/or visitor/session identity |
| Campaigns | Marketing campaigns | References creator User |
| CampaignAccounts | Companies associated with campaigns | References Campaigns and Companies |
| Tasks | Follow-up tasks | References Users, optionally Companies and Leads |
| Notifications | User notifications | References recipient User and related records |

Use Mongoose references where appropriate, required-field validation, timestamps, suitable indexes, and avoid unnecessary duplication. The exact schema and cardinality should be finalized before full backend development.

## 6. Application pages

Expected pages include Login, Register, Dashboard, Companies, Company Details, Contacts, Leads, Campaigns, Campaign Details, Tasks, Notifications, User Management, and Profile. Frontend route guards improve navigation, while backend middleware enforces real permissions.

## 7. Security and reliability baseline

- Hash passwords; never store plaintext credentials.
- Protect private APIs and enforce role plus record-level authorization.
- Validate all request data on the backend.
- Store secrets in environment variables or a secret manager.
- Do not expose sensitive fields in API responses.
- Validate MongoDB ObjectIds and handle missing records.
- Use centralized error handling and consistent HTTP status codes.
- Apply server-side pagination and safe allowlisted sorting.
- Add appropriate indexes and avoid unnecessary database/API work.
- Keep business logic in services rather than route definitions.
- Never commit passwords, API keys, database credentials, signing keys, or tokens. Include only a sanitized `.env.example`.

## 8. Testing strategy

Test registration and invalid input; login success/failure; unauthorized API calls; expired/tampered credentials; role and record-level permissions; company CRUD/search/filter/pagination; contact and lead relationships; lead stage updates and assignment; activity ingestion and duplicate events; score weights, thresholds, and cap; campaign audience selection and metrics; dashboard aggregations and visibility; task lifecycle; notification triggers; Socket.IO authentication and private-room isolation.

Use Postman for backend API testing and verify that the frontend handles failed requests, loading states, empty datasets, and validation messages.

## 9. Architecture decisions still to finalize

The supplied requirements do not specify the exact JWT storage/transport and refresh-token strategy, token lifetime/revocation mechanism, password-reset process, exact schema fields beyond the listed requirements, repeated-visit detection window, campaign audience snapshot semantics, or production deployment topology. These must be chosen during implementation and then updated here based on the actual source code.

## 10. Requirements reference

This document is based on the supplied **MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform** project brief. It describes the requested MERN stack, eight functional modules, roles, collections, initial REST endpoints, security requirements, testing expectations, and educational-project scope. It should be revised as the implementation evolves.


## 11. Implemented Phase 3 decisions

- Company ownership is represented by createdBy and assignedTo; User.manager is the trusted direct-report relationship used for Sales Manager scope.
- Team membership is not accepted from public registration or profile update. Until the dedicated user/team administration screen exists, an administrator must populate the manager reference through a trusted database/admin workflow.
- Admins must assign newly created companies to an active Sales Manager or Sales Representative. Sales Managers can assign only to active direct reports. Sales Representatives create records assigned to themselves and cannot reassign or archive.
- Marketing Managers can read the company directory for audience research but cannot mutate or archive company records.
- Company DELETE is a soft archive. No cascade is performed because future Contacts, Leads, Activities, and CampaignAccounts may reference the company.
- Company CRUD initializes intent score to zero and intent level to Low. The future Activity/Scoring module is the only intended writer of those fields.


## Implemented Phase 7 decisions — Marketing Campaign Management

- Campaign write access is restricted to Admin and Marketing Manager on every API route; frontend role checks are presentational only.
- Audience eligibility is evaluated server-side against non-archived Companies and exact industry/location/size plus minimum intent score. Selected company IDs are an intersection filter, never an authorization grant.
- CampaignAccount stores an immutable company snapshot and a unique (campaign, company) index. Membership is editable only while Draft and frozen after activation.
- Campaign dates use UTC calendar dates. Active requires the current UTC date inside the range; Completed requires the end date to have passed.
- Conversion attribution is explicit: only a Converted Lead for a member company, created after membership and inside the campaign date range, may be attributed. One company conversion is counted per campaign; the same company can be attributed to multiple campaigns.
- See docs/marketing-campaigns.md for endpoint contracts and reporting definitions.


## Implemented Phase 8 decisions — Analytics Dashboard

- Analytics are database-derived using bounded MongoDB aggregation pipelines; no sample or hardcoded metric values are returned.
- KPI formulas, lead cohort semantics, campaign overlap, high-intent threshold, and timezone-aware date window behavior are defined in `docs/analytics-dashboard.md`.
- Admin receives global sales and marketing analytics; Sales Managers receive team-scoped sales/company analytics; Sales Representatives receive their own assigned records; Marketing Managers receive global company/intent/campaign analytics but no sales pipeline data.
- Date filters are local calendar dates interpreted in an IANA timezone and converted to UTC boundaries; the end date is inclusive. Lead cohorts are capped at 731 calendar days.
- Aggregations have a 5-second max execution time, bounded chart result sets, and supporting compound indexes.


## 12. Implemented Phase 9 decisions — Tasks and Notifications

- Task status is stored as Pending, In Progress, Completed, or Cancelled. Overdue is a derived response field, not a persisted status.
- Task assignment is validated against active users and role/team scope. Linked leads and companies must be active and within the actor's CRM scope; linked lead/company references must agree.
- Admins can assign to any active user; Sales Managers can assign to themselves/direct reports; other roles can assign only to themselves.
- Notifications are persisted before Socket.IO emission and have a unique dedupeKey. History and read-state APIs always filter by the authenticated recipient.
- Socket.IO authenticates the same cookie JWT and persisted AuthSession, derives user/session rooms server-side, and has no client-controlled room subscription.
- Due-soon reminders are scanned every five minutes for tasks due within 24 hours. The worker is process-local; production multi-replica deployments need a distributed scheduler/lease.
- Offline notification history is recovered over HTTP after reconnect. There is no durable socket outbox; MongoDB history remains authoritative.

## 13. Implemented Phase 10 hardening and operational decisions

- Authentication uses HttpOnly JWT cookies, server-side AuthSession revocation, and CSRF checks for authenticated mutations. Logout/password rotation disconnects relevant live sockets; sockets also disconnect at JWT expiry.
- CORS uses exact configured origins. Production CLIENT_ORIGIN values must be HTTPS. Socket.IO requires an allowlisted Origin.
- TRUST_PROXY_HOPS configures Express trusted proxy behavior for IP rate limiting; configure only the actual trusted hop count.
- Public registration defaults new users to Sales Representative and is rate limited. Admin role changes are supported; direct-report User.manager setup remains a trusted operator task.
- Same-origin production routing is supported by the frontend API client and the sample Nginx proxy. MongoDB/API containers are private in the provided compose example.
- Current limitations: no committed package lockfiles; default in-memory rate limiter and Socket.IO adapter are single-process; due-reminder scheduler is process-local; no password-reset flow, browser E2E suite, load/soak test, or penetration test is included.
- See docs/production-readiness.md for the release review, role matrix, residual risks and release gates.
