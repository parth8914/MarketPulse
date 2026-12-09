# Module 6 — Marketing Campaign Management (implemented in Phase 7)

See [../../marketing-campaigns.md](../../marketing-campaigns.md) for the implemented API, schema, audience query, snapshot semantics, lifecycle, attribution, metrics, and frontend behavior.

Core implementation paths:
- Backend: `backend/src/models/Campaign.js`, `CampaignAccount.js`, `services/campaign-audience.service.js`, `services/campaign.service.js`, `controllers/campaigns.controller.js`, `routes/campaigns.routes.js`.
- Frontend: `frontend/src/pages/CampaignsPage.jsx`, mounted by `frontend/src/App.jsx`.
- Security: Admin and Marketing Manager are enforced server-side; frontend checks only control navigation.
- Membership: unique `(campaign, company)` pair with immutable selection-time company/intent fields; Draft-only refresh and membership changes.
- Attribution: explicit Converted Lead attribution with company/date/membership validation and one conversion per company per campaign.
