---
paths:
  - "src/app/**"
  - "src/components/**"
  - "src/features/**/*.tsx"
  - "src/theme/**"
---

# UI

- Build screens from `src/components/ui/` (AppText, Button, Card/SectionTitle/Divider, Chip,
  Sheet, TextField, Toggle, InfoCard, InfoButton/TitleWithInfo, Avatar, StatusScreen). Outcomes
  ("done", "link broken") get a StatusScreen, not a system pop-up.
- Few words on the tabs (#117): what a card or setting *does* goes behind an ⓘ (`TitleWithInfo`,
  `SectionTitle info`, `InfoCard info`), not in a paragraph under it. Only text about the state
  right now stays visible (paused, blocked, who follows you, errors). Colours from `useTheme().colors` only; check
  both light and dark mode. The TUHH turquoise is an accent, never text on white.
- Touch targets ≥ 44 pt; every Pressable gets an `accessibilityRole` and a label if it has no
  text. Respect reduce-motion for animations.
- Web build (`IS_WEB`): no longer published (retired Dec 9, 2026), but keep it compiling for
  visual checks: no geofencing code paths, `window.confirm` via `lib/dialogs.ts`,
  localStorage via `lib/install-local-storage`, content in a 520 px column (sheets too).
- Expo Router guards: when a guard turns false the router falls back to the allowed screen
  with the shortest name — keep guards mutually exclusive.
- Texts (#154): every word people see or hear (labels, `accessibilityLabel`s, errors) goes in
  the feature's `strings.ts` with its German version (`defineStrings`, `useStrings` in components,
  `strings()` elsewhere; shared words in `src/lib/i18n/common-strings.ts`). German says "du", keeps
  it short and avoids gendered nouns where a neutral word works ("deine Leute"). Test German with
  `setLanguageForTests("de")`. A new "What's new" card needs its German in
  `src/features/whats-new/tour-strings.ts` (a test checks).
- Check UI changes visually: local Supabase + `npx expo start --web` with fake local users
  (`EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`), never real accounts.
