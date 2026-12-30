# Dashboard

## Current behavior

- An authenticated user visiting `/` is redirected to `/dashboard`.
- An unauthenticated user visiting either route is redirected to `/login`.
- If a protected API request returns `401`, the app clears its signed-in user state.
  The existing route guard then redirects private screens, including Company settings,
  to `/login`. Invalid credentials from the login endpoint stay on the login screen
  and do not trigger this session-expired flow.
- `AccessControlProvider` loads the active company access context once for the
  authenticated route group. It redirects to `/company/setup` when no active company
  exists and to `/login` when the session is expired. Dashboard pages do not repeat
  these checks.
- Authenticated pages share a full-screen application layout with a collapsible
  shadcn-style sidebar, ProjectHub branding, and the signed-in user's account menu.
- The sidebar shows Dashboard and permission-filtered Settings links. On narrow screens
  it opens as an overlay and closes after a navigation link is selected.
- Sidebar collapsed state is saved in browser local storage on desktop. Mobile starts
  with the sidebar closed.
- The main dashboard area is intentionally empty while its contents are being defined.
- Browser routes are grouped in React Router. Auth pages render inside the auth layout,
  while signed-in, verified routes share a route guard and do not require pathname
  checks in `App.tsx`. New private screens can be added under that route group.

## Backend endpoint

`GET /api/dashboard` requires an active authenticated session. It returns a welcome
message, the current user's ID, name, and email, the active company and role, and a
response timestamp. The current dashboard page is empty and does not call this endpoint
yet. The shared access context handles session and active-company checks for private
pages.

The route is registered through this NestJS module chain:

```text
src/main.ts
  → AppModule
  → DashboardModule
  → DashboardController
  → DashboardService
```

`main.ts` sets the global `api` prefix. `DashboardController` adds the `dashboard`
path and maps `GET` requests to its handler.

## Main files

- `frontend/src/routes/app-routes.tsx` defines browser routes, shared layouts, and
  authentication/verification guards.
- `frontend/src/lib/api.ts` detects unauthorized protected API responses and signals
  the app to clear the expired session.
- `frontend/src/App.tsx` listens for that signal and updates shared signed-in state.
- `frontend/src/AppLayout.tsx` renders the shared shell and mounts the
  sidebar provider around authenticated page content.
- `frontend/src/components/app-sidebar.tsx` composes branding, permission-aware
  navigation, account, and appearance controls.
- `frontend/src/components/ui/sidebar.tsx` provides the reusable Tailwind-based
  sidebar primitives used by the shared app layout.
- `frontend/src/pages/dashboard.tsx` is the dashboard page placeholder. Shared
  session and company checks run in the access-control provider above the app layout.
- `frontend/src/pages/company/` contains the company creation, settings, invitations,
  members, and permissions route screens.
- `frontend/src/pages/profile.tsx` renders the account profile screen.
- `src/modules/dashboard/dashboard.module.ts` registers the backend controller and service.
- `src/controllers/dashboard/dashboard.controller.ts` handles the authenticated HTTP request.
- `src/services/dashboard/dashboard.service.ts` selects and returns dashboard response data.

## Verification

- Backend TypeScript check passed after adding the DashboardModule and endpoint.
- Frontend production build passed after adding the dashboard route and page shell.
- An unauthenticated request to `GET /api/dashboard` returned `401` as expected.
- Frontend production build passed after adding centralized session-expiry handling.
- Frontend typecheck and production build passed after updating the collapsible
  sidebar. The page was visually checked in the browser at desktop width.
- Automatic redirect behavior was verified through route and API-handler code review,
  but has not yet been manually exercised in a browser.
