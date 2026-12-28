# Role permissions

## Implemented slice

- Settings includes a Roles & permissions screen for the company Owner.
- The screen shows the four predefined company roles and groups the current
  permission catalog into Company, Invitations, Roles, and Members.
- Selecting a role opens its permission list. The Owner role is shown as always
  enabled and cannot be changed.
- The role cards, permission counts, and non-Owner grants use illustrative frontend
  fixtures. Toggles update the local preview only and are reset when the page is left.
- `PATCH /api/companies/active/settings` is protected by the `settings.company.update`
  permission. The Owner always passes; other roles need a matching company-role grant.
- `GET /api/access/active` returns the active company, role, and effective permission
  keys in one response. Owners receive the full current permission catalog. Other roles
  receive their company's explicit grants.
- The dashboard's shared `AccessControlProvider` loads this response once. Features use
  its `can`, `canAny`, and `canAll` helpers for UI visibility. Backend guards remain the
  authorization boundary for every protected API request.

## Routes and data boundaries

- Frontend route: `/company/permissions`.
- The sidebar and page use the shared access context. The permissions preview remains
  Owner-only and uses fixture role grants.
- Permission catalog rows and role grants are kept in
  `frontend/src/features/roles/role-permissions.preview.ts`.
- `PermissionGuard` is registered once as the global `APP_GUARD` in
  `PermissionsModule`, imported by `AppModule`. It reads `RequirePermission` metadata
  from protected handlers. Endpoints without that metadata pass through. The guard
  reads the active company from `users.activeCompanyId`, then verifies company
  membership and the role grant in the database.
- `AccessContextController` exposes the single `GET /api/access/active` request used by
  the dashboard provider to load active-company details and permission keys.
- The permission catalog migration is applied locally and `prisma/seed.mjs` inserts
  the Settings catalog. No API for reading or changing role grants has been added yet.
  The permission page remains a local fixture preview, and UI visibility is not an
  authorization boundary.

## Verification

- Backend build and focused permission-guard tests passed in Docker.
- The frontend production build passed in Docker.
- German and English translation key parity and shared locale tests passed.
- Persisted role-permission editing remains unimplemented. Non-Owner API access is
  enforced only when a matching `CompanyRolePermission` row exists.
