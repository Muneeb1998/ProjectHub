# Company settings

## Scope

The Company settings screen edits the same profile fields collected during company
creation: company name, business email, website, and description. No additional
company fields are introduced in this feature.

Company members can view the current values. Only the Owner can edit and save them.
The backend checks active-company membership and the Owner role for every update.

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

- `GET /api/companies/active` returns the active company profile and current role.
- `PATCH /api/companies/active/settings` validates and updates the four profile fields.
- The centralized frontend API module maps the read response to editable fields and
  sends only `name`, `businessEmail`, `website`, and `description`. The response's
  company `id` is not included in the update payload.
- Requests use the existing session and CSRF protections. The selected company is read
  from the signed-in user's saved active company, then checked against membership.

## Verification

- Frontend production build passed inside the Docker frontend container.
- Backend TypeScript typecheck passed.
- Authenticated settings reads and writes have not yet been manually exercised.
