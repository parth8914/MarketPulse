# Module 7 — Analytics Dashboard

## Purpose

Provide authorized users with a current view of sales and marketing performance using database-backed metrics and charts.

## Required metrics

- Total companies
- Total contacts
- Total leads
- High-intent accounts
- Active campaigns
- Converted leads
- Conversion rate
- Revenue pipeline (estimated value of open opportunities)

## Required charts

1. Leads by status
2. Companies by industry
3. Monthly lead generation
4. Campaign performance
5. High-intent companies
6. Sales representative performance

## Components

- **Frontend:** DashboardPage, KPI cards, chart components, date/filter controls, loading/empty/error states.
- **Backend:** analytics route/controller/service.
- **Database:** MongoDB aggregation pipelines across Companies, Contacts, Leads, Campaigns, and related collections.

## Request flow

1. Dashboard page requests `GET /api/analytics/dashboard`.
2. Authentication and role/scope middleware determine which records the user may analyze.
3. Analytics service executes aggregation pipelines for KPI values and chart series.
4. Controller returns a stable response structure with metric values, series, and optional time-range metadata.
5. React renders charts using Recharts or Chart.js and refreshes data after relevant changes or according to a documented refresh policy.

## Authorization and correctness

- Admin may see application-wide metrics.
- Sales Manager metrics should be scoped to their team if the data model supports teams.
- Sales Representatives should see assigned/accessible records only.
- Marketing Manager analytics should focus on campaigns/marketing data permitted by policy.
- Never trust frontend filters to enforce access scope.
- Avoid hardcoded chart data; derive values from MongoDB.
- Define conversion rate denominator and revenue-pipeline inclusion rules explicitly.
- Use consistent timezone boundaries for monthly grouping.

## Performance

Add indexes supporting aggregation match stages, constrain date ranges, project only required fields, and consider caching/materialized summaries only after measuring query cost. Server-side pagination should be used for detailed lists rather than returning every record to charts.

## Tests

Validate every KPI against fixture data, chart grouping, date boundaries/time zones, role-based visibility, empty datasets, zero denominators, and behavior after source records change.
