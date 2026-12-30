import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.wrangler/', 'test-results/', 'playwright-report/']),
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['scripts/profile.mjs'],
    extends: [js.configs.recommended],
    // The profiler runs in Node and passes callbacks to the browser.
    languageOptions: { globals: { ...globals.nodeBuiltin, window: 'readonly' } },
  },
);
