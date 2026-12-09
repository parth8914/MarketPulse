# MarketPulse — Module Architecture

This documentation describes the intended architecture for the MarketPulse B2B sales and marketing intelligence platform, based on the supplied **Project Documentation** brief. The Git repository currently contains only `README1` (with `# AI`); no application source code was present during inspection. Therefore, this is a proposed/reference architecture, not a claim about existing implementation.

## Platform overview

- **Frontend:** React, JavaScript, React Router, Axios/Fetch, Tailwind CSS or Bootstrap, Recharts or Chart.js.
- **Backend:** Node.js, Express.js, REST APIs, Mongoose, JWT authentication, bcrypt.
- **Database:** MongoDB.
- **Supporting services:** Socket.IO for real-time notifications; Multer where file uploads are needed.
- **Suggested backend layers:** `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/`, `app.js`, and `server.js`.

## Module documents

1. [Authentication and User Management](./01-authentication-user-management.md)
2. [Company and Account Management](./02-company-account-management.md)
3. [Contact and Lead Management](./03-contact-lead-management.md)
4. [Website Activity and Visitor Tracking](./04-website-activity-tracking.md)
5. [Buying Intent Scoring Engine](./05-buying-intent-scoring.md)
6. [Marketing Campaign Management](./06-marketing-campaign-management.md)
7. [Analytics Dashboard](./07-analytics-dashboard.md)
8. [Task Management and Notifications](./08-task-management-notifications.md)

## Cross-module request path

```text
React page/component
  -> API client (Axios/Fetch)
  -> Express route
  -> authentication middleware (for protected endpoints)
  -> role/ownership authorization middleware
  -> controller (HTTP input/output)
  -> service (business rules and orchestration)
  -> Mongoose model
  -> MongoDB
  -> JSON response
  -> React state/UI
```

Activity ingestion additionally invokes the intent-scoring service. Relevant business events can create persistent notifications and emit Socket.IO messages.

## Shared engineering conventions

- Keep route definitions thin; put business rules in services.
- Validate input and MongoDB ObjectIds on the server.
- Use centralized error handling and meaningful HTTP status codes.
- Apply pagination, filtering, and sorting on the server for large collections.
- Use Mongoose references for relationships; add indexes for common filters and joins.
- Enforce authorization on the backend. Hiding a frontend control is not an access-control boundary.
- Never commit secrets, passwords, database credentials, signing keys, or live access tokens. Provide a sanitized `.env.example`.

## Requirements vs implementation

The uploaded project brief defines required capabilities and an initial API list. It does not define a concrete source tree, exact implementation filenames, JWT transport/storage choice, refresh-token strategy, password-reset flow, or production deployment topology. Those details must be selected during implementation and documented from the actual code once it exists.
