# Module 8 — Task Management and Notifications

## Purpose and boundaries

Coordinate sales and marketing follow-ups with role-scoped task assignment, a durable notification inbox, and low-latency delivery through Socket.IO. MongoDB is the source of truth; sockets never replace the HTTP history API.

## Components

- **Data:** Task and Notification Mongoose models with task-scope, due-date, recipient, unread, and unique idempotency indexes.
- **HTTP:** authenticated task CRUD/status endpoints and recipient-only notification history/read endpoints.
- **Services:** assignment and CRM-link validation, task lifecycle, due-soon scanner, notification persistence/deduplication, and domain trigger integration.
- **Realtime:** Socket.IO attached to the existing HTTP server, authenticated with the same cookie JWT and persisted AuthSession.
- **Frontend:** TaskListPage, NotificationCenter, Socket.IO client with reconnect and HTTP history recovery.

## Task lifecycle and authorization

Statuses are Pending, In Progress, Completed, and Cancelled. Completed and Cancelled are terminal. Overdue is derived at read time when dueDate is earlier than now and status is not terminal; it is returned as isOverdue/effectiveStatus without persisting a competing status. A background five-minute scan finds tasks due within 24 hours and writes one reminder per task/due-date pair.

Admin can assign to any active user. Sales Managers can assign to themselves or active direct reports. Other roles can assign only to themselves. Linked leads/companies must be active and inside the actor's CRM scope; a linked lead and company must match. Task list/detail queries are always scoped using server-derived identity.

## Notification triggers

1. High-intent company: score crosses from below 70 to at least 70; notify its assigned user.
2. Lead assigned: notify the new assignee on creation/reassignment.
3. Task due soon: notify assignee when due within 24 hours.
4. Lead status changed: notify assigned user when another user changes the stage.
5. Campaign target reached: notify campaign creator when audienceCount reaches configured targetCount (number of target companies; zero disables).

Notification dedupeKey has a unique index. The notification document is created before Socket.IO emission. Read operations always include recipient=req.user._id.

## HTTP communication flow

1. Browser sends the HttpOnly session cookie; mutating requests also include the CSRF token.
2. Express verifies JWT signature/issuer/audience, checks the hashed AuthSession and active User, and derives req.user.
3. Zod validates payloads; task service validates assignee, company, lead, role and team scope before writes.
4. Domain services persist task/lead/company/campaign changes and invoke the notification service for applicable triggers.
5. Notification service inserts a deduplicated notification; only after MongoDB confirms the insert does it emit notification:new to the recipient's private room.
6. Frontend fetches GET /api/notifications at startup/reconnect and uses read endpoints to persist inbox state.

## WebSocket communication flow

The browser opens Socket.IO with credentials so the session cookie is sent. Socket middleware verifies JWT and AuthSession and confirms the user is active. The server sets socket.data.userId and joins user:<server-derived-id>. No client event can choose or join rooms. Events are emitted only to that room. Disconnects do not affect persistence; reconnect triggers HTTP history synchronization.

## Reliability and tests

A unique notification dedupe key prevents repeated trigger deliveries. Socket emission is best-effort after persistence; disconnected users retrieve history later. The due reminder worker is idempotent across restarts because the reminder dedupe key is unique. Tests cover HTTP authentication, overdue derivation, socket authentication rejection, assignment, notification persistence, recipient isolation, and duplicate trigger behavior.
