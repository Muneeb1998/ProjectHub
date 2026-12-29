# ProjectHub — MVP Specification

Status: specification; implementation in progress. Items explicitly labelled
“proposed default” require confirmation before implementation.
This document describes intended behavior, not a claim that features already exist.

## 1. Purpose and delivery

ProjectHub is a multi-company project-management application for managing private
projects, assigned tasks, discussions, and work progress. Core requirements include
tenant isolation, role-based authorization, reliable workflows, and an accessible interface.

MVP delivery includes a deployed demonstration, local Docker setup, React frontend,
NestJS backend, MySQL database, API documentation, tests, and demo accounts.
Development proceeds in vertical feature increments: frontend with representative fixtures,
backend and persistence, integration, then verification before the next feature.
Start with account and company setup.

## 2. Technology and existing foundation

- Backend: NestJS and TypeScript, Prisma ORM, MySQL.
- Frontend: React with TypeScript, shadcn/ui components, and Tailwind CSS.
  Use TanStack Table for task-list sorting, filtering, and pagination.
  Build tooling: Vite. Routing: React Router. Frontend source lives in `frontend/`.
- Keep reusable UI components in the frontend codebase and customize them through
  shared design tokens. Support responsive layouts, system/light/dark themes, and
  German/English localization consistently across components.
- Docker: all Docker-specific configuration remains under `docker/`.
- Local mail: Mailpit captures verification, invitation, reset, and notification
  emails in a local browser inbox.
- Production mail: use a real provider, selected before deployment.
- Refresh-based UI updates for MVP; no WebSocket or real-time delivery requirement.
- Preserve existing User data and applied migration history. Retire the legacy Post
  model/table through a reviewed migration when introducing the project/task schema.
  Applied migrations must not be rewritten or replaced with a database reset.

## 3. Tenancy and accounts

- A single account may belong to multiple companies, with independent roles and
  permissions in each company. Users switch the active company in the interface.
  Persist each user's current active company in the database. After login, return
  them to that company. When switching, verify membership on the server before
  saving the new active company. This stored selection never grants access by itself.
- Every company's memberships, invitations, projects, tasks, comments, notifications,
  Trash, and activity must be isolated from other companies.
- Email/password registration and login only; Google/social login is deferred.
- Email verification is required before creating or joining a company.
- Include password reset and logout. Registration requires separate first and last names.
  Preserve existing display names when migrating older accounts.
- Users can edit their first and last names in Profile. Changing the account email
  requires verification of the new address before it replaces the current email.
- Profile-photo upload is deferred; show an initials avatar until image storage is designed.
- Any verified registered user may create a company and becomes its Owner.
- Deleting a user account removes that user's company memberships. An Owner must
  transfer ownership of every owned company before deleting their account.
- After email verification, users with no company membership or pending invitation
  go to company creation. Users with an invitation accept it and continue to that
  company's dashboard. Users who already belong to a company return to their saved
  active company's dashboard after login.
- Joining an existing company requires an email invitation from its Owner or Admin.
- Invitations expire after seven days and may be resent or revoked by Owner/Admin.
- Accepting an invitation must verify that the authenticated account owns the invited email.
- Company creation requires a company name. Business email, logo, description, and
  website are optional. A logo is company branding, not a task attachment.
- “Business email” does not yet imply rejecting personal-email domains or requiring
  domain ownership; neither restriction is part of the current scope.

## 4. Roles, project membership, and authorization

Each company receives four predefined role records: Owner, Admin, Manager, and
Member. Memberships reference a role record belonging to their company. The system
maintains a fixed permission catalog and stores role assignments per company in
`CompanyRolePermission`. The actual company owner, identified by `Company.ownerId`,
can configure permissions for all four role records, including the `OWNER` role.
Company-owner identity is separate from role assignment. The actual company owner
retains full company access regardless of the `OWNER` role's configured grants.
Other members assigned the `OWNER` role receive that role's configured grants like
members of the other roles. Custom role creation and tag-based permissions are
deferred. Permission catalog entries are added incrementally with each feature. The
initial catalog covers Settings for Company, Invitations, Roles, and Members.

The Owner has full access within their company. All other users, including Admins
and Managers, may access only projects to which they are assigned. This replaces
an earlier proposal that Admins could see every company project.

| Capability                                                                    | Owner | Admin             | Manager         | Member                           |
| ----------------------------------------------------------------------------- | ----- | ----------------- | --------------- | -------------------------------- |
| Access all company projects                                                   | Yes   | No                | No              | No                               |
| Create projects                                                               | Yes   | Yes               | Yes             | No                               |
| Access assigned projects                                                      | Yes   | Yes               | Yes             | Yes                              |
| Invite/revoke/resend company invitations                                      | Yes   | Yes               | No              | No                               |
| Manage project membership                                                     | Yes   | Assigned projects | Managed project | No                               |
| Create tasks                                                                  | Yes   | Assigned projects | Managed project | Assigned projects; self-assigned |
| Assign/reassign tasks                                                         | Yes   | Assigned projects | Managed project | No                               |
| Edit task title, description, priority, due date                              | Yes   | Assigned projects | Managed project | No after creation                |
| Update task status, including Done                                            | Yes   | Assigned projects | Managed project | Own assigned tasks only          |
| Move tasks to Trash                                                           | Yes   | Assigned projects | Managed project | No                               |
| Change project Manager                                                        | Yes   | Assigned projects | No              | No                               |
| Transfer company ownership/delete company                                     | Yes   | No                | No              | No                               |
| Update company name, business email, website, and description (initial grant) | Yes   | No                | No              | No                               |
| View company name, business email, website, and description                   | Yes   | Configurable      | Configurable    | Configurable                     |
| Configure permissions for the four fixed roles                                | Yes   | No                | No              | No                               |

Settings permissions are configurable by the Owner. The table shows initial grants;
Owner access always remains enabled. Company details can be read only with the
`settings.company.view` grant, and updated only with the separate
`settings.company.update` grant.

Project creation selects members from the current company's existing members.
Only project members and the company Owner can access the project. Task assignees
must be active members of that same project and company. No separate Team entity
is needed in MVP.

Each project has exactly one designated Manager. A company-role Manager who creates
a project becomes its designated Manager. An Owner/Admin creating a project selects
the designated Manager. The Owner or an Admin assigned to that project may change
it. Removing the designated Manager must include selecting a replacement.

Proposed defaults requiring review during membership implementation:

- Only Owner changes existing company-member roles and removes members. Owner and Admin
  may invite Admins, Managers, or Members when granted invitation permission. Owner role
  is never assignable through an invitation.
- Manager selection uses company members with the Manager role. A second company-role
  Manager cannot be added to the same project in MVP; multiple project managers are deferred.
- Each company has one Owner. Ownership transfer requires an active verified member
  and explicit selection of the outgoing Owner's replacement role.
- Owner/Admin assigned to a project, or its designated Manager, may move that project
  to Trash. Project deletion permission is separate from Trash restoration/purging.

Permissions must be checked on the backend, including direct IDs, search, counts,
notification links, history, and Trash. Hiding a menu alone is not authorization.
The selected company from the browser is not proof of membership or permission.

## 5. Projects and tasks

Project fields: name, description, company, creator, designated Manager, membership,
created/updated timestamps, and soft-deletion metadata. A project target date is
not confirmed for MVP.

Task fields: UUID, project, creator, title, description, priority, status, nullable
assignee, optional due date/time, created/updated timestamps, soft-deletion metadata.

- Fixed priorities: Low, Medium, High, Urgent.
- Fixed statuses: To Do, In Progress, In Review, Done.
- Proposed defaults: Medium priority and To Do status on creation.
- At most one assignee per task. Member-created tasks assign to the creator on the
  server, regardless of an assignee submitted by the browser.
- Management-created tasks may be unassigned (proposed default).
- Members can view all tasks in accessible projects and comment. After creation,
  they can update only status on tasks assigned to them, including marking Done.
- Members may not edit title, description, priority, or due date after creation.
- Status changes need no separate approval gate in MVP.
- When someone is removed from a company/project, access is revoked and affected
  tasks become unassigned. Notify the affected projects' Managers in-app and by email.
  Keep historical authorship/activity; do not delete work because a user leaves.
- Board and list views are both included. Desktop board supports drag-and-drop
  status changes; mobile provides a simpler accessible status-change interaction.
- Search and filters include status, priority, assignee, and due date/overdue state.
- Lists are paginated; exact limits are proposed implementation defaults.

## 6. Dates and localization

- German (`de`) is the default language; English (`en`) is also supported.
- Each user can change and persist language and theme in their profile.
- Theme defaults to device settings; explicit Light and Dark options are available.
- Responsive desktop/mobile layout, clean visual style, and both light/dark themes.
- Prefer Tailwind utility classes for component and feature styling, including responsive
  states. Keep `frontend/src/index.css` for resets, shared theme tokens, keyframes, and
  genuinely global rules rather than adding feature-specific selectors.
- Translatable UI, validation messages, notification text, and application emails.
  User-written project/task/comment content is not automatically translated.
- The entire MVP uses `Europe/Berlin`: CET in winter and CEST in summer.
  Company-specific timezone settings are deferred.
- Due date is optional. Time is independently optional when a date is present.
  A time without a date is invalid.
- Date-only tasks become overdue when the following local calendar day starts.
  Date-and-time tasks become overdue at that instant. Done tasks are not overdue.
- Preserve the distinction between date-only and timed deadlines. Store actual
  event timestamps as UTC instants and render in Berlin time. Do not model
  “end of day” as a fixed 24-hour duration across daylight-saving changes.

## 7. Comments and activity history

- Project members may comment on accessible tasks and mention current project members.
- Authors may edit their own comments within five minutes of creation, determined
  by server time. Editing does not restart this window.
- Store comment revisions internally; displaying revision history is deferred.
- Members cannot delete comments, including their own.
- The designated project Manager, assigned Admins, and Owner can delete comments.
- Display a localized equivalent of “This comment was deleted”; hide its body from
  ordinary responses while retaining content and edit history internally.
- Track project/task creation, edits, assignment/status changes, membership changes,
  removal-related unassignment, trashing, restoration, and permanent deletion.
- Project members may view history for projects they can access. Deleted comment
  content/revisions must not leak into public activity descriptions.
- Permanent-deletion events retain minimal audit metadata, not copies of purged
  project/task/comment bodies. Audit retention policy is a pre-launch decision.

## 8. Trash and retention

Projects and tasks are soft-deleted first and appear in Trash. They can be restored
or permanently deleted before automatic permanent deletion after fourteen days.

- Owner always has Trash access and actions within their company.
- Everyone else needs the corresponding role permission, configured by the Owner:
  `trash.view`, `trash.restore`, `trash.delete_permanently`.
- View permission controls the menu and listing. Restoration/purge additionally
  require the respective action permission and valid project access.
- Trash permissions do not widen project access. Assigned-project restrictions
  continue to apply to Admins/Managers and other project members.
- Project trashing hides its tasks/comments without destroying their relationships.
  Restoring restores project-hidden content; tasks already independently trashed
  remain trashed (proposed default to avoid resurrecting separately deleted work).
- Permanently deleting a project deletes its tasks, comments, and comment revisions.
- Independently trashed tasks retain their own deletion timestamp. Proposed default:
  any inherited project-deletion deadline can purge them earlier, never later.
- Scheduled backend cleanup enforces the fourteen-day retention, including when
  no user is logged in. Use elapsed fourteen days from deletion time.
- Permanent-deletion UI requires explicit confirmation. No restore is possible afterward.
- Company deletion semantics, retention, and safeguards must be specified before
  enabling an Owner-only company-deletion endpoint; do not infer them from project Trash.

## 9. Notifications and email

- In-app and email notifications for task assignments and comment mentions.
- In-app/email notifications to project Managers when member removal leaves tasks unassigned.
- Email verification, company invitations, and password reset emails.
- Account emails include localized, branded HTML with an action button and a plain-text
  fallback. Verification links use `/verify-email/:token`; the page submits verification
  automatically on opening and shows loading, success, or invalid/expired-link feedback.
  Previously issued query-string links remain supported until expiry.
- Notifications link only to resources the recipient is currently authorized to access.
- Notifications are refresh-based; in-app inbox has unread/read state (proposed default).
- Mailpit captures local email; development must not accidentally deliver real mail.
- Production delivery uses background processing with bounded retries and duplicate
  prevention. Queue library and deployment worker design are implementation decisions.
- Use recipient's saved language for transactional mail; fallback German.
- Proposed default: suppress assignment/mention notifications for actions on oneself;
  never notify merely because a member-created task was auto-assigned to its creator.

## 10. Personal dashboard

After login and selecting a company, show assigned tasks, overdue tasks, and
accessible projects scoped to that company. The company switcher updates every
view and cached query. Do not mix task counts or data from other memberships.
Owners may see all company projects but the MVP remains a personal dashboard.
Company-wide Owner analytics and platform Super Admin dashboards are deferred.

## 11. Proposed domain model and API areas

Data design (to refine before migrations):

- User: identity, verified email, password hash, language, theme, saved active company,
  lifecycle metadata. Active company selection must be checked against membership.
- Company: name, business email, optional branding, Owner relationship.
- CompanyRole: company-scoped predefined role record. Create the four defaults with
  each company; custom role management is deferred.
- CompanyMembership: user/company pair, role record, lifecycle metadata.
- Permission: global fixed catalog of system-defined permission keys and categories.
- CompanyRolePermission: company, fixed role, and permission assignment. A present
  row means the permission is enabled for that role in that company. The initial
  permission catalog covers the four Settings areas and grows with later features.
- CompanyInvitation: company, normalized email, invited role, inviter, expiry/status.
- Project: company, designated Manager, core fields, deletion state.
- ProjectMembership: selected company membership linked to project.
- Task: project, creator, optional assignee, content/status/priority/deadline/deletion state.
- Comment and CommentRevision: task discussion, author, tombstone, edit history.
- Notification: recipient/company, event reference, read state.
- ActivityEvent: company/project/task scope, actor, action, safe audit metadata.
- Authentication/verification/reset records as needed by the chosen session design.

Use UUIDs consistently. Prefer referential constraints plus tenant-aware validation;
prevent assigning a task or project member from another company. Multi-step writes
and the corresponding audit/notification scheduling need consistent transaction boundaries.

API areas: authentication, profile/preferences, companies/switching, invitations,
company members/roles/Trash grants, projects/membership/Manager selection, tasks,
comments, activity, notifications, and Trash. Document contracts with OpenAPI.
Route names and exact payloads are proposed during each feature, not fixed here.

## 12. Security and reliability acceptance requirements

- DTO validation on every write and query; reject unauthorized/unknown writable fields.
- Authentication plus company membership, project scope, and action authorization.
- Owner privilege applies only within owned companies, never platform-wide.
- Hash passwords using an established password-hashing implementation; never expose
  password hashes, verification/reset/invitation secrets, or deleted comment bodies.
- Expiring, single-use verification and reset flows; rate-limit authentication,
  verification resends, invitations, and reset requests.
- Browser authentication uses MySQL-backed sessions with HttpOnly, SameSite=Lax
  cookies; Secure cookies are required in production. Session lifetime is eight
  hours. Rotate sessions on login/registration, destroy on logout, and revoke user
  sessions after password reset. Enforce session-bound CSRF tokens and validate
  write-request origins. Local Vite proxies `/api` to NestJS on the same origin.
- Passwords contain 12–128 characters and use Argon2id. Verification links expire
  after 24 hours; reset links expire after one hour. Both are single-use; store
  token hashes rather than raw tokens. Email delivery failure does not mark a user
  verified; verification can be requested again after login.
- Avoid account enumeration in password-reset responses; keep secrets out of logs/Git.
- Parameterized ORM access, controlled production errors, and explicit response DTOs.
- Unexpected errors return a safe message and a request reference. Server diagnostics
  correlate that reference with error type, safe database codes, and stack frames;
  request bodies, passwords, emails, cookies, tokens, and raw query values are excluded.
- Test cross-company and cross-project denial, including valid IDs from another tenant.
- Transactional membership removal/unassignment; idempotent mail jobs and cleanup.
- API/frontend error, loading, empty, expired-session, and forbidden states.
- Transient action success and failure messages use the shared animated toast so
  feedback is consistent across the interface. Keep field-level validation next to
  its field, and keep persistent flow states, loading, empty, and access information
  in the page.
- Accessible labels, keyboard navigation, visible focus, and theme contrast.
- Document data backup/recovery steps and production environment requirements.

## 13. Implementation milestones and completion checks

For each milestone, validate frontend behavior with fixtures, implement the backend,
integrate, and verify. Mock behavior must be explicitly separated from persisted
data and production authentication.

### M1 — Account and company setup

Registration, login/logout, verification, forgot/reset password, company creation,
invitation acceptance, company switcher, profile language/theme, Mailpit locally.
Acceptance: verification gates creation/joining; expired/revoked invitations fail;
a user can switch between two companies with independent roles and the saved active
company is restored after login; preferences persist;
all supported screens/emails work in German/English and light/dark/mobile layouts.

### M2 — Projects and membership

Project creation with company-member selection, exactly one Manager, assignment
restrictions, project editing, and Manager replacement.
Acceptance: Owner sees all company projects; non-Owners see assigned projects only;
Manager-created project selects its creator as Manager; cross-company membership
and unauthorized Manager changes are rejected.

### M3 — Tasks and views

Tasks, single assignment/self-assignment rules, fixed statuses/priorities, optional
date/time deadlines, board/list, search/filter/pagination, personal dashboard.
Acceptance: Members cannot edit other fields after creation or change others'
task statuses; management actions respect project scope; removed members lose access,
tasks unassign, and the Manager receives the configured notifications.

### M4 — Discussion, notifications, activity

Comments, five-minute edits, revisions stored internally, deletion tombstones,
mentions, assignment notifications, activity history.
Acceptance: a server-side test proves edits fail after the window; Members cannot
delete; deleted content/revisions are excluded from normal reads/history; visible
activity and recipients respect current company/project access.

### M5 — Trash lifecycle

Separate Trash grants, soft deletion, restoration, manual purge, scheduled expiry.
Acceptance: test each permission independently; project access cannot be bypassed;
project restoration handles previously trashed tasks correctly; fourteen-day cleanup
purges descendants and leaves only permitted audit metadata.

### M6 — Release and deployment

Deployed frontend/API/database, production mail configuration, isolated demo companies,
seeded demo accounts/data, OpenAPI documentation, README architecture/setup/usage,
meaningful automated tests and CI checks, reproducible local Docker setup.
Acceptance: fresh setup and deployment steps are verified; tests cover critical
permissions and workflows; demo users cannot access other tenants or administrative
credentials; architecture and principal design decisions are documented.
Demo infrastructure/provider, budget, URL, and abuse/reset policy are pre-launch decisions.

## 14. Explicitly deferred

- AI document uploads/search, document-based answers/citations, MCP tools.
- Custom roles, tag-based permissions, custom statuses/columns.
- Multiple Managers per project and separate company Teams.
- Task attachments; company logo branding remains optional MVP scope.
- Real-time updates, Google/social login.
- Edit-history viewing UI, company-specific timezones.
- Owner company-wide reporting, platform Super Admin accounts/dashboard.
- Billing/subscriptions, advanced reporting, and other features not explicitly listed above.

## 15. Remaining decisions and defaults to review

Resolve the following in the relevant feature design before implementation:

- Finalize remaining visual/product branding.
- Review role-management and single-Manager membership defaults in section 4.
- Review authentication/session settings against the selected deployment environment.
- Choose deployment/mail providers and operating budget.
- Specify company deletion lifecycle and legal/data retention.
- Confirm notification self-action behavior, priority defaults, project lifecycle fields,
  timezone edge handling, and pagination limits.
- Define retry/audit policies for partial mail failures and retention jobs.

Changes to scope or permissions must update this document and relevant acceptance
criteria. Existing code does not imply inclusion in MVP scope.

## 16. Current implementation status

Account registration, login/logout, session restoration, email verification,
verification resend, password reset, and language/theme profile persistence are
implemented. The frontend uses shadcn/ui primitives and Tailwind CSS, with an
illustrative project preview clearly separate from persisted account data.
Mailpit is configured for local email. Company creation, per-company default role
records, Owner membership, saved active-company selection, and company switching API
are implemented. The company-invitation persistence schema and invitation create/email
flow are implemented. Invitation listing, token acceptance for matching verified users,
and automatic acceptance during verification are implemented. Resend/revoke are
implemented. Fixed-role permission grants are persisted per company and enforced by
the global permission guard. Company-switching UI and project/task milestones remain
pending.
The dashboard route requires a company membership.
Local builds and isolated database authentication tests are available. Production
hosting, background email retries, full OpenAPI coverage, company authorization,
and the remainder of milestones M1–M6 are not yet complete.
