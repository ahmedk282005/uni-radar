---
paths:
  - "src/app/**"
  - "src/components/**"
  - "src/features/**/*.tsx"
  - "src/theme/**"
---

# UI

- Build screens from `src/components/ui/` (AppText, Button, Card/SectionTitle/Divider, Chip,
  SegmentedControl, Sheet, TextField, Toggle, InfoCard, OneAtATime, InfoButton/TitleWithInfo,
  Avatar, StatusScreen). Outcomes ("done", "link broken") get a StatusScreen, not a system pop-up.
- Calm screens (#300, owner: "professional, not overwhelming"): one level of filters (a
  `SegmentedControl` switches what a screen shows; no second row of sub-filters, no counts in
  it; a choice inside one option is one small picker button like "All groups ▾" or "All ▾" that
  opens a list), rare actions (share, report, delete) behind a "⋯" button, and prompt cards inside
  `OneAtATime` so only one shows at a time.
- Few words on the tabs (#117): no explanation paragraphs; only text about the state right now
  stays visible (paused, blocked, who follows you, errors). An ⓘ (`TitleWithInfo`, `SectionTitle
  info`, `InfoCard info`) only where a wrong guess costs something: who sees what (privacy) or a
  step that can't be undone (#300). Not for what a title or button already says, and not on a
  prompt whose button opens a screen that explains it. Colours from `useTheme().colors` only;
  check both light and dark mode. The TUHH turquoise is an accent, never text on white.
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
