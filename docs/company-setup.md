# Company setup

## Current behavior

- An authenticated, verified user without a company is sent to `/company/setup`.
- Creating a company makes the current user its Owner and saves it as their active
  company in the `users.activeCompanyId` field and the session.
- The dashboard route requires a valid membership in the saved active company.
- Login restores the saved active company. The backend company-switch endpoint checks
  membership before changing the saved company and session value.
- Company business email, description, and website are optional.
- Company Owners can edit the company name, business email, website, and description
  from Settings → Company settings. Other roles can view those details but cannot save
  changes. The server verifies the active-company membership and Owner role.
- Company creation creates four company-scoped role records: Owner, Admin, Manager,
  and Member. The creator receives the Owner role membership in the same transaction.
- Email invitation creation and acceptance are not implemented yet.

## Routes

Browser routes are handled by React Router:

- `/company/setup` shows the company creation form to a verified signed-in user.
- `/dashboard` shows the dashboard shell after the backend confirms active-company
  membership. A user without a company is redirected to company setup.

NestJS API routes use the global `/api` prefix:

- `GET /api/companies` lists the signed-in user's companies and active selection.
- `POST /api/companies` creates a company, its four default roles, and the Owner
  membership. The write runs in a database transaction and requires verified email.
- `PATCH /api/companies/active` switches active company after membership validation.
- `GET /api/companies/active` returns the active company fields and the current
  membership role.
- `PATCH /api/companies/active/settings` updates the four company profile fields and
  is restricted to the active company's Owner.
- `GET /api/dashboard` returns dashboard data only when active-company membership
  is valid.

## Backend flow

```text
src/main.ts
  → AppModule
  → CompaniesModule
  → CompaniesController
  → CompaniesService
  → PrismaService
```

The companies service writes the company, default role rows, owner membership, and
active company selection in one transaction. Each membership references a role from
the same company through a composite foreign key. Session `activeCompanyId` is a
convenience for the current session; API authorization checks membership in MySQL.

## Data lifecycle

- Deleting a user cascades their company membership rows.
- A company Owner cannot delete their account while they own a company because the
  owner foreign key restricts deletion. Ownership transfer must happen first.
- Company deletion behavior is still unspecified and no company-delete endpoint exists.

## Verification

- The reviewed company and role migration was applied to the local `projecthub`
  database. Prisma Client was regenerated and migration status reported up to date.
- Prisma schema validation, backend typechecking, and frontend production build passed.
- Unauthenticated requests to the company and dashboard endpoints returned `401`.
- Authenticated company creation and switching were not exercised in this verification.
