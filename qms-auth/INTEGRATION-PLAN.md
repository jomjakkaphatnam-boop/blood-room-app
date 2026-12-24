# BB-QMS integration plan

## Verified deployment topology

- GitHub Pages: https://jomjakkaphatnam-boop.github.io/blood-room-app/
- Apps Script Web App: the supplied /exec deployment URL.
- The current GitHub Pages `index.html` is a thin iframe wrapper. It loads `config.js` and embeds `window.APP_URL`.
- The actual application UI and server-side functions are in the container-bound Google Apps Script project, not in the GitHub Pages repository.
- The Apps Script editor currently shows `Code.gs`, `Index.html`, `Extras.gs`, `QcExport.gs`, `Templates.gs`, `Production.gs`, and `Widget.gs`.
- The visible `Code.gs` currently declares `const ENFORCE_USERS = false`. Do not switch this on without reviewing all existing user flows and deployment execution settings.

## Firebase project

- Project ID: `blood-bank-qms-production`
- Web app ID: `1:200678218883:web:2a17e2dbbb5f29625f4fb6`
- Google sign-in provider was visually verified as Enabled in Firebase Authentication.
- Do not commit Firebase service-account credentials, private keys, OAuth client secrets, or user tokens to this repository.
- Firebase web config is client configuration, but should be restricted with authorized domains and API key restrictions.

## Required implementation approach

1. Keep GitHub Pages as the existing PWA wrapper. Do not move the login UI into the wrapper because the real application is rendered inside the Apps Script iframe.
2. Add QMS navigation and UI in the Apps Script `Index.html` and QMS server functions in new Apps Script files, after reviewing the complete current project source.
3. Keep QMS data in a separate spreadsheet/database. Never write QMS data into the LIS/operations spreadsheet.
4. Verify Firebase ID tokens on the server before any privileged QMS action. Never trust a role, email, department, or user ID supplied by the browser.
5. Store authorization state in a server-controlled QMS user registry. Default new users to PENDING. Admin approval is required before ACTIVE.
6. Use immutable Google subject (`sub`) as the external identity key; email is a contact attribute, not the primary identity key.
7. Enforce both role permissions and department/data scope on every server endpoint.
8. Record login, approval, role changes, document approvals, and other security-relevant events in append-only audit records.
9. Do not expose the QMS spreadsheet to browser clients. All reads/writes must pass through server-side authorization.
10. Deploy to a test deployment first; do not replace the production deployment until regression tests pass.

## Important Apps Script/Firebase integration constraint

The current Apps Script project must be inspected in full before implementation. Apps Script HTML Service and cross-origin iframe constraints mean the client login flow and token hand-off must be tested in the actual embedded app. The server must verify Firebase ID tokens with a supported verification flow; decoding a JWT without signature verification is not authentication.

## Acceptance tests

- Workspace and personal Gmail sign-in both work.
- Unregistered users remain PENDING and cannot access QMS data.
- SUSPENDED/REVOKED users are denied on every endpoint.
- Staff cannot assign roles or change their own scope.
- Cross-department access is denied unless explicitly granted.
- Auditors have read-only access.
- Existing donation, LIS, production, QC, stock, roster, and widget workflows still work.
- QMS writes only to the dedicated QMS data store.
