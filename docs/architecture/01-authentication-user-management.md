# Module 1 — Authentication and User Management

## Purpose and scope

Provide registration, login, logout, profile management, password changes, protected pages/APIs, and role-based access. The brief requires four roles: Admin, Sales Manager, Sales Representative, and Marketing Manager.

## Components

| Layer | Proposed component | Responsibility |
|---|---|---|
| Frontend | RegisterPage, LoginPage | Collect credentials and display validation/authentication errors. |
| Frontend | AuthProvider / auth state | Expose the current user and authentication status to the application. |
| Frontend | ProtectedRoute | Redirect unauthenticated visitors away from protected routes. |
| Frontend | RoleGuard | Hide or block role-specific navigation and pages as a UX measure. |
| API | `POST /api/auth/register` | Validate input, hash password, create a user. |
| API | `POST /api/auth/login` | Verify credentials and issue an authenticated session/token. |
| API | `GET /api/users` | List users subject to administrative/manager permissions. |
| Middleware | authenticate | Validate the presented JWT/session and attach trusted identity to request context. |
| Middleware | authorizeRoles | Enforce role permissions for the requested operation. |
| Service/model | authService, User model | Credential verification, password hashing, user persistence and profile operations. |

These names are recommended boundaries, not filenames verified in the repository.

## Request flows

### Registration

1. React submits name, email, and password to `POST /api/auth/register`.
2. Express validates required fields, email format, password policy, and duplicate email.
3. The service hashes the password with bcrypt and stores only the hash.
4. The API returns a safe user representation; it must never return the password or hash.
5. Whether registration immediately signs the user in is an implementation decision and should be consistent with the product's onboarding rules.

### Login and authenticated request

1. The client submits email/password to `POST /api/auth/login`.
2. The server finds the user and compares the submitted password against the stored bcrypt hash.
3. On success, the server issues a signed JWT (as required by the brief) containing a minimal subject/user identifier and only necessary claims such as role.
4. The client presents the token on protected requests, conventionally as `Authorization: Bearer <token>`, or uses a carefully configured secure cookie. Select one transport deliberately; do not mix patterns accidentally.
5. Authentication middleware verifies signature and expiry, then loads or validates current user state.
6. Role/ownership middleware checks permission before the controller performs the action.

### Logout and token lifecycle

JWT logout is not automatically equivalent to invalidating a server-side session. With stateless short-lived access tokens, logout commonly clears the client credential; if immediate revocation is required, implement a server-side token/session revocation mechanism or refresh-token rotation and revocation. The supplied brief does not prescribe refresh tokens, token storage, expiry duration, or revocation strategy. Document the chosen behavior in configuration and tests.

## Credential and token handling

- Hash passwords with bcrypt using an appropriate work factor; never store plaintext passwords.
- Keep JWT signing secrets and database credentials in environment variables or a managed secret store.
- Never place secrets in React bundles, source control, logs, URLs, or error responses.
- Use HTTPS in deployed environments.
- Prefer an HttpOnly, Secure, SameSite cookie when the application's deployment and CSRF protections support it; if using browser-managed bearer tokens, explicitly assess XSS exposure and avoid persistent insecure storage.
- Set token expiry and validate issuer/audience where applicable.
- Do not trust role values submitted by the client. Read role/permissions from the verified server-side identity.
- Return generic credential errors to reduce account enumeration; rate-limit login attempts.
- Sanitize user objects returned by APIs.

## Role authorization matrix

| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---:|---:|---:|---:|
| Manage users and assign roles | Yes | No (manage team only if explicitly granted) | No | No |
| View all companies | Yes | Yes | Assigned companies | Audience/eligible companies |
| Manage sales reps / assign leads | Yes | Yes | No | No |
| Manage assigned leads and follow-ups | Yes | Oversight | Yes | No |
| Create/manage campaigns | Yes | No | No | Yes |
| Application-wide analytics/settings | Yes | Team sales analytics | Scoped view | Marketing analytics |

Treat the matrix as a starting policy from the brief; implement resource-level scoping in addition to role checks.

## Data model

Suggested User fields: `name`, normalized unique `email`, `passwordHash`, `role` enum, optional profile fields, `isActive`, timestamps. Never expose `passwordHash` in query results or serialization.

## Failure cases and tests

Test duplicate registration, invalid inputs, incorrect credentials, inactive accounts, expired/tampered tokens, missing tokens, insufficient roles, attempts to access another user's resources, password change, logout behavior, and safe response serialization.
