# Release checks · 29–30 December 2026

The release candidate runs locally on the `design/2027` branch. The tests below used the production build on macOS 27.3.1, Apple silicon, Node 24.13. No remote Worker version was created.

## Results

| Check | Evidence |
| --- | --- |
| TypeScript, Vite and ESLint | `npm run build` and `npm run lint` exited successfully. The main JS bundle was 3.15 kB gzip and the optional portrait module 1.33 kB gzip. |
| Playwright | 87 passed, 29 per engine on Chromium 161, Firefox 162 and WebKit 27.2. [Site tests](../../e2e/site.spec.ts) and [interaction tests](../../e2e/experience.spec.ts) |
| e2e.com | [Two visitor journeys](../../tests/visitor.e2e.ts) passed on the web engine's own Chromium. Tested the ARQ role link and direct access to both case studies. No paid model calls. |
| Visual comparison | Nine [scenarios](../../e2e/visual.spec.ts) cover 28 screenshots, including all six portrait styles at two sizes. |
| Cloudflare | Wrangler 4.177.0 packaged the final distribution with no bindings and exited on `--dry-run`. In the earlier routing check the local Worker returned HTTP 200 on the root, share image, robots and sitemap, 301 for two old assets, and the custom 404 for a missing URL. A fingerprinted script had the expected one-year immutable cache. |
| Manual checks | Checked the public GitHub destination in Chromium, identity and contact URLs against the original site, direct fragments, pointer trails, disclosure, keyboard traversal, mobile menu and reading position across edition changes. After a pointer sweep the trail canvas returned to zero illuminated pixels within one second. |

## Performance

[Raw mobile runs](mobile.json) use a cold browser context per load on the local Vite production preview. Chromium at 390×844, DPR 2, touch, CPU slowed 4×, 150ms latency, 1.6 Mbps down and 0.75 Mbps up. Timing cells are medians of three runs. Encoded body sizes include the document and its loaded resources, excluding headers.

| Mode | Transfer / cap | FCP | LCP | CLS | First menu input duration |
| --- | --- | --- | --- | --- | --- |
| Enhanced mobile | 160.0 / 200 KiB | 444 ms | 444 ms | 0.00116 | 16 ms |
| Lo-Fi mobile | 15.9 / 45 KiB | 456 ms | 456 ms | 0 | 16 ms |
| Enhanced desktop, 1440×900 | 298.8 / 370 KiB | — | — | — | — |

The Enhanced LCP occurred before the opening canvas was ready. In three separate cold loads under the same mobile conditions, the first animation frame with the ASCII canvas visible arrived at 1,394, 1,384 and 1,389 ms. No earlier frame showed the Matrix print.

The desktop sample was an unthrottled cold visit to the local preview, 305,961 encoded bytes. The Lo-Fi browser test also checks that no web font or portrait bitmap loads on a cold manual visit.

The first Enhanced mobile run had a CLS of 0.123. Two late changes moved the introduction. Reserving the control row and sizing the introduction independently of the fallback font reduced it to about 0.001. Deferred canvas work, bounded pointer trails, the smaller mobile image and static reading mode limit ongoing rendering cost.

The [Core Web Vitals](https://web.dev/articles/vitals) targets are LCP at most 2.5 seconds, CLS at most 0.10 and INP at most 200 ms at the field 75th percentile. The lab test measures one input event. Field INP, performance on physical phones, sustained heat and battery impact remain unmeasured.

## Accessibility and visual review

Axe ran in each engine with every story expanded in both modes. The selected WCAG A and AA rules through 2.2 reported zero violations after fixing the audio label. Independent keyboard checks at widths 320, 390 and 1280 found no obscured focused elements. Tests cover keyboard disclosure, touch, history, retained controls, denied storage, reduced motion, unavailable graphics, network-delayed rendering code and script-free access. Audio tests observed a nonzero synthesized buffer scheduled on activation and no extra buffer while muted. In headless Firefox the audio context remained suspended during an output probe. A separate test checks that stale clicks disconnect when audio is unavailable. The tests do not establish audible playback.

The editorial review focused the profile on hands-on technical leadership. Both featured projects are visible without interaction at 1280×800. The UBS case explains how incoming changes match active searches. The ARQ case shows how a shared interface helped the team extend treasury payments. Both editions omit the earlier diagrams and standalone collaboration examples.

Independent checks caught a delayed portrait import, incorrect history restoration, a landscape header overlap and lost reading position at the end of the shorter edition. Regression tests cover each. After the fixes a separate browser pass checked 11 bookmarks and nine reading positions in each of three engines at six sizes, from 320×568 to 1440×1080. All 198 bookmark and 162 reading-position round trips passed. The full suite above ran again after final copy edits.

This is an automated and manual accessibility review against [WCAG 2.2](https://www.w3.org/TR/WCAG22/). A screen-reader walkthrough with VoiceOver or NVDA, physical touchscreen testing and subjective listening on varied speakers remain outside the evidence. WebKit here is the Playwright engine. LinkedIn and X destinations match the public site, but login-dependent profile content and external uptime were not verified. No email was sent.

| Viewport | Enhanced | Lo-Fi |
| --- | --- | --- |
| 320×568 | [Small phone](screens/Enhanced-320.png) | [Manual](screens/Lo-Fi-320.png) |
| 390×844 | [Phone](screens/Enhanced-390.png) | [Manual](screens/Lo-Fi-390.png) |
| 568×320 | [Landscape](screens/Enhanced-568.png) | [Manual](screens/Lo-Fi-568.png) |
| 768×1024 | [Tablet](screens/Enhanced-768.png) | [Manual](screens/Lo-Fi-768.png) |
| 1440×900 | [Desktop](screens/Enhanced-1440.png) | [Manual](screens/Lo-Fi-1440.png) |

[About](screens/about.png) · [Expanded roles](screens/roles.png) · [Skills](screens/skills.png)

[Selected work](screens/work.png) · [UBS search on mobile](screens/trade-search.png) · [Lo-Fi work](screens/work-lofi.png) · [ECC design evidence](evidence.json)

### Portrait review

The original third remix displaced bright scanlines across one another. Each line now stays in its own band. A second review caught speckling on Firefox and WebKit and the loss of midtones on small screens. All three engines were visually checked after the sampling change. The ASCII print uses a dim background behind the glyphs. The Lo-Fi prints are text only, with nine shades to retain the facial features when the alphabet changes. The screenshot tests catch future rendering changes. Personal likeness remains a judgment for Dmytro.

The 30 December update puts the most digital portrait first. The progress marks and screen reader announcement follow the same position across both editions.

| Edition | Viewport | First | Second | Third |
| --- | --- | --- | --- | --- |
| Enhanced | 390×844 | [ASCII](screens/ASCII-390.png) | [Scanlines](screens/Scanlines-390.png) | [Matrix](screens/Matrix-390.png) |
| Enhanced | 1440×900 | [ASCII](screens/ASCII-1440.png) | [Scanlines](screens/Scanlines-1440.png) | [Matrix](screens/Matrix-1440.png) |
| Lo-Fi | 390×844 | [Binary](screens/Binary-390.png) | [Blocks](screens/Blocks-390.png) | [ASCII](screens/Lo-Fi-ASCII-390.png) |
| Lo-Fi | 1440×900 | [Binary](screens/Binary-1440.png) | [Blocks](screens/Blocks-1440.png) | [ASCII](screens/Lo-Fi-ASCII-1440.png) |
