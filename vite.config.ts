import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  // Preserve the browser baseline of the Vite 7 build.
  build: {
    target: ['chrome107', 'edge107', 'firefox104', 'safari16'],
  },
  plugins: [
    {
      name: 'include-content',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html
            .replace('<!-- portrait -->', () => readFileSync('src/lofi-portrait.txt', 'utf8').trimEnd())
            .replace('<!-- story -->', () => readFileSync('src/story.html', 'utf8'));
        },
      },
    },
  ],
});
