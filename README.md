# [dkoderinc.com](https://dkoderinc.com/)

[![Website status](https://img.shields.io/website?url=https%3A%2F%2Fdkoderinc.com%2F&label=site&style=flat-square&labelColor=202b27&up_message=online&up_color=176442&down_message=offline&down_color=a33232)](https://dkoderinc.com/)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-36534a?style=flat-square&labelColor=202b27)](#local-development)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-36534a?style=flat-square&labelColor=202b27)](#cloudflare-workers)

Personal website, built with Vite and TypeScript. **Enhanced** features an interactive portrait. **Lo-Fi** presents the same HTML document as a UNIX manual.

[Design and architecture](docs/adr/0001-static-portfolio.md) · [Test report](docs/review/README.md)

## Local development

Use Node.js 24 (24.8.0 or later) and npm. No credentials are required.

```sh
npm ci
npm run dev
```

To preview the production build, run `npm run build` followed by `npm run preview`. Open the URL Vite prints.

[Dependabot](.github/dependabot.yml) checks npm every Monday and groups minor and patch updates into one pull request. The Node types follow the runtime’s major version. TypeScript stays on 6.0.x until `typescript-eslint` supports a newer release.

## Editing content

| Path | Content |
| --- | --- |
| [`index.html`](index.html) | Introduction, contact links, metadata and the Lo-Fi portrait |
| [`src/story.html`](src/story.html) | About me, Selected work, Experience and Expertise |
| [`public/`](public/) | Published assets, redirects, headers and the 404 page |

- Vite inserts `src/story.html` into `index.html`. Reload the page after editing the fragment.
- Preserve existing IDs so bookmarks keep working.
- Add each role as a `<details>` element inside `#roles` so “Expand all roles” includes it.
- Keep source photos and private documents out of the repository. Everything in `public/` ships with the site.

## Testing

Install the Playwright browsers once with `npx playwright install chromium firefox webkit`. The test suites start their own preview servers.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run functional and accessibility tests in Chromium, Firefox and WebKit |
| `npm run test:e2e` | Run visitor journeys in Chromium |

For mobile performance measurements, start `npm run preview`, then run `npm run profile -- <preview-url>` in a second terminal.

### Visual checks

`npm run test:visual` saves screenshots of both views in `test-results/` for manual review. Pixel comparisons use local baselines in `.visual-baselines/`. Run both commands on the same OS and browser version.

```sh
# Before editing, capture missing baselines.
FULL_VISUAL=1 npm run test:visual -- --update-snapshots=missing

# After editing, compare against those baselines.
FULL_VISUAL=1 npm run test:visual
```

## Cloudflare Workers

The [`dkoderinc-website` Worker](wrangler.jsonc) serves `dist/`. Use Wrangler to check the build and test redirects, headers and the 404 page locally.

```sh
npm run build
npx wrangler deploy --dry-run
npx wrangler dev --local
```

### Release and rollback

Production changes require owner approval. Before releasing, record the active version IDs and traffic allocation with `npx wrangler deployments list`.

- **Release** through Workers Builds if configured for production. For a manual release, run `npx wrangler versions upload`, verify the preview, then select the reviewed version with `npx wrangler versions deploy`.
- **Roll back** with `npx wrangler rollback <previous-version-id>`. For a split deployment, restore the recorded allocation with `npx wrangler versions deploy`.
