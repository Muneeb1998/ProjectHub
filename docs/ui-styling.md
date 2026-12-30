# Frontend UI styling

## Implemented

- Refined the shared light and dark theme tokens while keeping the existing violet
  ProjectHub accent and current screen content.
- Improved typography scale, form spacing, control sizing, focus visibility, card
  surfaces, and sidebar navigation consistency.
- Updated shared form inputs and textarea styling, made read-only/disabled fields
  visibly distinct, aligned profile and company save actions, and stacked name fields
  on narrow registration screens.
- Company Settings layout and field styling use Tailwind utilities instead of
  feature-specific selectors in `frontend/src/index.css`. The description field uses
  the shared shadcn-style `Textarea` primitive.
- The mobile dashboard starts with a compact navigation rail; expanding it opens an
  overlay drawer without overwriting the saved desktop sidebar preference.
- Styled authentication forms as contained panels and kept the existing login,
  registration, verification, company setup, profile, and company settings flows.
- Tightened the language and appearance controls on narrow screens. Browser
  autofill fields now follow the active theme.
- No routes, API contracts, database fields, or business behavior changed.

## Verification

- Frontend TypeScript check and Vite production build passed.
- Browser review covered login at desktop size in light and dark themes, plus login,
  registration, profile, and company settings at 390px. The tested forms had no
  horizontal overflow. The responsive sidebar drawer was also opened and closed.
