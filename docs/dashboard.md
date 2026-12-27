# Dashboard

## Current behavior

- An authenticated user visiting `/` is redirected to `/dashboard`.
- An unauthenticated user visiting either route is redirected to `/login`.
- The dashboard uses a full-screen application layout with a left navigation rail,
  ProjectHub branding, one Dashboard navigation item, and the signed-in user's name.
- The main dashboard area is intentionally empty while its contents are being defined.
- On narrow screens, the sidebar becomes a compact icon rail.
- Browser routes are grouped in React Router. Auth pages render inside the auth layout,
  while signed-in, verified routes share a route guard and do not require pathname
  checks in `App.tsx`. New private screens can be added under that route group.

## Backend endpoint

`GET /api/dashboard` requires an active authenticated session. It returns a welcome
message, the current user's ID, name, and email, and a response timestamp. The service
selects only those user fields from Prisma.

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
- `frontend/src/pages/dashboard-page.tsx` renders the dashboard shell.
- `src/dashboard/dashboard.module.ts` registers the backend controller and service.
- `src/dashboard/dashboard.controller.ts` handles the authenticated HTTP request.
- `src/dashboard/dashboard.service.ts` selects and returns dashboard response data.

## Verification

- Backend TypeScript check passed after adding the DashboardModule and endpoint.
- Frontend production build passed after adding the dashboard route and page shell.
- An unauthenticated request to `GET /api/dashboard` returned `401` as expected.
