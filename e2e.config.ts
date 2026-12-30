import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';

export default {
  targets: [
    {
      name: 'visitor',
      engine: web(),
      app: {
        url: 'http://127.0.0.1:4175',
        command: {
          executable: 'npm',
          args: ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4175', '--strictPort'],
        },
      },
    },
  ],
} satisfies E2EConfig;
