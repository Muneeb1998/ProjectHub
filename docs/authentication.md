# Authentication feedback

## Email verification routes

- The signed-in verification-pending screen is `/verify-email`.
- Opening `/verify-email` with an already verified account redirects to `/dashboard`.
- The shared access-control provider sends users without an active company to
  `/company/setup` before private app screens render.
- Verification emails link to `/verify-email/:token`, which verifies the address
  automatically and then directs the user to the appropriate company setup or dashboard.
- When the verified email matches an active company invitation and the user has no
  existing company membership, verification accepts the oldest matching invitation,
  creates the membership, and saves that company as active in the same transaction.
- The verification route refreshes the signed-in user and company list after success.
  The new active company sends the user to `/dashboard`; without a company or matching
  invitation, the user goes to `/company/setup`.

## Implemented behavior

- Invalid credentials on the login form appear in a localized, dismissible toast with
  entrance and exit motion. The animation respects reduced-motion preferences.
- The login form remains on `/login` after invalid credentials. This expected `401`
  response does not trigger the expired-session redirect.
- A `401` from another protected API request signals the app to clear its local signed-in
  user state. The route guard then redirects private routes to `/login`.
- Field validation and non-authentication request errors continue to use their existing
  inline form feedback.

## Main files

- `frontend/src/lib/api.ts` separates public authentication `401` responses from
  unauthorized protected API responses and exports `getApiErrorCode()` to map API
  failures to their message key or the shared `networkError` fallback.
- `frontend/src/App.tsx` listens for the expired-session signal and clears the user.
- `frontend/src/routes/app-routes.tsx` redirects private routes when no user is signed in.
- `frontend/src/components/ui/toast-provider.tsx` provides the shared accessible toast.
- `frontend/src/components/auth/auth-form.tsx` sends invalid-credential feedback to the toast.
- `lang/locales/de.json` and `lang/locales/en.json` contain localized toast text.

## Verification

- Frontend typecheck and production build passed in Docker.
- A dummy invalid-credential login attempt displayed the localized error toast and kept
  the browser on `/login`.
- Opening `/company/settings` without an authenticated session redirected to `/login`.
- The central expired-session event is implemented and compiled. An API `401` arriving
  while an already-authenticated page is open has not yet been manually simulated.

## Backend session user access

Protected controller handlers obtain the authenticated user ID through the shared
`@CurrentUserId()` parameter decorator in `src/decorators/current-user-id.decorator.ts`.
The decorator and `PermissionGuard` both call `getSessionUserId()` from that file, so
the session lookup and missing-session response are defined once. The helper returns
the existing `auth.sessionExpired` 401 when no user is signed in. Public handlers such
as login, registration, CSRF, and token-based email verification do not use the
decorator. Company membership and permission checks remain in the permission guard.
