# MarketPulse Authentication and Authorization

## Security design
MarketPulse uses a signed HS256 JWT in an HttpOnly cookie. The cookie is SameSite=Lax, Path=/, and Secure in production. The browser cannot read the session cookie. Each JWT has a subject (user ID), unique JWT ID, issuer, audience, expiry, and random CSRF claim. The database stores a SHA-256 hash of the JWT ID in AuthSession. This allows immediate logout and global session revocation on password change; a TTL index cleans up expired sessions.

For authenticated state-changing requests, the browser sends the signed JWT's CSRF claim in X-CSRF-Token. The server compares it with the claim after JWT verification. Mutating auth routes also require an exact allowlisted Origin. CORS uses credentials and a strict origin allowlist. Use HTTPS in production.

## Roles and privilege boundaries
- Admin: user directory and role assignment.
- Sales Manager: identity/RBAC foundation is present; team-scoped company/lead access must be enforced by those future module routes.
- Sales Representative: default public registration role; assigned-lead access is implemented with the future lead module.
- Marketing Manager: campaign permissions must be enforced by future campaign routes.

Public registration strictly accepts name, email, and password, and always creates a Sales Representative. It rejects additional fields, including role and isActive. Only Admin can change roles using the admin user API. Never authorize based on a role supplied by the browser.

## Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public; exact allowed Origin |
| POST | /api/auth/login | Public; rate limited; exact allowed Origin |
| GET | /api/auth/me | Authenticated |
| POST | /api/auth/logout | Authenticated + CSRF |
| PATCH | /api/auth/profile | Authenticated + CSRF |
| PATCH | /api/auth/password | Authenticated + CSRF |
| GET | /api/users | Admin |
| PATCH | /api/users/:id/role | Admin + CSRF |

The JWT is never returned in JSON. Login sets the HttpOnly cookie and returns safe user fields plus a CSRF token. /me restores the session after a reload. Logout deletes the current session and clears the cookie. Password change deletes all of the user's sessions and clears the current cookie.

## Request flow
1. Registration validates input and hashes the password with bcryptjs before persisting it.
2. Login is rate-limited and compares the password against the stored hash. Unknown, inactive, and mismatched accounts receive the same invalid-credential response.
3. The server creates an AuthSession and signs a short-lived JWT. The token is placed only in an HttpOnly cookie.
4. The frontend sends cookies with credentials: include and holds the CSRF token in memory (not localStorage).
5. Authentication middleware verifies signature, HS256 algorithm, issuer, audience, expiry, session record, and active user status.
6. CSRF middleware validates X-CSRF-Token on authenticated mutations.
7. Role middleware checks the role loaded from MongoDB.
8. Logout revokes the current session; password change revokes every session.

## First administrator
Public registration cannot create Admin. Register the intended administrator account, then run this one-time command from backend:

```bash
npm run promote-admin -- admin@example.com
```

This command requires a trusted operator with database credentials. It is not an API route. Protect database access and only promote a verified account.

## Environment
- JWT_SECRET: random secret with at least 32 characters; use `openssl rand -base64 48`.
- JWT_TTL_SECONDS: access/session lifetime in seconds (300–86400).
- JWT_ISSUER and JWT_AUDIENCE: expected JWT claims.
- BCRYPT_ROUNDS: bcrypt work factor (10–14; default 12).
- CLIENT_ORIGIN: comma-separated exact frontend origins.

Never commit .env files or expose server secrets through VITE_ variables.

## Tests and operational notes
Run `npm test` in backend. Use a real test MongoDB database for full registration/login/session tests. The included JWT tests cover missing, tampered, expired, wrong-issuer, wrong-audience, and wrong-algorithm credentials. Ensure test and development databases are separate.

Sales Manager team scoping and Sales Representative assigned-lead scoping must be implemented in the business modules; this phase establishes the trusted identity and role primitives, not those record models. Review proxy, cookie, domain, and TLS configuration before production deployment.
