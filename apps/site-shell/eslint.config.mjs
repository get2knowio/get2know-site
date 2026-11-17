import { defineConfig, globalIgnores } from 'eslint/config';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Run `npm run lint` to apply these checks locally and in CI.
//
// `eslint-config-next` (v16, flat config) already registers the
// `@typescript-eslint` plugin and its TS parser via `next/typescript`. We must
// NOT re-register the plugin here (ESLint flat config rejects a redefined
// plugin key). Instead we spread the Next config first, then layer our stricter
// type-checked rules on top and point the parser at this project's tsconfig so
// the type-aware rules have type information.
const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const typeCheckedRules = tsPlugin.configs['recommended-type-checked'].rules;

export default defineConfig([
  {
    name: 'site-shell/ignores',
    ignores: [
      'node_modules/**',
      'dist/**',
      '.next/**',
      // Other Next dist dirs (see lib/build dist-dirs): `next dev` and the
      // server build write here. Gitignored, so lint must skip them too.
      '.next-server/**',
      '.next-static/**',
      '.next-server-types.stashed/**',
      'coverage/**',
      'tests/e2e/playwright-report/**',
      'tests/e2e/test-results/**',
      // Generated (hand-authored to mirror `payload generate:types`); still
      // type-checked by tsc, but carries generator `eslint-disable` headers.
      'payload-types.ts',
      // Payload/drizzle-generated migrations — not hand-maintained source.
      'migrations/**',
    ],
  },
  ...nextCoreWebVitals,
  {
    name: 'site-shell/typescript-overrides',
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: path.join(projectRoot, 'tsconfig.json'),
        tsconfigRootDir: projectRoot,
      },
    },
    rules: {
      ...typeCheckedRules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  globalIgnores(['next-env.d.ts']),
]);
