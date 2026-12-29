# ProjectHub — Repository Instructions

## Scope and source of truth

These instructions apply throughout this repository. Read `SPEC.md` before
changing product behavior and `README.md` for setup. Inspect the relevant source,
configuration, and package scripts before implementing a change.

- `SPEC.md` defines requirements, permissions, milestones, and acceptance criteria.
- Treat entries labelled **proposed default** as unconfirmed product decisions.
  Resolve material behavior or permission ambiguities before dependent implementation;
  continue independent work when possible. Routine implementation details can use
  existing conventions and engineering judgment.
- Keep requirements distinct from implemented capabilities in documentation.
- Update the specification when an authorized scope or permission change supersedes it.
- Do not add deferred features implicitly. AI/MCP, custom roles/tag permissions,
  real-time updates, task attachments, and Super Admin are outside MVP scope.

## Feature workflow

Deliver vertical feature increments in the specification's milestone order:

1. Implement the frontend with representative fixtures and explicit mock boundaries.
2. Implement backend contracts, validation, authorization, and persistence.
3. Replace mock integrations with the real API.
4. Verify behavior, permissions, failure states, and the relevant acceptance criteria.

For every feature increment, create or update `docs/<featureName>.md`, replacing
`<featureName>` with the feature's concise kebab-case name. Document implemented
behavior, relevant frontend and API routes, module/controller flow, and verification.
Keep proposed requirements in `SPEC.md` distinct from what the feature document says
is implemented.

Start with account and company setup. Complete the requested feature slice before
expanding scope. Do not silently build subsequent milestones or replace fixture
behavior with misleading claims of persistence or authentication.

## Architecture and conventions

- Backend: NestJS, TypeScript, Prisma, MySQL. Keep strict TypeScript checking.
- Group domain code in Nest modules. Controllers handle HTTP mapping, DTOs validate
  inputs, services implement use cases, and guards/policies enforce authorization.
- Reuse injectable providers. Database connection settings belong in
  `src/prisma/connection.mjs`; Nest code uses `PrismaService` from `PrismaModule`.
  Standalone scripts reuse the shared adapter and close their own client afterward.
- Use explicit response fields/DTOs rather than serializing database records wholesale.
- Preserve ESM/NodeNext conventions, including `.js` extensions in TypeScript imports
  and `.mjs` for existing JavaScript modules. Do not add `any` to bypass type errors.
- Follow sibling-file conventions and reuse existing components before adding abstractions.
- Frontend: React with TypeScript, shadcn/ui, and Tailwind CSS. Use TanStack Table
  for task-list sorting, filtering, and pagination. Inspect the repository before
  scaffolding. The frontend lives in `frontend/` and uses Vite and React Router.
- Avoid introducing dependencies or infrastructure without a concrete feature need.
  Maintain the lockfile with package changes; avoid unrelated upgrades.
- All Docker-specific files remain under `docker/`; keep source and Prisma code
  outside that folder. Do not edit generated `dist/` or `node_modules/` files.

## Tenancy and permission invariants

Use the full permission matrix in `SPEC.md`; the following constraints are mandatory:

- One user may have different roles in multiple companies. A company ID supplied by
  the client is never proof of access. Derive and verify membership on the server.
- Owner privileges are confined to that company. All non-Owners, including Admins,
  access only assigned projects. Do not assume Admin means company-wide project access.
- Authorize every resource read/write, list, search, count, notification link,
  activity-history request, and Trash action. UI visibility is not an access boundary.
- Validate that project members and task assignees belong to the same company and
  project. Never trust arbitrary assignee IDs or company/project IDs in request bodies.
- Each project has one designated Manager. Manager replacement follows the
  specification; do not broaden company-role Manager privileges to unassigned projects.
- Members create self-assigned tasks. After creation they can change status only
  on their assigned tasks and comment; they cannot reassign, edit other task fields,
  or delete tasks. Status updates may include Done.
- Removing membership revokes access and unassigns affected tasks transactionally;
  notify the designated project Manager through the required channels.
- Only Owner grants/revokes the separate Trash permissions. Grants never widen
  project access. Check View, Restore, and Permanent Delete independently.
- Authentication uses email/password with verification before company creation/joining.
  Do not implement unconfirmed role-assignment or company-deletion rules by guessing.

## Data integrity and lifecycle

- Use UUIDs consistently and enforce foreign keys, uniqueness, and tenant-aware
  relationship constraints where appropriate. Index access patterns deliberately.
- Change schema through new migrations. Never modify/delete applied migration history.
- Review generated SQL before applying it. Generate Prisma Client after model changes.
- Do not reset databases, remove volumes, or discard records as an incidental fix.
  Data-destructive work must be explicitly within the authorized task scope.
- The local application database is `projecthub`; the separate development shadow
  database is `projecthub_shadow`. Never point the shadow URL at application data.
- Preserve legacy data until a deliberate migration retires the Post model/table.
- Use transactions for multi-record invariants. Coordinate notifications/audit events
  with successful writes; retries must not duplicate user-facing effects.
- Projects/tasks move to Trash before permanent deletion. Enforce fourteen-day
  expiry through scheduled backend processing, with authorization for manual actions.
- Preserve descendants while a project is trashed and follow the specification's
  restoration/purge rules. Previously independent task deletion remains distinct.
- Comment editing is author-only within five minutes of creation, using server time.
  Store revisions internally; ordinary responses do not expose revision history.
- Deleted comments show a localized tombstone and retain internal history. Do not
  expose deleted text through API payloads, notifications, or activity descriptions.
- Purges retain only approved minimal audit metadata, not copies of purged content.

## Frontend, localization, and time

- Use shadcn/ui as the reusable component foundation and Tailwind CSS for styling.
  Keep shared primitives in the frontend's `components/ui/` directory; compose them
  into feature components rather than duplicating controls or introducing another UI kit.
- Prefer Tailwind utility classes for component layout, spacing, responsive behavior,
  and interaction states. Do not add feature-specific selectors to `frontend/src/index.css`
  when the styling can be expressed with Tailwind. Reserve that stylesheet for resets,
  theme tokens, keyframes, and genuinely global rules.
- Use shared semantic theme tokens for backgrounds, text, borders, and interaction
  states so light/dark styling stays consistent. Avoid scattered hardcoded colors.
- Preserve accessible component behavior when customizing shadcn/ui. Verify focus,
  keyboard interaction, labels, and validation messages in the composed screens.
- Configure TanStack Table with API-backed filtering/sorting/pagination when data
  comes from paginated endpoints; do not filter only the currently loaded page.
- Support responsive desktop/mobile layouts, keyboard operation, visible focus,
  accessible labels, and usable light/dark contrast.
- Include loading, empty, validation-error, forbidden, and expired-session states.
- German is the default; English is supported. Use translation resources for UI,
  validation messages, notifications, and email templates. Do not translate user content.
- Theme initially follows device settings; persist explicit theme/language preferences.
- Use `Europe/Berlin`, including daylight-saving changes, throughout the MVP.
  Store event timestamps in UTC and render using the application timezone.
- Distinguish date-only deadlines from timed deadlines. Date-only overdue starts at
  the next Berlin calendar day; do not add a fixed 24 hours across DST transitions.
- Company switching must scope and invalidate relevant cached data to prevent leaks.
- Updates are refresh-based; do not add WebSockets or real-time infrastructure.

## Security and email

- Validate write and query DTOs; explicitly allow writable fields and reject invalid
  input. Perform permission checks before exposing or mutating protected resources.
- Use established password-hashing libraries and secure, expiring, single-use token
  flows. Never return hashes, tokens, credentials, or deleted comment bodies.
- Authentication uses `express-session` with the Prisma-backed session store,
  HttpOnly cookies, and session-bound CSRF tokens. Preserve session rotation and
  logout/reset revocation. Password hashing uses Argon2id; legacy scrypt hashes
  upgrade on successful login. See SPEC.md for lifetimes and password policy.
- Configure appropriate CSRF, CORS, HTTPS, and rate limits for the chosen auth design.
- Keep actual environment files private. Update sanitized examples when adding
  configuration. Never print secrets into terminal output, logs, or documentation.
- Local application mail goes to Mailpit once configured, not real recipients.
  Production delivery uses the selected provider and bounded, idempotent retries.
- Do not log full passwords, tokens, private comment bodies, or unnecessary personal data.
- Use the global HTTP exception filter for sanitized unexpected-error diagnostics and
  request-ID correlation. Preserve expected HTTP status codes. Never return Prisma
  exception messages, stack traces, or raw database query values to the frontend.
- Apply migrations and regenerate Prisma Client together when schema fields change;
  verify the running process loads the new client before declaring the feature complete.

## Docker and commands

Run commands from the repository root as shown. If already in `docker/`, use
`docker compose ...` without `-f docker/compose.yaml`.

```bash
# Start existing services; Docker Desktop must be running.
docker compose -f docker/compose.yaml up -d --wait

# First-time setup or dependency restoration; run only one install at a time.
docker compose -f docker/compose.yaml build app
docker compose -f docker/compose.yaml run --rm --no-deps app sh -c 'npm ci && npm run db:generate'

# Inspect logs and run checks inside the development environment.
docker compose -f docker/compose.yaml logs -f app
docker compose -f docker/compose.yaml exec app npm run typecheck
docker compose -f docker/compose.yaml exec app npm run build
docker compose -f docker/compose.yaml exec app npm run db:validate
docker compose -f docker/compose.yaml exec app npm run db:generate

# Verify connection; this script also compiles the backend.
docker compose -f docker/compose.yaml exec app npm run db:check

# Generate migration SQL for inspection before application.
docker compose -f docker/compose.yaml exec app npx prisma migrate dev --name describe_change --create-only

# Apply reviewed migration files and regenerate the client.
docker compose -f docker/compose.yaml exec app npx prisma migrate deploy
docker compose -f docker/compose.yaml exec app npm run db:generate
```

- Services are named `app` and `mysql`. The API uses localhost port 3000.
- MySQL on the host uses `127.0.0.1:3308`; containers use `mysql:3306`.
- The project, including `node_modules`, is bind-mounted at `/app`. Install through
  Docker so native dependencies target Linux. Avoid concurrent host/container installs.
- Docker already runs `npm run dev`. Do not start a second server with an exec command.
- Source changes reload through Nest watch mode. The image includes `procps` so the
  watcher can terminate child processes; preserve it when changing the base image.
- Rebuild for Dockerfile edits: `docker compose -f docker/compose.yaml up -d --build app`.
  Recreate affected services for environment/Compose changes. Do not repeatedly restart
  the app to hide reload failures; inspect compilation logs and process conflicts.
- Frontend service: `frontend`, port 5173. Mailpit service: `mailpit`, inbox port
  8025 and internal SMTP port 1025. UI requests use the Vite `/api` proxy; Nest
  endpoints now use the `/api` prefix. Do not expose SMTP publicly by default.

## Verification and completion

- Run checks relevant to changed code. Backend behavior changes require typechecking,
  a successful build, and focused verification of the affected contract.
- Add meaningful automated tests for auth, permissions, tenant isolation, migrations,
  lifecycle boundaries, and regressions as these features are implemented. Inspect
  available scripts first. `test:auth` uses Node's test runner against the isolated
  `projecthub_auth_test` database; do not point it at application data. No lint
  runner is configured yet. Use `npm run format:check` for the shared Prettier rules.
- Permission tests must include a second company and an unassigned project, not
  only successful Owner requests. Test direct resource-ID access and forbidden writes.
- Cover invitation expiry, the comment edit boundary, date-only/timed due dates,
  membership-removal unassignment, independent Trash grants, restoration, and expiry
  in the milestones that implement those behaviors. Use controlled clocks for time tests.
- Do not mutate development data to test a feature when an isolated test database
  or rollback-based fixture can verify it. Never run destructive tests against real data.
- Frontend changes require interaction and responsive/theme/language checks relevant
  to the feature. Run frontend checks once that tooling exists.
- Documentation-only changes do not require application tests; check content,
  references, command accuracy, and consistency with `SPEC.md`.
- Report what changed, verification performed, and any unverified limitations.
  Do not describe a proposed or mocked feature as complete.

## Repository hygiene and documentation

- Preserve unrelated user edits, staged work, and files outside the requested scope.
- Use `work/` for ignored scratch files. Do not commit generated output, local
  credentials, database dumps, fixture secrets, or dependency directories.
- Keep public documentation professional and product-focused. Exclude learning,
  interview/portfolio framing, conversational history, and local personal paths.
- Keep setup commands, environment examples, API documentation, and `SPEC.md`
  synchronized with intentional behavior/configuration changes.
- Reference the specification rather than duplicating its entire product definition
  in additional instruction files. More specific AGENTS.md files may be added when
  distinct subprojects need their own conventions.
