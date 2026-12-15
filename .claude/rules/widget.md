---
paths:
  - "src/features/widget/**"
  - "plugins/with-home-screen-widget.js"
---

# Home-screen widget (#29, Android)

- `FriendsWidget.tsx`'s function (the `"widget"` directive) becomes text at build time and runs in
  expo-widgets' own JavaScript engine: only its props, `@expo/ui/jetpack-compose` components and
  modifiers that Android widgets support (Box, Button, Column, Row, Text, Image, Spacer… and
  background, cornerRadius, fill/size/padding), plain JS. No hooks, imports or outside values.
- `FriendsWidget.tsx` and `widget-content.ts` use **relative imports only**: the Android build
  bundles them for the widget's first layout with a resolver that turns `@/…` and every package
  into an empty module, which fails the build.
- Change what it shows in `widget-content.ts` (tested); props must stay plain JSON. Its words are in
  `widget/strings.ts`, English and German (#154), typed with `Strings<…>` instead of `defineStrings`
  (a runtime `@/` import would break that build); the app passes them in, in its current language.
- Only Android loads expo-widgets (`home-screen-widget.android.ts`); iPhone and web use the no-op
  `home-screen-widget.ts`, and package.json excludes it from iOS autolinking.
- `expo-widgets` is pinned to one exact version, and the plugin requires a file inside it: after an
  upgrade, run `npx expo prebuild --platform android --no-install` in a scratch copy and check that
  `FriendsAtUniProvider.kt` is ours (opens the app on a tap).
- The widget's look and wording are JS (the app hands Android the current layout at every start),
  so they ship as an OTA update. The plugin, its widget sizes and the expo-widgets version are
  native: new build.
