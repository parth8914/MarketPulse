# Phase 8 — Analytics Dashboard

## KPI definitions

- **Total companies:** count of non-archived Company records visible to the authenticated role. This is a current inventory snapshot and is not date-filtered.
- **High-intent companies:** visible, non-archived Companies with backend-calculated `intentScore >= 70` (the High classification under Phase 6's 0–39 Low, 40–69 Medium, 70–100 High thresholds). This is a current snapshot.
- **Total leads:** non-archived Leads created inside the selected date window and visible to the authenticated sales scope.
- **Converted leads:** the subset of those date-window leads whose current stage is `Converted`.
- **Conversion rate:** converted leads / total leads × 100, rounded to two decimals. A zero denominator yields 0.
- **Open pipeline:** count of date-window leads whose stage is not `Converted` or `Lost`.
- **Revenue pipeline value:** sum of `estimatedValue` for open date-window leads; null values contribute zero. This is unweighted pipeline value, not a probability forecast.
- **Active campaigns:** count of campaigns with status Active whose campaign date window overlaps the selected date window.
- **Campaign conversion rate:** attributed converted CampaignAccount rows / targeted CampaignAccount rows × 100. Attribution follows Phase 7's explicit Converted Lead rule.
- **Monthly lead generation:** count of non-archived Leads by `createdAt`, grouped by calendar month in the requested timezone.
- **Leads by status:** count of the selected lead cohort grouped by current stage.
- **Companies by industry:** current non-archived company inventory grouped by industry.
- **Sales representative performance:** selected lead cohort grouped by `assignedTo`; includes lead count, converted count, open count, open estimated value and conversion rate.

## Date and timezone semantics

Request query parameters: `from=YYYY-MM-DD`, `to=YYYY-MM-DD`, `timezone=IANA/Zone`. If dates are omitted, the API defaults to the first day of the month eleven months before the current month through today (12 calendar months including this month). A supplied local calendar date is converted to UTC midnight in the selected IANA timezone; the end date is inclusive and implemented as an exclusive next-local-midnight upper bound. Monthly buckets use MongoDB `$dateToString` with the same timezone. The maximum explicit range is 731 calendar days. Timezone defaults to UTC.

The date window filters lead cohort metrics and campaign overlap. Company inventory and high-intent KPIs are current snapshots, independent of the selected lead cohort.

## Role and visibility

- **Admin:** global company, sales, and campaign analytics.
- **Sales Manager:** company and lead analytics restricted to the manager and active direct reports using the same `salesScope` as CRM; no campaign analytics.
- **Sales Representative:** company and lead analytics restricted to their own assigned records; no campaign analytics.
- **Marketing Manager:** global company, high-intent and campaign analytics. Sales lead, pipeline and representative metrics are omitted (returned as null) to preserve the existing restriction that Marketing Managers do not access the sales module.

The API derives scope from the authenticated user. No client-supplied user IDs, assignee IDs, company IDs, role, or team scope are accepted.

## API

`GET /api/analytics/dashboard?from=2026-12-01&to=2026-12-31&timezone=Asia%2FKolkata`

Requires authentication. Returns `success`, `data.range`, `data.permissions`, `data.kpis`, and `data.charts`. Sections outside the caller's permissions are `null`, not silently calculated globally.

Example response shape (numbers below are illustrative only):

```json
{
  "success": true,
  "data": {
    "range": { "from": "2026-12-01", "to": "2026-12-31", "timezone": "Asia/Kolkata" },
    "permissions": { "salesAnalytics": true, "marketingAnalytics": true },
    "kpis": {
      "totalCompanies": 120,
      "highIntentCompanies": 24,
      "totalLeads": 85,
      "convertedLeads": 16,
      "conversionRate": 18.82,
      "openPipeline": 61,
      "revenuePipelineValue": 825000,
      "activeCampaigns": 3
    },
    "charts": {
      "leadsByStatus": [],
      "companiesByIndustry": [],
      "monthlyLeadGeneration": [],
      "campaignPerformance": [],
      "highIntentCompanies": [],
      "salesRepresentativePerformance": []
    }
  }
}
```

## Aggregation and performance controls

Metrics use MongoDB counts and aggregation pipelines with match-first filtering, grouped/projected fields, deterministic sort, and bounded chart result sizes. Each aggregation has a 5-second server execution ceiling and disk use disabled. Monthly series is capped at 25 buckets by the validated date-range limit. The top high-intent accounts are capped at 10, industries and campaigns at 20, and representative rows at 50.

Supporting indexes: Leads on `(isArchived, createdAt)`, `(assignedTo, isArchived, stage, updatedAt)`, and `(company, isArchived, stage)`; Companies on `(isArchived, intentScore)`, `(assignedTo, isArchived, updatedAt)`, and `(isArchived, industry)`; CampaignAccounts on `(campaign, addedAt)` and `(campaign, convertedAt)`; Campaigns on `(status, startDate, endDate)`. Query plans should be reviewed against production cardinalities before increasing limits.

## Empty and error behavior

Empty collections return zero-valued KPIs, all seven lead-stage buckets with zero counts, and empty arrays for other charts. Conversion rate is zero when no leads exist. Invalid dates, reversed ranges, unsupported timezone names, or excessive date ranges return HTTP 400. Database aggregation timeouts/errors use the centralized API error handler.

## Tests

Run `npm test --prefix backend`. Unit tests cover role capabilities, date validation, timezone boundary conversion and end-date inclusivity. API tests verify authentication. Database-backed fixture tests should be run against a dedicated disposable MongoDB instance to verify aggregation totals and role-scope isolation.
