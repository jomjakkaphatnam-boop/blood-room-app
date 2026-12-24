# BB-QMS Authentication & RBAC Foundation

This is an isolated implementation scaffold. It does not change the existing LIS or production Apps Script.

## Architecture
- Identity provider: Firebase Authentication using Google provider (Workspace and personal Gmail).
- Backend: Cloud Run + Express + Firebase Admin SDK.
- Authorization source: Firestore user registry, role assignments, permission catalogue and department scopes.
- Client: obtains Firebase ID token and sends it as Bearer token. Never trusts client-supplied role/scope.
- Firestore client access: denied by default; backend uses Admin SDK after authorization.

## Important account policy
Google sign-in authenticates identity; it does not grant QMS access. A user must be pre-provisioned or approved by a QMS administrator. Use the immutable Firebase UID as principal key. Store email as an attribute, not a primary key. For Workspace users, optionally enforce the hospital's verified email domain on the server. Personal Gmail accounts require individual staff verification and explicit approval.

## Firestore collections
- `users/{uid}`: email, emailVerified, displayName, provider, staffId, status, approvedBy, approvedAt, createdAt, updatedAt.
- `roles/{roleId}`: name, description, active.
- `permissions/{permissionId}`: code, description.
- `rolePermissions/{roleId}`: permissionCodes[].
- `userRoles/{uid}`: roleIds[], departmentScopes[], updatedBy, updatedAt.
- `loginEvents/{eventId}`: uid, occurredAt, result, provider, userAgentHash (avoid storing raw tokens).
- `auditEvents/{eventId}`: actorUid, action, entityType, entityId, occurredAt, summary.

Suggested roles: SYSTEM_ADMIN, QMS_MANAGER, QUALITY_OFFICER, SECTION_HEAD, STAFF, AUDITOR, MANAGEMENT. Use least privilege and department scopes. Separate approval/verification from record creation where practicable.

## Local setup
1. Create a dedicated Firebase project owned by the hospital.
2. Enable Firebase Authentication > Google provider. Configure authorized domains.
3. Register the web app and set its Firebase public config in the frontend environment (these values are not service-account secrets).
4. Create Firestore in a region approved by the hospital.
5. Deploy this service to Cloud Run with a dedicated service account and Application Default Credentials. Do not commit service-account keys.
6. Set `CORS_ORIGINS` to the exact production web-app origins.
7. Create the initial SYSTEM_ADMIN user record through a controlled, audited bootstrap process; do not make first-login users administrators.
8. Test with separate Workspace and Gmail accounts, including pending, suspended and revoked accounts.
9. Complete hospital security/privacy review, backup/restore, audit review and UAT before production.

## API
- `GET /health`: service health only.
- `GET /api/me`: verified identity, approved profile, roles and effective permissions.
- `POST /api/admin/users/:uid/approve`: SYSTEM_ADMIN only; approves an existing pending user.
- `POST /api/admin/users/:uid/roles`: SYSTEM_ADMIN only; replaces assigned roles/scopes after validation.

No generic spreadsheet CRUD endpoint is exposed. Implement domain-specific QMS endpoints with explicit permission and scope checks.

## Deployment notes
See `.env.example` and `src/server.js`. Firestore rules deny all browser access; the Cloud Run service accesses Firestore via Admin SDK. This scaffold is not a validated clinical/production release.
