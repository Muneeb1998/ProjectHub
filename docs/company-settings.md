# Company settings

## Scope

The Company settings screen edits the same profile fields collected during company
creation: company name, business email, website, and description. No additional
company fields are introduced in this feature.

The Owner can always view and edit the current values. Other roles need
`settings.company.view` to read the details and the separate
`settings.company.update` permission to save changes. The API guard verifies the
signed-in user, active-company membership, and matching role grant before each
protected handler runs.

## UI

- The dashboard sidebar can be expanded or collapsed. Its state is saved in browser
  local storage.
- Settings appears below Dashboard and expands to the Company settings page.
- The ProjectHub mark is used as the browser favicon.
- Company settings use the existing localized labels, shared form controls, and theme
  tokens.
- Company settings API calls and the writable-field mapping are centralized in
  `frontend/src/components/companies/api/settings.ts`.
- `frontend/src/pages/company/settings.tsx` is the route screen for editing those
  company details inside the shared dashboard layout.

## API

- `GET /api/access/active` returns the current role and effective permission keys for
  the active company. It does not expose company profile fields.
- `GET /api/companies/active/settings` returns the active company profile fields and
  requires `settings.company.view`.
- `PATCH /api/companies/active/settings` requires `settings.company.update`, then
  validates and updates the four profile fields.
- The company settings API sends only `name`, `businessEmail`, `website`, and
  `description` on update. The response's company `id` is not included in the update
  payload.
- Requests use the existing session and CSRF protections. The globally registered
  permission guard reads `activeCompanyId` from the user record and verifies
  membership and the role grant in the database. The service rechecks membership for
  the write.
- The dashboard route layout loads `GET /api/access/active` once into the shared
  `AccessControlProvider`. The sidebar and route reuse its permission list. The company
  settings form loads profile fields only from its permission-protected GET endpoint.

## Verification

- Frontend production build passed inside the Docker frontend container.
- Backend build and permission-guard tests passed in Docker.
- Authenticated settings reads and writes have not yet been manually exercised.
