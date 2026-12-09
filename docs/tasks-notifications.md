# Tasks and Notifications

## Task API

All endpoints require the existing cookie-backed JWT session. Mutations also require the CSRF token header.

- `GET /api/tasks`: list tasks within the authenticated user's task scope; supports `status`, `assignedTo`, `dueAfter`, `dueBefore`, `page`, and `limit`.
- `POST /api/tasks`: create a task with title, assignedTo, dueDate, and optional description/company/lead.
- `GET /api/tasks/:id`: retrieve a task within the user's scope.
- `PATCH /api/tasks/:id`: update task details or assignee.
- `PATCH /api/tasks/:id/status`: transition to Pending, In Progress, Completed, or Cancelled.
- `DELETE /api/tasks/:id`: archive the task without deleting history.

Only Admins can assign to any active user. Sales Managers can assign to themselves or active direct reports. Other roles can assign only to themselves. Linked leads and companies must exist, be active, and fall inside the actor's CRM scope. A linked lead and company must refer to the same company.

## Overdue rule

Overdue is a derived read-time state: `dueDate < now` and status is neither Completed nor Cancelled. The database status remains Pending or In Progress; API responses include `isOverdue` and `effectiveStatus`. This avoids a scheduled status mutation race. A five-minute worker scans the next 24 hours and creates a single due-soon reminder per task/due-date pair.

## Notifications

`GET /api/notifications` returns only the authenticated user's history and unread count. `PATCH /api/notifications/:id/read` and `PATCH /api/notifications/read-all` mutate only that user's notifications. A unique dedupeKey provides idempotency. Notifications are inserted in MongoDB before the server emits `notification:new`.

Triggers:
- High intent: company intent score crosses from below 70 to at least 70; delivered to the company's assigned user.
- Lead assignment: new or reassigned lead; delivered to the new assignee.
- Task due soon: task is within 24 hours of due date and not completed/cancelled.
- Lead status change: delivered to the assigned user when another user changes the stage.
- Campaign target: campaign audience count reaches configured `targetCount`; targetCount is a company-count threshold and zero disables it.

## HTTP flow

1. Browser sends an HTTP request with the HttpOnly session cookie; mutations also send the CSRF token.
2. Express verifies JWT claims, session revocation/expiry, and active user, then attaches `req.user`.
3. Zod validates input. Services derive role scope from `req.user`, validate assignees and linked CRM records, then persist task changes.
4. Domain triggers call the notification service. MongoDB's unique dedupe key prevents duplicate records.
5. After successful persistence, Socket.IO emits to `user:<verified-user-id>` if the recipient is connected.
6. The browser can always recover missed notifications from the HTTP history endpoint after reconnect.

## WebSocket flow

The Socket.IO handshake sends the same browser session cookie with credentials. The server verifies the JWT, looks up the hashed session ID, checks expiry/revocation and active user, and joins only the server-derived `user:<id>` room. There is no client room-join event. Reconnects automatically reauthenticate; notification history is then reloaded over HTTP. Socket delivery is best-effort; MongoDB is durable.
