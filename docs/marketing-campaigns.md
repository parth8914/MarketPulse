# Phase 7 — Marketing Campaign Management

## Audience and permissions
Only authenticated Admin and Marketing Manager users can manage campaigns. All company queries are server-side and exclude archived records. The server derives permissions from the authenticated user; client-supplied scopes are rejected by strict Zod schemas. `selectedCompanyIds` narrows the criteria result and never grants access.

Criteria use exact industry, location, and size matches, plus `intentScore >= minimumIntentScore`. Omitted categorical fields mean any value. Minimum intent defaults to 0.

## Snapshot semantics
Campaign creation materializes eligible companies as CampaignAccount records with a unique (campaign, company) index. Each row stores immutable company name, industry, location, size, intent score and level. Later company edits and score recalculations do not alter historical audience membership. Membership can be added, removed, or refreshed only while Draft; activation freezes the audience.

## Lifecycle
Dates are UTC calendar dates (YYYY-MM-DD); endDate must be on/after startDate. Statuses: Draft, Active, Completed. Active requires today's UTC date within the campaign window. Completed requires endDate not in the future. Only Draft campaigns may be edited, refreshed, or deleted.

## Attribution
A manager explicitly attributes a Converted Lead to a campaign member company. The lead must be non-archived, belong to that company, have stage Converted, and have been created on/after membership and within inclusive campaign dates. A company has at most one attributed conversion per campaign; same-lead retries are idempotent, a different second lead is rejected. Attribution is campaign-specific (multi-touch across campaigns is allowed). Enquiries count non-archived leads created on/after membership. Conversion rate = converted companies / targeted companies * 100; empty audiences return 0%.

## API
All endpoints require Admin or Marketing Manager; mutations require CSRF.

| Method | Path | Purpose |
|---|---|---|
| GET | /api/campaigns | List |
| POST | /api/campaigns | Create + freeze audience |
| POST | /api/campaigns/audience/preview | Preview audience |
| GET | /api/campaigns/:id | Details, members, performance |
| PUT | /api/campaigns/:id | Update Draft |
| DELETE | /api/campaigns/:id | Delete Draft |
| POST | /api/campaigns/:id/audience/refresh | Refresh Draft snapshot |
| POST | /api/campaigns/:id/companies/:companyId | Add eligible company |
| DELETE | /api/campaigns/:id/companies/:companyId | Remove Draft member |
| POST | /api/campaigns/:id/companies/:companyId/conversions | Attribute Converted Lead |

### Example request
```json
{
  "name":"Technology Lead Generation",
  "startDate":"2026-12-01",
  "endDate":"2026-12-31",
  "status":"Active",
  "audienceCriteria":{"industry":"Technology","minimumIntentScore":40}
}
```

To preview or narrow the audience, send `audienceCriteria` and optionally `selectedCompanyIds`; the latter is intersected with server-side eligibility. To attribute a conversion, POST `{"leadId":"<converted-lead-id>"}` to the conversion endpoint.

## Frontend
Admin and Marketing Manager users see Campaigns navigation, campaign creation, criteria builder, audience preview, campaign list/details, snapshot members, performance totals, and conversion attribution controls. Frontend checks are presentational; API authorization is authoritative.

## Tests
Run `npm test --prefix backend`. Includes date/input validation, audience query construction, permission-field rejection, and authentication gate tests. Run MongoDB persistence checks against a dedicated disposable test database for unique membership and attribution behavior.
