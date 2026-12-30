# Role permissions

## Implemented behavior

- The actual Company Owner is identified by `companies.ownerId` and always has full
  company access. This owner identity is separate from the `OWNER` role key.
- The Company Owner can view and update grants for all four fixed roles, including
  `OWNER`. Those role grants apply to members assigned that role. Changing the
  `OWNER` role grants never reduces the actual company's owner's access.
- Grants are stored per company in `company_role_permissions`. Changing a role in
  one company does not change that role in another company.
- The role screen loads persisted grants, shows a loading state, and saves the
  selected role's complete permission set. Unsaved changes can be discarded, and a
  successful save is confirmed through the shared success toast.
- `/api/access/active` returns the full catalog for the actual company owner. Other
  members, including members assigned the `OWNER` role, receive their company's
  stored role grants.
- `settings.company.view` and `settings.company.update` are separate permissions.
  Company profile fields are read from a view-protected endpoint.
- Settings navigation checks the shared access context. The backend guard independently
  verifies grants on every protected request.
- API errors preserve specific backend message keys. Standard `401 Unauthorized`
  responses show the session-expired sign-in message, while standard `403 Forbidden`
  responses show a localized permission-denied toast. Backend-specific errors, such as
  invitation email mismatch, keep their own message.

## Routes and authorization

- Frontend route: `/company/permissions`.
- `GET /api/access/active` returns the current role and effective permission keys.
- `GET /api/access/role-permissions` returns the active company's role grants.
- `PATCH /api/access/role-permissions/:roleKey` replaces a role's grant set. All
  four fixed roles can be edited. The request validates every
  permission key and updates grants transactionally.
- Both role-permission endpoints require `settings.roles.view` at the global guard
  and additionally verify that the caller matches the active company's `ownerId`.
- `GET /api/companies/active/settings` requires `settings.company.view`.
- `PATCH /api/companies/active/settings` requires `settings.company.update`.

`PermissionGuard` is registered once as the global `APP_GUARD` in `PermissionsModule`.
It gets the authenticated user ID through `getSessionUserId()`, the shared session
extractor also used by `@CurrentUserId()` in controllers. It reads the active company
from `users.activeCompanyId`, verifies membership, and checks whether the authenticated
user is the active company's actual owner. If not, it checks the current role's stored
permission grant. The role-management service also restricts grant changes to the
actual company owner.

## Verification

- `prisma/seed.mjs` inserts the fixed permission catalog, including company view.
- Backend typecheck/build, focused guard and role-grant tests, locale tests, frontend
  typecheck, and Docker frontend build passed.
- Permission changes take effect for an already-open member session after its access
  context is refreshed, such as by reloading the page. Real-time updates are deferred.
- API error mapping distinguishes `401` from `403` and preserves specific server error
  codes for localized frontend feedback.
