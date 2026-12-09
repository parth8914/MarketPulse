# Company & Account Management API

All endpoints require an authenticated MarketPulse session. Mutating requests require the `X-CSRF-Token` header returned by `GET /api/auth/me` or login. Responses use `{ success, data, message? }`.

## Company fields

- `name` (required, 2–160 chars), `website` (optional URL)
- `industry` (required, 2–100 chars), `location` (required, 2–160 chars)
- `employeeCount` (optional non-negative integer), `annualRevenue` (optional non-negative number)
- `size`: Small | Medium | Large
- `status`: Prospect | Customer | Inactive
- `intentScore`: integer 0–100, server-owned; `intentLevel`: Low | Medium | High, server-owned
- `createdBy`, `assignedTo`, `createdAt`, `updatedAt`
- `isArchived`, `archivedAt`, `archivedBy` are server-owned archive metadata.

## Endpoints

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/companies` | Scoped list with search, filters, sorting, pagination |
| POST | `/api/companies` | Create company |
| GET | `/api/companies/:id` | Scoped company details |
| PUT | `/api/companies/:id` | Update company |
| DELETE | `/api/companies/:id` | Soft archive; does not remove referenced records |

### List query parameters

- `search`: case-insensitive substring match over name, industry, location, website (max 120 chars; regex-escaped).
- `industry`, `location`, `size`, `status`: exact filters.
- `minIntent`, `maxIntent`: inclusive score range, 0–100.
- `page`: 1-based, default 1.
- `limit`: 1–100, default 20.
- `sortBy`: name | industry | location | size | status | intentScore | createdAt | updatedAt.
- `sortOrder`: asc | desc.

Example: `GET /api/companies?search=ABC&industry=Technology&page=1&limit=20&sortBy=intentScore&sortOrder=desc`.

List response includes `items` and `pagination` with page, limit, total, totalPages, hasNextPage, and hasPreviousPage. Invalid query values return 400.

## Authorization policy

- **Admin:** read/write/archive all non-archived companies; may assign to active sales users.
- **Sales Manager:** read/write/archive companies assigned to themselves or active direct reports; may assign only to direct reports. Direct reports are users whose trusted `User.manager` reference points to this manager.
- **Sales Representative:** read and update companies assigned to themselves; newly created companies are assigned to the caller; cannot reassign or archive.
- **Marketing Manager:** read all non-archived companies for audience research; cannot create, update, or archive.
- Every detail/update/archive query combines the company ID with the server-derived scope. Client-provided role, owner, manager, and scope filters are never trusted.

The User model's `manager` reference is an administrative team-membership attribute. It is not settable through public registration or profile endpoints. An Admin can populate it through a trusted database/admin workflow until dedicated team-management UI is introduced.

## Intent score and archival

Company CRUD schemas are strict and reject `intentScore`, `intentLevel`, ownership metadata, and archive metadata. Future activity/scoring services must update score fields through trusted server-side code only. DELETE sets archive metadata and leaves the MongoDB document and its references intact. Archived companies are excluded from normal list/detail/update operations. No physical deletion or cascade is performed.

## Error behavior

- 400: invalid ObjectId, body, query, enum, pagination, or sort field.
- 401: missing/invalid session.
- 403: authenticated user lacks role or assignment permission.
- 404: no company exists in the caller's permitted scope.
- 500: unexpected server error (sanitized by shared error middleware).

## Example: create a company

```http
POST /api/companies
Content-Type: application/json
X-CSRF-Token: <csrf-token>
Cookie: mp_session=<http-only-session-cookie>
```

```json
{
  "name": "ABC Technologies",
  "industry": "Technology",
  "location": "Vadodara",
  "size": "Medium",
  "status": "Prospect"
}
```

A Sales Representative creates a record assigned to themselves. A Sales Manager may include an active direct report's ObjectId in assignedTo. An Admin must include an active Sales Manager or Sales Representative's ObjectId. Marketing Managers receive 403 on create.

Successful response (server-generated fields abbreviated):

```json
{
  "success": true,
  "data": {
    "company": {
      "_id": "…",
      "name": "ABC Technologies",
      "industry": "Technology",
      "location": "Vadodara",
      "size": "Medium",
      "status": "Prospect",
      "intentScore": 0,
      "intentLevel": "Low",
      "isArchived": false,
      "createdAt": "…",
      "updatedAt": "…"
    }
  }
}
```
