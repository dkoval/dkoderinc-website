# dkoderinc.com

Dmytro Koval’s site pairs an interactive code portrait with a compact UNIX manual. Both editions use one HTML document. Read about streaming search at `/#trade-search` and treasury infrastructure at `/#payments`. Explore career history at `/#journey` and expertise at `/#skills`.

[Design and engineering](docs/adr/0001-static-portfolio.md) · [Test report and screenshots](docs/review/README.md) · [Project plan](tasks/plan.md)

## Local development

Use Node 24.13 or a compatible current Node 24 release, npm and the checked-in lockfile. No credentials or runtime services are required.

```sh
npm ci
npm run dev
```

The Vite dev server prints its address. Reload after editing the story fragment. Build and verify the exact distribution locally with the following commands.

```sh
npm run lint
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the preview](http://127.0.0.1:4173/). Vite handles local page previews. Use [Wrangler](#cloudflare-workers) for real redirect, caching and 404 semantics.

## Editing the site

| File | Ownership |
| --- | --- |
| `index.html` | Header, introduction, text portrait, profile links, contact information, canonical URL, social metadata and Person JSON-LD |
| `src/story.html` | About, two featured projects, career entries and skills. Vite inserts it at the story comment |
| `src/index.css` | Design tokens, layout, motion, page sections, breakpoints and manual overrides |
| `src/main.ts` | Native fragment navigation, controls, persistence, portrait modes and reading position |
| `src/portrait.ts` | Optional bitmap sampling, canvas glyphs and scanlines |
| `src/sound.ts` | Procedural control sounds |
| `public/` | Portrait artwork, share card, branding, licenses, metadata, fallback page and Cloudflare rules |

The navigation follows the document order. Keep the Experience link at `#journey` for existing bookmarks and the career entries inside `#roles` for the expand control. Use an `article` for each selected project and a `details` element with a descriptive summary for each role. Keep both projects readable in the first desktop view of Work. The former `#rates` and `#streams` links point to the ARQ and Luxoft summaries. Preserve existing IDs because bookmarks point to them. Test the direct fragment and both layouts. Review the current employer, numbers, job title, JSON-LD and share card together on each content change. Attribute team results accurately. Keep private documents, personal contact data beyond the published channels, internal systems and unpublished statistics out of the repository.

Use the 1100px and 660px WebP portraits on black. The public cap photo supplied the reference for the generated interpretation. The small engraved portrait remains as the load-error fallback. The Lo-Fi portrait in `index.html` is a 112-column, 60-line ASCII drawing. Preserve leading spaces and line breaks. Its face comes from the original profile, with edge lighting and shoulder detail from the new print. Hand-adjusted glyphs retain the highlights under the cap. Keep the 19-character scale and all three palettes in `src/main.ts` in sync. The CSS grid overlays nine shades of text. Verify every remix at both portrait sizes when editing it. The 1200×630 share image is composed from the rendered name, role, logo and portrait. Both fonts ship with their licenses. Static assets under `public` are copied verbatim, so never put source documents in that folder.

## Testing

```sh
npx playwright install chromium firefox webkit
npm test
npm run test:e2e
npm run test:visual
```

Playwright starts its own production preview on port 4174. The [e2e](https://e2e.com/docs/quickstart) runner starts a separate one on 4175 and downloads its matching Chromium build on first run. These checks use locators without an AI account. For an offline test machine, provision both sets of browsers beforehand. macOS Playwright Firefox gets an independent application directory in the project cache.

With the production preview running on port 4173, use `npm run profile` in another shell. Keep the computer idle during the run. Review per-run timings and encoded body bytes. The [validation notes](docs/review/README.md) describe the budget and interpretation.

### Visual checks

`npm run test:visual` compares the four [shared homepage references](docs/review/README.md#shared-screenshots) in the pinned Playwright Chromium on macOS. It also checks the other layouts, portrait remixes and reading paths, saving 24 screenshots for inspection in `test-results/`. Review them before the next Playwright run clears that directory. Font rendering varies across operating systems.

For pixel comparisons of all 28 views, create the extra references from a known good checkout **before editing**. Git ignores `docs/review/screens/local/`.

```sh
FULL_VISUAL=1 npm run test:visual -- --update-snapshots=missing
FULL_VISUAL=1 npm run test:visual
```

Run the second command again after editing. Inspect actual and diff images in `test-results/` before accepting changes. Use `npm run test:visual -- --update-snapshots` for intentional changes to the four shared images. Add `FULL_VISUAL=1` to refresh local references too. Review the changes and rerun the comparison.

## Cloudflare Workers

The existing `wrangler.jsonc` serves only `dist` on the apex and www domains. A local preview and packaging check require no production change.

```sh
npm run build
npx wrangler deploy --dry-run
npx wrangler dev --local --ip 127.0.0.1 --port 8789
```

Check the [Worker preview](http://127.0.0.1:8789/), `/lost`, `/terminal-icon.svg`, `/images/headshot.webp` and a fingerprinted asset. Cloudflare applies [redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) and [headers](https://developers.cloudflare.com/workers/static-assets/headers/) to static assets. Only versioned bundle files get immutable caching.

### Release and rollback

Production requires Dmytro’s explicit approval. Treat a push to a branch connected to Workers Builds as a potential deployment. Check the actual account, target Worker `dkoderinc-website`, current routes, build automation and dashboard settings before any upload. Keep the known-good Git revision and active Worker version ID together.

1. With an authorized local Wrangler identity, run `npx wrangler whoami` and `npx wrangler deployments list`. Record the serving version and any traffic split. If Builds owns production, follow that pipeline and avoid a second deploy.
2. For optional remote review, verify [preview visibility and isolation](https://developers.cloudflare.com/workers/previews/compare-workflows/) first. Version URLs can be public. With approval to upload, `npx wrangler versions upload` creates a version for review. Check its URL and retain the new ID. This is separate from changing live traffic.
3. For an approved manual release, `npx wrangler versions deploy` opens interactive selection. Choose the reviewed version, check the exact traffic allocation and confirm. Verify both domains, the navigation, preference retention, contact links, social image and response status codes. Leave DNS alone.
4. If rollback is authorized, run `npx wrangler rollback PREVIOUS_VERSION_ID` with the recorded serving version. Confirm the deployment list again and repeat the same smoke checks. For an earlier split, restore the original allocation through versions deploy. A [Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) does not restore DNS or data. No bindings or database migrations are part of this design.

Wrangler is retained because this project already uses it. A future [cf migration](https://developers.cloudflare.com/cf/wrangler/migrate/) can be assessed separately from the design release.
