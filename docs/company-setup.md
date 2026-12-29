# Company setup

## Current behavior

- An authenticated, verified user without a company is sent to `/company/setup`.
- Creating a company makes the current user its Owner and saves it as their active
  company in the `users.activeCompanyId` field.
- The dashboard route requires a valid membership in the saved active company.
- Login restores the saved active company. The backend company-switch endpoint checks
  membership before changing the saved company.
- Company business email, description, and website are optional.
- Company Owners can view and edit the company name, business email, website, and
  description from Settings → Company. Other roles need `settings.company.view` to
  read these details and the separate `settings.company.update` grant to save changes.
- Company creation creates four company-scoped role records: Owner, Admin, Manager,
  and Member. The creator receives the Owner role membership in the same transaction.
- After email verification, a user with no existing company membership automatically
  joins the oldest unexpired, unrevoked invitation matching their verified email.
  The new membership and active-company selection are saved transactionally.
- A verified user without a company or matching invitation is sent to company setup.

## Routes

Browser routes are handled by React Router:

- `/company/setup` shows the company creation form to a verified signed-in user.
- `/dashboard` shows the dashboard shell after the backend confirms active-company
  membership. A user without a company is redirected to company setup.
- Opening `/verify-email/:token` verifies the user and, when a valid invitation matches
  their email, joins that company. The frontend refreshes company state and redirects
  the user to the dashboard.

NestJS API routes use the global `/api` prefix:

- `GET /api/companies` lists the signed-in user's companies and active selection.
- `POST /api/companies` creates a company, its four default roles, and the Owner
  membership. The write runs in a database transaction and requires verified email.
- `PATCH /api/companies/active` switches active company after membership validation.
- `GET /api/access/active` returns the active company, membership role, and effective
  permission keys for the shared frontend access-control context.
- `GET /api/companies/active/settings` reads company profile fields and requires
  `settings.company.view` for the active company.
- `PATCH /api/companies/active/settings` updates the four company profile fields and
  requires `settings.company.update` for the active company. Owners always have it.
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
the same company through a composite foreign key. `users.activeCompanyId` is the
source of truth for the active company. The session stores the user ID, while API
authorization loads the active company from MySQL and verifies membership.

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
