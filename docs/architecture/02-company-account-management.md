# Module 2 — Company and Account Management

## Purpose

Maintain a centralized account database for potential B2B customers and customers. This module is the shared account record used by contacts, leads, activities, campaigns, intent scoring, and analytics.

## Components

- **Frontend:** CompanyListPage, CompanyDetailsPage, CompanyForm, CompanyFilters, CompanyTable, pagination/sort controls.
- **Backend:** company routes, controller, company service, Company Mongoose model.
- **Authorization:** authenticate requests; scope access by role and assigned ownership where appropriate.
- **Persistence:** MongoDB Companies collection.

## Core data

Suggested fields from the brief:

| Field | Meaning |
|---|---|
| name | Business name |
| website | Company website |
| industry | Business industry |
| location | City/country |
| employeeCount | Approximate employee strength |
| annualRevenue | Estimated annual revenue |
| companySize | Small, Medium, Large |
| status | Prospect, Customer, Inactive |
| intentScore | Backend-calculated buying intent (0–100) |
| timestamps | Creation/update dates |

Use a stable schema and validate enum/range constraints. Store intent classification derivably from the score or keep it synchronized through one authoritative service.

## Request flow

1. Company list page calls `GET /api/companies` with query parameters for search, industry, location, company size, status, sorting, and pagination.
2. Route applies authentication and access scoping.
3. Controller parses/validates query parameters.
4. Service builds a safe MongoDB query and applies server-side sort, skip/limit, and projection.
5. Mongoose queries Companies; API returns records plus pagination metadata.
6. Create/update/delete requests pass validation and authorization before persistence.
7. Company details can aggregate or fetch related contacts, leads, and activity timeline through dedicated services/endpoints.

## API outline

- `GET /api/companies` — list/search/filter/sort/page.
- `POST /api/companies` — create.
- `GET /api/companies/:id` — detail.
- `PUT /api/companies/:id` — update.
- `DELETE /api/companies/:id` — delete or archive, according to retention policy.

The brief names these initial endpoints. Query parameter names and response shapes should be standardized by the implementation.

## Data relationships and indexes

Companies are referenced by Contacts, Leads, Activities, and CampaignAccounts. Suggested indexes: text/name search strategy; `industry`, `location`, `companySize`, `status`, and `intentScore` for common filters/sorts. Avoid unbounded population of all related records in the list endpoint.

## Security and validation

- Validate ObjectIds, enum values, numeric ranges, website format, and allowed sort fields.
- Prevent mass assignment: accept only editable company properties; do not accept a client-provided authoritative intent score.
- Enforce role and record-scope authorization server-side.
- Prefer archival where deletion would break historical activity, campaign, or lead records.

## Tests

Cover CRUD, duplicate/invalid data policy, search/filter combinations, stable pagination/sorting, missing IDs, unauthorized cross-team access, archive behavior, and intent score being written only by trusted backend logic.
