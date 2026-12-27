# Internationalization

## Translation source

German and English catalogs live in `lang/locales/de.json` and
`lang/locales/en.json`. Add or update a translation key in both catalogs so
their key sets remain aligned.

## Frontend

`frontend/src/locales/messages.ts` exposes the shared catalogs to the existing
`PreferencesProvider`. UI text and API error keys are translated using the active
user language. Vite is allowed to serve only the shared locale directory outside
the frontend folder.

## Backend

`src/i18n/translations.ts` reads the same catalogs. Account verification and password
reset email content uses namespaced `mail.verify.*` and `mail.reset.*` keys. API
validation and expected error responses remain stable translation keys for the
frontend to render in the selected language.

## Verification

Run `npm run test:locales` in the backend container to build the backend and verify
catalog key parity, email language selection, and fallback behavior. Run
`npm run build` in the frontend container to verify its catalog imports and types.
