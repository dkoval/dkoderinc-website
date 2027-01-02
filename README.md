# [dkoderinc.com](https://dkoderinc.com/)

[![Website status][status]](https://dkoderinc.com/)
[![Node.js 24][node]](#local-development)
[![Cloudflare Workers][workers]](#cloudflare-workers)

Personal website built with TypeScript and Vite. **Enhanced** adds an interactive canvas portrait. **Lo-Fi** presents the same content as a UNIX manual page.

[Architecture](docs/adr/0001-static-portfolio.md) · [Redesign test report](docs/review/README.md)

## Local development

Use Node.js 24 (minimum 24.8.0) and npm.

```sh
npm ci
npm run dev
```

`npm run build` checks types and writes the site to `dist/`. Serve it with `npm run preview`.
To profile mobile performance, run `npm run profile` in a second terminal.

## Editing content

- [`index.html`](index.html) — Introduction, contact links and metadata
- [`src/lofi-portrait.txt`](src/lofi-portrait.txt) — Shared drawing for the three Lo-Fi portraits
- [`src/story.html`](src/story.html) — About me, Selected work, Experience and Expertise
- [`public/`](public/) — Published assets, redirects, headers and the 404 page

Preserve existing IDs so bookmarks keep working. Add roles as `<details>` inside `#roles`.

## Testing

Install Playwright’s browsers once with `npx playwright install chromium firefox webkit`. Stop the local preview before testing.

- `npm run lint` — ESLint checks
- `npm test` — Functional and accessibility tests in Chromium, Firefox and WebKit
- `npm run test:e2e` — Visitor journeys in Chromium

### Visual checks

`npm run test:visual` saves screenshots of both modes in `test-results/`.

<details>
<summary>Compare screenshots against local baselines</summary>

Baselines stay in `.visual-baselines/`. Use the same OS and browser version for both runs.

```sh
# Before editing
FULL_VISUAL=1 npm run test:visual -- --update-snapshots=missing

# After editing
FULL_VISUAL=1 npm run test:visual
```

</details>

## Cloudflare Workers

Cloudflare builds a preview for each pull request. Merging into `main` deploys `dist/` to the [production Worker](wrangler.jsonc).

Before merging, get owner approval and record the active version with `npx wrangler deployments list`. To roll back, run `npx wrangler rollback <version-id>`.

[status]: https://img.shields.io/website?url=https%3A%2F%2Fdkoderinc.com%2F&label=site&style=flat-square&labelColor=202b27&up_message=online&up_color=176442&down_message=offline&down_color=a33232
[node]: https://img.shields.io/badge/Node.js-24-36534a?style=flat-square&labelColor=202b27
[workers]: https://img.shields.io/badge/Cloudflare-Workers-36534a?style=flat-square&labelColor=202b27
