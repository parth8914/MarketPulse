# Module 4 — Website Activity and Visitor Tracking

## Purpose

Capture engagement events from a demonstration ERP website and make them visible on the related company's activity timeline.

## Tracked events

- Homepage visit
- Product page visit
- Pricing page visit
- Brochure download
- Contact form submission
- Repeated visit

The brief allows simulated company identities or associating visitors through a demonstration form. Commercial-grade anonymous visitor identification and IP-based company enrichment are explicitly out of scope.

## Components

- **Demo website:** tracked pages, brochure-download handler, enquiry form, lightweight event client.
- **API:** `POST /api/activities` for event ingestion; `GET /api/activities` for retrieval.
- **Backend:** activity route/controller/service, Activity model, company/visitor association logic.
- **Downstream:** intent-scoring service and company activity timeline.

## Event structure

Suggested Activity document:

| Field | Purpose |
|---|---|
| companyId | Associated company, when known |
| visitorId | Pseudonymous demo visitor identifier where company is not yet linked |
| eventType | Enumerated tracked event |
| page | Page or resource visited |
| timestamp | Event time |
| sessionId | Session correlation identifier |
| metadata | Small allowlisted event-specific properties |
| idempotencyKey | Optional unique key to prevent duplicate submissions |

Do not store unnecessary personal data. Define retention and consent behavior appropriate to the deployment.

## Request flow

1. The demo site creates or reuses a session identifier.
2. On a tracked interaction, the client sends event type, page, session, and optional demo association to `POST /api/activities`.
3. Backend validates event type, payload size, timestamp bounds, and company/visitor association.
4. Activity service persists the event.
5. The service invokes the intent-scoring service (Module 5) after persistence, with duplicate protection.
6. The company detail view retrieves activity records ordered by timestamp.

For enquiry submission, the service may also create a lead after validating the enquiry and company/contact relationship; this is optional in the brief.

## Reliability and abuse controls

- Validate and allowlist event names and metadata keys.
- Rate-limit ingestion and cap payload sizes.
- Treat client timestamps as untrusted; preserve server received-at time.
- Use an idempotency key or unique event identifier where retries could double-count.
- Do not accept arbitrary company IDs without verifying the demonstration association.
- Avoid trusting browser claims about user identity.

## Tests

Cover each event type, invalid event payloads, repeat visits, session correlation, duplicate submissions/retries, unknown company associations, event ordering, and integration with intent score updates.
