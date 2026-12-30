import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4174';

// macOS can protect folders created in Firefox's test home from npm ci cleanup.
const scratch = resolve(tmpdir(), 'dkoderinc-website-firefox');
if (process.platform === 'darwin') mkdirSync(scratch, { recursive: true });

export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '.visual-baselines/{arg}{ext}',
  testIgnore: process.env.VISUAL ? [] : ['**/visual.spec.ts'],
  workers: 3,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        launchOptions:
          process.platform === 'darwin'
            ? { env: { ...process.env, CFFIXED_USER_HOME: scratch } as Record<string, string> }
            : {},
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
    url: baseURL,
  },
});
