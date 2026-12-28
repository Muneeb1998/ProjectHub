# Company settings

## Scope

The Company settings screen edits the same profile fields collected during company
creation: company name, business email, website, and description. No additional
company fields are introduced in this feature.

Company members can view the current values. The Owner can always edit and save them.
Other roles can edit them only when their company role has the
`settings.company.update` permission. The API guard verifies the signed-in user,
active-company membership, and role grant before the update handler runs.

## UI

- The dashboard sidebar can be expanded or collapsed. Its state is saved in browser
  local storage.
- Settings appears below Dashboard and expands to the Company settings page.
- The ProjectHub mark is used as the browser favicon.
- Company settings use the existing localized labels, shared form controls, and theme
  tokens.
- Company settings API calls and the writable-field mapping are centralized in
  `frontend/src/features/companies/company-settings.api.ts`.

## API

- `GET /api/access/active` returns the active company profile, current role, and
  effective permission keys for the active company. The shared access context exposes
  permission-check helpers to frontend features.
- `PATCH /api/companies/active/settings` requires `settings.company.update`, then
  validates and updates the four profile fields.
- The access-context API maps the active-company response to UI fields. The company
  settings API sends only `name`, `businessEmail`, `website`, and `description`. The
  response's company `id` is not included in the update payload.
- Requests use the existing session and CSRF protections. The globally registered
  permission guard reads `activeCompanyId` from the user record and verifies
  membership and the role grant in the database. The service rechecks membership for
  the write.
- The dashboard route layout loads `GET /api/access/active` once into the shared
  `AccessControlProvider`. The sidebar, company settings form, and role-permissions
  preview reuse that response instead of issuing separate permission requests.

## Verification

- Frontend production build passed inside the Docker frontend container.
- Backend build and permission-guard tests passed in Docker.
- Authenticated settings reads and writes have not yet been manually exercised.
