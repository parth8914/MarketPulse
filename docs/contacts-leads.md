# Contact & Lead Management API

All endpoints require the existing authenticated MarketPulse session. POST, PUT, PATCH and DELETE requests require the CSRF header returned by login or GET /api/auth/me. IDs must be 24-character hexadecimal MongoDB ObjectIds. List endpoints use server-side pagination (default 20, maximum 100).

## Contact fields

- firstName, lastName (required)
- email, phone, designation (optional)
- company (required Company reference; immutable after creation)
- assignedTo, createdBy (server-validated User references)
- isArchived, archivedAt, archivedBy (server-owned soft archive metadata)
- createdAt, updatedAt

## Contact endpoints

| Method | Path | Description |
|---|---|---|
| GET | /api/contacts | Scoped contact list |
| POST | /api/contacts | Create contact |
| GET | /api/contacts/:id | Contact details |
| PUT | /api/contacts/:id | Update contact details |
| DELETE | /api/contacts/:id | Soft archive contact |

List query: search, company, page, limit, sortBy (firstName, lastName, email, designation, createdAt, updatedAt), sortOrder (asc, desc).

### Create contact request

```http
POST /api/contacts
Content-Type: application/json
X-CSRF-Token: <csrf-token>
```

```json
{
  "firstName": "Rahul",
  "lastName": "Sharma",
  "email": "rahul@example.com",
  "phone": "+91 98765 43210",
  "designation": "IT Manager",
  "company": "507f1f77bcf86cd799439011"
}
```

The company must exist, be active (not archived), and be within the caller's company scope. If assignedTo is omitted, the contact inherits the company's assigned sales user. The assignment is checked against the caller's permissions.

## Lead fields

- name (required opportunity name)
- company (required Company reference; immutable after creation)
- contact (optional Contact reference; must be active and belong to the same company)
- email, phone, estimatedValue, expectedCloseDate, notes
- stage (server-controlled transition endpoint)
- assignedTo, createdBy
- history (append-only domain event subdocuments: created, updated, assigned, stage_changed, archived)
- isArchived, archivedAt, archivedBy
- createdAt, updatedAt

## Lead endpoints

| Method | Path | Description |
|---|---|---|
| GET | /api/leads | Scoped, filtered, paginated lead list |
| POST | /api/leads | Create lead (always starts at New) |
| GET | /api/leads/:id | Details and populated history |
| PUT | /api/leads/:id | Update editable opportunity fields |
| PATCH | /api/leads/:id/assignment | Reassign and record assignment history |
| PATCH | /api/leads/:id/stage | Validate and record a stage transition |
| GET | /api/leads/:id/history | Read audit history |
| DELETE | /api/leads/:id | Soft archive and record history |

List query: company, assignedTo, stage, search, page, limit, sortBy (name, stage, estimatedValue, expectedCloseDate, createdAt, updatedAt), sortOrder.

### Create lead request

```http
POST /api/leads
Content-Type: application/json
X-CSRF-Token: <csrf-token>
```

```json
{
  "name": "Rahul Sharma Opportunity",
  "company": "507f1f77bcf86cd799439011",
  "contact": "507f191e810c19729de860ea",
  "email": "rahul@example.com",
  "assignedTo": "507f1f77bcf86cd799439012",
  "estimatedValue": 250000
}
```

The API intentionally rejects the supplied stage field: newly created leads always begin at New. assignedTo is optional; if omitted, the lead inherits the company's assignee. When supplied, the target must be active and eligible for the caller.

### Stage transition request

```http
PATCH /api/leads/LEAD_ID/stage
Content-Type: application/json
X-CSRF-Token: <csrf-token>
```

```json
{ "stage": "Contacted", "details": "Initial discovery call completed" }
```

Allowed progression:

- New → Contacted or Lost
- Contacted → Qualified or Lost
- Qualified → Proposal or Lost
- Proposal → Negotiation or Lost
- Negotiation → Converted or Lost
- Converted and Lost are terminal stages.

Invalid transitions return 409 Conflict. A successful transition appends a stage_changed event with prior stage, new stage, actor and timestamp.

### Assignment request

```json
{ "assignedTo": "507f1f77bcf86cd799439012", "details": "Reassigned to account owner" }
```

Only Admins and Sales Managers can reassign leads. Admins may assign to any active Sales Manager or Sales Representative. Sales Managers may assign to themselves or active direct reports. Sales Representatives cannot reassign leads. Assignment changes append an assigned event.

## Authorization matrix

| Role | Contacts | Leads |
|---|---|---|
| Admin | Global CRUD/archive | Global CRUD, assign, transition, archive |
| Sales Manager | Self + direct-report assigned records; create/update/archive | Self + direct-report assigned records; create/update/assign/transition/archive |
| Sales Representative | Own assigned contacts; create/update | Own assigned leads; create/update/transition |
| Marketing Manager | No contact access in this sales module | No lead access |

Sales Manager team scope is derived from User.manager in MongoDB. Client-provided roles, team IDs and owner filters never establish authorization. A detail/update/archive query always combines the record ID with the server-derived assignment scope. Out-of-scope records return 404 to avoid disclosing their existence.

## Relationship integrity and historical retention

- New contact and lead records can reference only existing, non-archived companies in the caller's authorized scope.
- A lead contact, when supplied, must be an active contact belonging to the same company and assigned within the caller's permitted sales scope.
- Contact company and Lead company/contact relationships cannot be modified through ordinary update APIs. Create a new record if the relationship is genuinely different; this avoids silent relinking of historical sales activity.
- Contact and Lead DELETE operations are soft archives. They do not physically delete records or cascade to related leads/contacts.
- Lead history is embedded in the lead document and is changed only by domain services. Public update schemas reject history, stage, assignment and archive metadata.
- Mongoose optimistic concurrency is enabled on Lead to detect concurrent edits instead of silently overwriting an update.

## Error responses

- 400: invalid ObjectId, body, query, enum or reference format; missing/archived related company/contact.
- 401: missing or invalid authenticated session.
- 403: authenticated caller lacks role, team or assignment permission.
- 404: record absent or outside the caller's record scope.
- 409: invalid stage transition, closed-lead mutation or concurrent lead version conflict.
- 500: unexpected errors sanitized by shared error middleware.

## Tests

Run backend tests with `npm test --prefix backend`; frontend component tests with `npm test --prefix frontend`; build with `npm run build --prefix frontend`. The MongoDB-backed integration test is skipped unless `MONGODB_TEST_URI` points to a dedicated disposable test database. It drops that database before and after the test; never point it at development or production data.

## Example successful lead response

```json
{
  "success": true,
  "data": {
    "lead": {
      "_id": "507f191e810c19729de860ea",
      "name": "Rahul Sharma Opportunity",
      "company": "507f1f77bcf86cd799439011",
      "contact": "507f191e810c19729de860eb",
      "stage": "New",
      "assignedTo": "507f1f77bcf86cd799439012",
      "history": [
        { "event": "created", "to": "New", "actor": "USER_ID", "details": "Lead created" },
        { "event": "assigned", "from": null, "to": "USER_ID", "actor": "USER_ID", "details": "Initial lead assignment" }
      ],
      "isArchived": false,
      "createdAt": "2026-12-09T10:00:00.000Z",
      "updatedAt": "2026-12-09T10:00:00.000Z"
    }
  }
}
```

The IDs and timestamps above are illustrative. Actual responses include populated company/contact/assignee data on list and detail reads. Creation records both the creation event and initial assignment in lead history.
