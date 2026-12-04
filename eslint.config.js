// ESLint with Expo's recommended rules (https://docs.expo.dev/guides/using-eslint/).
// Run with `npm run lint`; CI runs it on every push (#31).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/*',
      // Generated web build (scripts/build-web.sh).
      'site/app/*',
      // Supabase Edge Functions run on Deno and import `npm:` packages, which Node's
      // resolver can't follow. They're small and checked by `supabase functions serve`.
      'supabase/functions/*',
    ],
  },
  {
    rules: {
      // This rule protects HTML, where a bare ' or " can break markup. In React Native,
      // text inside <Text> is plain text, so apostrophes in sentences are fine.
      'react/no-unescaped-entities': 'off',
      // These two React Compiler rules flag working, common patterns (an Animated.Value
      // kept in useRef; loading data in useEffect). Warnings for now, so they stay
      // visible without rewriting screens just for the linter.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
