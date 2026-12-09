# Module 3 — Contact and Lead Management

## Purpose

Manage people associated with target companies and sales opportunities progressing through the pipeline.

## Components

- **Frontend:** ContactList/ContactForm, CompanyContacts panel, LeadList/LeadDetails, LeadForm, LeadStatus control, assignment and follow-up UI.
- **Backend:** contact and lead routes/controllers/services; Contact and Lead models.
- **Integrations:** Company model for account relationship; User model for assigned sales representative; Task module for follow-ups.

## Data model

### Contact

Suggested fields: `firstName`, `lastName`, `email`, `phone`, `designation`, `companyId` (reference to Company), timestamps.

### Lead

Suggested fields: company reference, optional contact reference, assigned user reference, status, notes/interactions, follow-up metadata, estimated opportunity value if used by pipeline analytics, timestamps.

Required lead stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost.

## Request flow

1. A user opens a company and loads contacts associated with its company ID.
2. Contact create/update requests are validated; company reference must exist and be visible to the caller.
3. A lead is created with a valid company, optional contact, and permitted assignee.
4. Assignment and stage changes are authorized and persisted through the lead service.
5. The service records relevant status/assignment events for activity history and may trigger notifications/tasks.
6. Sales representatives see only leads assigned to them; Sales Managers see team leads; Admin has application-wide access, subject to configured policy.

## API outline

The brief lists `GET/POST /api/contacts`, `GET/POST /api/leads`, and `PUT /api/leads/:id`. A complete implementation will likely add contact detail/update/delete, lead detail/delete, assignment, notes, and follow-up endpoints. These additions are proposals, not endpoints confirmed in source code.

## Business rules

- A contact belongs to a company; do not permit dangling or inaccessible company references.
- Lead status must match the defined stage enum.
- Validate state transitions if the business later requires a strict pipeline.
- Record who changed a lead, when, and what changed if auditability is required.
- Assignment must verify that the assignee is an active user with an eligible role.
- Avoid deleting historical lead/contact data when it is referenced elsewhere; consider archival.

## Tests

Test contact-company association, lead creation with/without contact, valid and invalid stages, assignment eligibility, representative and manager data scoping, notes, follow-up creation, status history, and conversion/lost reporting.
