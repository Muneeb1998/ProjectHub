# Company members

## Current behavior

- The Settings sidebar contains a Members link to `/company/members`.
- The route uses the existing signed-in, verified-user guard and dashboard shell.
- The page loads the active company's members from the database, showing each member's
  name, email address, and predefined role. A skeleton list is shown during loading.
- The frontend route and backend endpoint both require `settings.members.view`. The
  backend scopes the query to the verified active company and returns only the fields
  used by the page.
- Add member opens a shared email-and-role form. The role is required and blank by
  default. Submission creates a seven-day company invitation and sends its link through
  the configured mail transport. The member appears in this list after accepting.
- The invitation form requires `settings.invitations.create`; the backend applies the
  same permission and rate-limits submissions. An authorized Admin may invite an Admin.
- Duplicate pending invitations and existing company members are rejected. Invitation
  tokens are stored as SHA-256 hashes and are never included in the API response.

## Routes

- Browser route: `/company/members`
- `GET /api/companies/active/members` returns active-company members.
- `POST /api/companies/active/invitations` creates an invitation for an email and
  predefined role. The request body is `{ "email": "person@example.com", "role": "MEMBER" }`.

## Verification

- German and English labels are in `lang/locales/de.json` and `lang/locales/en.json`.
- The email-and-role form is shared with the Invitations page. The Members page submits
  invitations through the backend. The Invitations page list, invitation acceptance,
  resend, and revoke flows remain unimplemented.
- German and English loading labels are provided.
- The active-company member endpoint and permission metadata are covered by the focused
  backend permission test suite. The live browser page was checked against local data.
