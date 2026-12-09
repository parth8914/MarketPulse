# Module 6 — Marketing Campaign Management

## Purpose

Let Marketing Managers define campaigns, identify target companies from criteria, associate target accounts, and inspect campaign outcomes.

## Components

- **Frontend:** CampaignListPage, CampaignForm, AudienceBuilder/filters, CampaignDetailsPage, target company list, performance summary.
- **Backend:** campaign routes/controller/service; Campaign and CampaignAccount models.
- **Dependencies:** Company intent score, company industry/location/size, Contact/Lead records for outcomes, authenticated user for createdBy.

## Campaign data

Suggested fields: `name`, `description`, `targetIndustry`, `targetLocation`, `minimumIntentScore`, `startDate`, `endDate`, `status` (Draft, Active, Completed), `createdBy`, timestamps.

CampaignAccounts associates companies with campaigns and can store association time, audience-selection reason/snapshot, and engagement/outcome metrics if needed.

## Request flow

1. Marketing Manager creates a campaign with target criteria.
2. Backend validates dates, minimum score range, status, and caller role.
3. Audience service queries Companies matching industry, location, minimum intent, and company size.
4. Selected account IDs are associated with the campaign.
5. Campaign details fetch the campaign and its target accounts.
6. Analytics service derives targeted companies, targeted contacts, enquiries, converted leads, and conversion rate.
7. Campaign status is updated according to explicit lifecycle rules.

## API outline

The brief names `GET /api/campaigns` and `POST /api/campaigns`. Update/delete/archive, audience selection, target-account listing, and campaign performance endpoints are expected extensions, to be finalized against implementation.

## Access and data integrity

Only Marketing Managers and Admins should create/manage campaigns under the stated role model. Validate every company ID and prevent cross-tenant/team leakage. Choose whether target membership is a live query or a snapshot: snapshot membership provides repeatable reporting when company attributes later change; live membership reflects current criteria. Document and test the chosen behavior.

## Metrics

- Total targeted companies
- Total contacts targeted
- Number of enquiries
- Number of converted leads
- Campaign conversion rate

The brief does not require external email delivery or advertising integrations; engagement can be simulated or recorded via the demonstration site.

## Tests

Cover role restrictions, criteria matching, date validation, duplicate campaign-account links, target membership semantics, status lifecycle, metrics, and conversion-rate division-by-zero handling.
