import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'include-story',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace('<!-- story -->', () => readFileSync('src/story.html', 'utf8'));
        },
      },
    },
  ],
});
