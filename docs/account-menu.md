# Account menu

## Implemented behavior

- Selecting the account control at the bottom of the dashboard sidebar opens an
  accessible menu to the right of the sidebar on desktop and a bottom-aligned panel
  on narrow screens.
- The menu shows an initials avatar, the signed-in user's name and email, a Profile
  link, Appearance controls, and a disabled Delete profile entry.
- Profile displays the current name and email. First and last names can be edited and
  saved through the authenticated profile API.
- Email remains read-only in this increment. A later email-change flow must verify a
  new address before replacing the current one. A stored profile-photo field/upload is
  not part of the current data model, so the avatar uses initials.
- Appearance lets the signed-in user choose System, Light, or Dark. The choice updates
  immediately and is saved through the existing preferences API.
- Delete profile is marked as coming soon. Account deletion is not implemented. The
  specification requires company Owners to transfer ownership before deleting an
  account, so the menu does not offer a destructive action.

## Routes and flow

- `/profile` renders the authenticated profile view through the existing dashboard
  shell.
- Theme changes use `PATCH /api/auth/preferences` and update the shared user/session
  state after the server responds.
- Name changes use `PATCH /api/auth/profile`. The server validates both name fields and
  updates the stored first name, last name, and display name for the signed-in user.

## Verification

- Frontend typecheck, Prettier check, and Docker production build passed.
- Profile and theme persistence were not submitted as manual browser test changes.
