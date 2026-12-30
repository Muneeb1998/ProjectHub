# Company invitations

## Current behavior

- The Settings sidebar contains an Invitations link to `/company/invitations`.
- The route uses the existing signed-in, verified-user guard and dashboard shell.
- The page loads unaccepted and unrevoked invitations for the active company from the
  database. It displays each invited email, role, and pending or expired status.
- Loading, empty, and retryable API failure states are provided. Successful invitation
  create, resend, and revoke actions display a shared success toast.
- The shared email-and-role form creates a persisted invitation and sends its email
  through the configured mail transport. The list reloads after creation.
- Viewing, creating, resending, and revoking invitations each require their own role
  permission.
- Resend and revoke actions are shown only when the current company role has the
  corresponding permission. Resending rotates the token and renews the seven-day
  expiry. Revoking asks for confirmation, marks the invitation revoked, removes it
  from the active list, and displays a success toast.
- Opening `/accept-invitation/:token` accepts the invitation only for a signed-in,
  verified account with the same email address. A mismatch shows an unauthorized page
  with a Back to home button.
- Signed-out users go to login with the invitation URL preserved. Login and register
  links preserve it so a matching verified account can finish acceptance.
- A newly registered user can also join through email verification when the verified
  email matches an unexpired, unrevoked invitation.
- Invalid, expired, revoked, or already accepted invitation links show an unavailable
  state.

## Routes

- Browser route: `/company/invitations`
- The route screen is `frontend/src/pages/company/invitations.tsx` and uses the shared
  dashboard layout.
- Browser route: `/accept-invitation/:token`
- `GET /api/companies/active/invitations` returns unaccepted, unrevoked invitations
  for the active company and requires `settings.invitations.view`.
- `POST /api/companies/active/invitations` creates and emails an invitation from the
  Invitations or Members page and requires `settings.invitations.create`.
- `POST /api/companies/active/invitations/:id/resend` rotates the token, extends the
  expiry by seven days, and emails a replacement link. It requires
  `settings.invitations.resend` and scopes the invitation to the active company.
- `POST /api/companies/active/invitations/:id/revoke` revokes an unaccepted invitation.
  It requires `settings.invitations.revoke` and scopes the invitation to the active
  company.
- `POST /api/companies/invitations/accept` accepts a token for the signed-in verified
  user whose email matches the invitation. The token is validated and hashed server-side.
- `POST /api/auth/verify-email` verifies the account and accepts a matching valid
  invitation during the same database transaction.

## Verification

- German and English labels are in `lang/locales/de.json` and `lang/locales/en.json`.
- Revocation uses the shared confirmation dialog. Cancellation leaves the invitation
  unchanged. API action failures use the shared error toast.
- Roles are required and blank by default. An authorized Admin may invite an Admin.
- The reviewed `company_invitations` migration has been applied to the local database,
  and Prisma Client has been generated.
- Existing tests cover create-permission metadata, role validation, hashed token
  persistence, expiry calculation, and localized email content. A live Mailpit send
  was not used to avoid writing a test invitation into the development database.
- Acceptance UI and the registration-verification path compile.
