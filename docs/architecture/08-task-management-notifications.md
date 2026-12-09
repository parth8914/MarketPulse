# Module 8 — Task Management and Notifications

## Purpose

Support sales follow-ups and notify users about important events. Notifications are persisted in MongoDB and delivered in real time with Socket.IO.

## Components

- **Frontend:** TaskListPage, TaskForm, TaskStatus control, NotificationCenter, unread indicator, Socket.IO client.
- **Backend:** task and notification routes/controllers/services; Task and Notification models.
- **Realtime:** Socket.IO server initialized with the HTTP server; authenticated socket connection and per-user delivery rooms.
- **Dependencies:** User, Company, Lead, Campaign, and authentication modules.

## Task data and lifecycle

Suggested Task fields: title/description, assigned user, optional company and lead references, due date, status (Pending, In Progress, Completed, Overdue), timestamps, and completion metadata.

Overdue can be computed from due date plus non-completed status, or persisted by a scheduled job; choose one authoritative approach to avoid inconsistent status.

## Notification triggers

Generate notifications when:
1. A high-intent company is identified.
2. A new lead is assigned.
3. A follow-up task approaches its due date.
4. A lead changes status.
5. A campaign reaches its target.

Suggested Notification fields: recipient user, type, message or structured payload, related entity reference, read state/read timestamp, created timestamp.

## Request and event flow

1. User creates or updates a task through task REST endpoints.
2. Backend validates the assignee and linked records, then persists the task.
3. Domain services emit internal events for task/lead/campaign/intent changes.
4. Notification service creates a persistent notification for each recipient.
5. If the recipient has an authenticated Socket.IO connection, the server emits the notification to that user's room.
6. Notification center loads stored notifications through `GET /api/notifications`; live events update UI state.
7. Read/unread changes are persisted through an additional API endpoint.

## Socket authentication and delivery

Authenticate the socket handshake using the same trusted session/JWT mechanism as HTTP requests. Derive the recipient room from the verified user identity; never let the client subscribe to an arbitrary user ID. Re-check authorization when emitting entity details, and do not broadcast private account data globally. Socket.IO improves delivery latency but MongoDB remains the durable source of notification history.

## API outline

The brief lists `GET /api/tasks`, `POST /api/tasks`, and `GET /api/notifications`. Update, complete, mark-read, and scoped-detail endpoints are sensible extensions but not specified as exact routes in the brief.

## Reliability and tests

Persist before emitting so notifications are not lost on socket disconnect. Consider retry/outbox handling if stronger delivery guarantees are needed. Test task assignment, due/overdue logic, every notification trigger, unauthorized socket connection, cross-user room isolation, offline notification history, unread state, duplicate event handling, and real-time UI updates.
