# ProjectHub

A multi-company project-management application for private projects, tasks, and collaboration.
React/TypeScript frontend with shadcn/ui and Tailwind CSS, backed by NestJS,
Prisma 7, and MySQL 8.4. See [SPEC.md](SPEC.md) for release scope.

## Product scope

- One account can belong to multiple companies, with company switching.
- Any registered user can create a company and becomes its owner.
- Existing companies accept members through email invitations only.
- Initial roles: Owner, Admin, Manager, Member.
- Owners have full company access; only owners transfer ownership or delete companies.
- Admins manage company invitations and their assigned projects; non-Owners cannot
  access unassigned projects.
- Managers create projects and manage their designated project, membership, and tasks.
- Each project has one Manager.
- Members see tasks in their projects, comment, create self-assigned tasks, and
  update their assigned tasks, including marking them Done.
- One assignee per task; reassignment and deletion require management permissions.
- Fixed statuses: To Do, In Progress, In Review, Done.
- In-app and email notifications for assignments and comment mentions.
- Email invitations and password resets.
- Attachments, custom roles, tag-based permissions, custom statuses, and AI/MCP
  features are future enhancements.
- Features are delivered incrementally: frontend fixtures, backend implementation,
  integration, and verification.

These features describe the target MVP; implementation is in progress. See
[SPEC.md](SPEC.md) for requirements, permissions, milestones, and acceptance criteria.

## Current backend foundation

- `src/main.ts`: Nest bootstrap, shutdown hooks, and port 3000.
- `src/app.module.ts`: root module and Prisma registration.
- `src/app.controller.ts`: `GET /api` returns application status.
- `src/auth/`: authentication, validated DTOs, session storage, and mail delivery.
- `src/companies/`: company creation, membership listing, active-company switching,
  and permission-protected invitation creation with local email delivery.
- `src/dashboard/`: authenticated dashboard API and company-membership check.
- `frontend/`: Vite, React Router, shadcn/ui primitives, Tailwind themes, and translations.
- `src/prisma/`: shared database adapter and injectable Prisma service.
- `src/scripts/check-db.ts`: database connectivity check.
- `prisma/`: current models and database migration history.
- `docs/`: implemented feature behavior and API flow notes.
- `docker/`: all Docker configuration and environment templates.

Database evolution is managed through versioned Prisma migrations. Existing data
and applied migration history are preserved. The legacy Post model will be retired
when the project/task schema is introduced.

## Local development

Docker Desktop must be running and able to share this project directory.
On a fresh checkout, create `docker/.env` and `docker/app.env` using the examples,
with matching application database credentials.

From the project root, on first setup:

```bash
docker compose -f docker/compose.yaml build app
docker compose -f docker/compose.yaml run --rm --no-deps app sh -c 'npm ci && npm run db:generate'
docker compose -f docker/compose.yaml run --rm --no-deps -w /app/frontend app npm ci
docker compose -f docker/compose.yaml up -d --wait mysql mailpit
docker compose -f docker/compose.yaml run --rm --no-deps app npx prisma migrate deploy
docker compose -f docker/compose.yaml up -d --wait
```

For subsequent starts:

```bash
docker compose -f docker/compose.yaml up -d --wait
```

Frontend: http://localhost:5173. API: http://localhost:3000/api.
Mailpit inbox: http://localhost:8025. MySQL on your Mac: `127.0.0.1:3308`.
Inside Docker, use `mysql:3306`. Credentials are in `docker/app.env`.
The named MySQL volume persists across ordinary `docker compose down`.

New installations use `projecthub` and `projecthub_shadow` as database names.
Existing installations retain the database names in their local environment files.
Updating environment templates does not rename existing MySQL databases; changing
an existing database requires a separate data migration and connection update.

Source and node_modules are bind-mounted at `/app`. Install dependencies through
Docker, one install at a time. Nest watch mode recompiles and restarts the server
when source files are saved. The image includes `procps`, needed for Nest to stop
old child processes during reload. Dockerfile edits require rebuilding;
environment changes require recreating the app container.

```bash
docker compose -f docker/compose.yaml logs -f app
docker compose -f docker/compose.yaml exec app npm run typecheck
docker compose -f docker/compose.yaml exec app npm run build
docker compose -f docker/compose.yaml exec app npm run db:check
```

When already inside `docker/`, omit `-f docker/compose.yaml` from commands.
Keep credentials out of Git; generated `dist/`, `node_modules/`, and `work/` are ignored.

## Database migrations

Review schema changes and generated SQL before applying migrations. Do not edit
already-applied migration files. The development shadow database is separate
from the application database; `docker/mysql/init/01-shadow.sql` initializes it
on fresh MySQL volumes.

```bash
docker compose -f docker/compose.yaml exec app npx prisma migrate dev --name describe_change
docker compose -f docker/compose.yaml exec app npm run db:generate
```

Use `prisma migrate deploy` to apply existing migration files.

## Authentication

Register at `/register` with first name, last name, email, and password. Open the
verification button in Mailpit; `/verify-email/:token` verifies automatically.
Account emails contain branded German/English HTML and a plain-text alternative.
Existing query-string verification links remain supported until expiry. Sign in at `/login`. Password reset and verification resend are supported.
German is the default language; appearance follows device preferences. Authenticated
users can save language/appearance from the post-login account screen.
The project board in the authentication layout is an illustrative preview.
Company creation and invitation creation are available; project and task management
are still in progress.

Passwords use Argon2id (12–128 characters); existing scrypt accounts upgrade when
successfully authenticated. Sessions persist in MySQL with an eight-hour expiry.
Cookies are HttpOnly and SameSite=Lax, with Secure enabled in production. Mutating
requests require a session-bound CSRF header and pass origin validation. Verification
links expire after 24 hours; reset links expire after one hour and revoke user
sessions after use. Authentication endpoints have request limits.

Set a random `SESSION_SECRET` of at least 32 characters in `docker/app.env`.
`FRONTEND_URL` must match the browser origin. SMTP settings target Mailpit locally.
Local mail is synchronous with bounded connection/socket timeouts; queued production
retries and production Docker/HTTPS configuration remain pending. A production
reverse proxy must preserve the correct origin and configure trusted forwarding
before Secure sessions are enabled. No production deployment is included yet.

Authentication API endpoints (under `/api/auth`):

| Method | Path                   | Purpose                                          |
| ------ | ---------------------- | ------------------------------------------------ |
| GET    | `/csrf`                | Create a session-bound CSRF token                |
| POST   | `/register`            | Create account, send verification, start session |
| POST   | `/login`               | Authenticate and rotate session                  |
| GET    | `/me`                  | Read authenticated account fields                |
| POST   | `/logout`              | Destroy session                                  |
| POST   | `/verify-email`        | Consume a verification token                     |
| POST   | `/resend-verification` | Send a new link for current account              |
| POST   | `/forgot-password`     | Request reset; generic response                  |
| POST   | `/reset-password`      | Consume reset token and change password          |
| PATCH  | `/preferences`         | Persist language and theme                       |

Company endpoints (under `/api/companies`):

| Method | Path                             | Purpose                                                                |
| ------ | -------------------------------- | ---------------------------------------------------------------------- |
| GET    | `/active/members`                | List active-company members; requires `settings.members.view`          |
| GET    | `/active/settings`               | Read company details; requires `settings.company.view`                 |
| PATCH  | `/active/settings`               | Update company details; requires `settings.company.update`             |
| GET    | `/active/invitations`            | List invitations; requires `settings.invitations.view`                 |
| POST   | `/active/invitations`            | Create and email an invitation; requires `settings.invitations.create` |
| POST   | `/active/invitations/:id/resend` | Resend an invitation; requires `settings.invitations.resend`           |
| POST   | `/active/invitations/:id/revoke` | Revoke an invitation; requires `settings.invitations.revoke`           |

Access endpoints (under `/api/access`):

| Method | Path                         | Purpose                                     |
| ------ | ---------------------------- | ------------------------------------------- |
| GET    | `/active`                    | Read current role and effective permissions |
| GET    | `/role-permissions`          | Read active-company role grants, Owner only |
| PATCH  | `/role-permissions/:roleKey` | Save a fixed role's grants, Owner only      |

`POST /api/companies/invitations/accept` accepts a matching invitation token.

## Verification

```bash
docker compose -f docker/compose.yaml exec app npm run typecheck
docker compose -f docker/compose.yaml exec app npm run build
docker compose -f docker/compose.yaml exec frontend npm run build
```

Authentication integration tests require `projecthub_auth_test`, an isolated database
on the local MySQL service with access granted to the application user. Never use
the application database for these tests. Mailpit must be running. Test accounts
are uniquely named and removed after execution.

```bash
docker compose -f docker/compose.yaml run --rm --no-deps -e DATABASE_NAME=projecthub_auth_test app sh -c 'export DATABASE_URL="${DATABASE_URL%/*}/projecthub_auth_test"; npx prisma migrate deploy && npm run test:auth'
```

Tests cover CSRF/origin denial, invalid input, session rotation/cookies, account
persistence, token expiry/replay, preference storage, reset/session invalidation,
logout, and login rate limiting.

## Debugging API errors

A `500` means an unexpected server-side failure; inspect backend logs rather than
adding client-side workarounds. The response includes a `requestId` (also supplied
as `X-Request-Id`) for correlation. Authentication forms display this reference for
server errors. Error logs include safe diagnostic metadata and code locations,
not submitted credentials or raw Prisma query values.

From the `docker/` directory:

```bash
docker compose logs -f --tail=100 app
docker compose exec app npm run typecheck
```

Reproduce the request in the browser's Network panel and match its reference to the
server log. A 400 indicates validation failure, 401 invalid/missing authentication,
403 rejected access/CSRF, and 429 rate limiting. These expected responses retain
their proper status codes.

After adding Prisma fields, keep all three layers synchronized: the schema,
MySQL migrations, and generated Prisma Client. Review/apply the new migration,
then run `npm run db:generate` inside the app container before exercising the new
code. If logs still show stale Prisma fields, ensure the running Node process has
reloaded after generation. Do not edit generated files or suppress the type error.

Formatting conventions are in `.prettierrc.json`. Use `npm run format` to format
source and `npm run format:check` to verify it. Formatting does not replace tests.
