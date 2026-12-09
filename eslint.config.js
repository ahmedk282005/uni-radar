// ESLint with Expo's recommended rules (https://docs.expo.dev/guides/using-eslint/).
// Run with `npm run lint`; CI runs it on every push (#31).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Names that hold (part of) a position, for the privacy rule below.
const POSITION_NAMES = '/^(coords|latitude|longitude|lat|lng|lon)$/';

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/*',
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
      // Privacy rules 1 and 3 in CLAUDE.md, checked on every lint run (#165): a position must never
      // reach a log (console, or the detection log on the phone) or a call to the server. This
      // catches the obvious slips: a name like coords/latitude/lng inside such a call. The
      // building's letter and a reading's accuracy are fine and don't match.
      'no-restricted-syntax': [
        'error',
        {
          selector: `CallExpression[callee.object.name='console'] Identifier[name=${POSITION_NAMES}]`,
          message: 'Never log a position (CLAUDE.md, privacy rule 3).',
        },
        {
          selector: `CallExpression[callee.name='addLogEntry'] Identifier[name=${POSITION_NAMES}]`,
          message: 'The detection log never holds a position (CLAUDE.md, privacy rule 3).',
        },
        {
          selector: `CallExpression[callee.property.name=/^(rpc|insert|upsert|update|invoke)$/] Identifier[name=${POSITION_NAMES}]`,
          message: 'Positions never go to the server: send the status or the building letter only (CLAUDE.md, privacy rule 1).',
        },
      ],
    },
  },
]);
