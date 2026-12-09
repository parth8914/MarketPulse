# Website Activity Tracking

## Trust boundaries and association

A company Admin or Sales Manager issues a website tracking key from the authenticated company profile using `POST /api/activities/companies/:id/tracking-key`. The raw key is returned once; only its SHA-256 hash is stored on the Company document. Rotate it to revoke previous site integrations.

The website SDK exchanges the key for a random 256-bit visitor session token. The server associates the session with a company only after both the key hash and request Origin exactly match the registered `Company.website` origin. The browser stores the opaque session token in sessionStorage and sends it with events. The client never chooses a company ID or event timestamp. The API derives company identity and event time on the server.

The site key is a public integration identifier, not an authentication secret: it can be extracted from browser code. Exact Origin validation is a browser-origin control, not proof against arbitrary non-browser clients. For high-risk deployments, add server-side signed webhooks or a backend proxy and apply edge/WAF controls. Do not send PII, emails, names, IP addresses, full query strings, form values, or free-form content in event metadata.

## Event lifecycle

1. A tracked website loads the SDK and requests a visitor session using its site key.
2. The API validates the key and exact Origin, creates a random opaque token, stores only its SHA-256 hash, and associates the session with the verified company.
3. The SDK sends an allowlisted event, event ID, opaque session token, relative page path, and small typed metadata.
4. Zod rejects unknown fields, unsupported event types, invalid paths, malformed IDs, and metadata not permitted for each event.
5. Rate limiting is applied before ingestion. The service hashes and resolves the visitor token, verifies Origin again, and derives the company from the stored session.
6. The Activity is inserted with a server-generated timestamp. A unique compound index on visitor session + event ID makes replay idempotent.
7. Only after a successful insert does the service recompute company intent from persisted, deduplicated activity rows. Replaying an event returns the existing activity and safely re-runs the deterministic score calculation; it does not create a second activity or add points twice.
8. Authenticated users with company record access can view a paginated company activity timeline. Marketing Manager access is denied by the sales-scope policy.

## Event allowlist

- `HOMEPAGE_VISIT` — root path only.
- `PRODUCT_PAGE_VISIT` — product path; optional productCode.
- `PRICING_PAGE_VISIT` — pricing path only.
- `BROCHURE_DOWNLOAD` — optional assetCode.
- `CONTACT_FORM_SUBMISSION` — optional formCode; never include form values.
- `WEBSITE_VISIT` — generic page visit. A repeat visit is recognized after at least 30 minutes of inactivity in the same visitor session.

## API

### Create visitor session

`POST /api/activities/tracking/session`

Header: browser-generated `Origin` matching the registered website.

```json
{ "siteKey": "one-time-issued-public-site-key" }
```

Returns `sessionId` and expiry. The token is opaque and is not a company identifier.

### Ingest activity

`POST /api/activities/tracking/events`

```json
{
  "eventType": "PRICING_PAGE_VISIT",
  "sessionId": "server-issued-opaque-visitor-token",
  "eventId": "unique-event-id-00001",
  "pagePath": "/pricing",
  "metadata": {}
}
```

The example's `sessionId` is the opaque token returned by session creation. `companyId`, `occurredAt`, visitor IP, user identity, and score are not accepted. A duplicate event returns the existing activity with `duplicate: true` and does not create duplicate scoring effects.

### Company timeline

`GET /api/activities/companies/:id?page=1&limit=20`

Requires an authenticated session and company access. Admins have global scope; Sales Managers see themselves and direct reports; Sales Representatives see assigned companies; Marketing Managers are denied.

### Issue/rotate site key

`POST /api/activities/companies/:id/tracking-key`

Requires CSRF protection and Admin or Sales Manager role with company scope. The raw key is returned once and must be configured in the website SDK.

## Rate limits

- Visitor session creation: 20 requests per IP per hour.
- Event ingestion: 30 requests per IP per minute.
- Limits use standard rate-limit headers. Production deployments should also apply edge/WAF limits and configure Express proxy trust only for known reverse proxies.

## Idempotency and scoring

The unique `(visitorSession, eventId)` index is the final concurrency-safe deduplication boundary. Event IDs should be generated once per logical browser event and reused for retries. The scoring service recomputes from stored activities instead of incrementing on each delivery, so retries cannot double-count an event. It counts each event category once per visitor session, caps the aggregate score at 100, and uses these initial weights: homepage +5, product page +10, pricing +20, brochure download +15, contact form +30, and a repeated website visit +10. A repeated visit is eligible after 30 minutes of inactivity. Intent bands follow the architecture: Low 0–39, Medium 40–69, High 70–100.

## Retention and limitations

Visitor tokens are random, stored only as hashes, and expire after 30 days through a TTL index. The visitor session contains company association, first/last seen, and a coarse visit count. No IP, fingerprint, email, raw referrer, or full URL query string is stored. MongoDB TTL deletion is asynchronous. Browser storage is sessionStorage, so the visitor token is scoped to the tab session; separate tabs may create separate sessions. Activity history is retained for company engagement analysis and should be covered by the deployment's retention/privacy policy.
