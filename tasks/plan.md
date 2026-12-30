# dkoderinc.com / 2027

Local branch design/2027. Base 745fbb6 on main. No pushes, production, DNS changes, purchases or remote writes. Keep CV documents outside this repository.

- [x] Inventory, audit, privacy and competing directions. See decisions below.
- [x] Contract, story, responsive and QA plan.
- [x] Replace terminal shell. Build both modes, art, interaction and sound.
- [x] Three-engine testing, visual and independent reviews, performance, accessibility and fixes.
- [x] Working local preview, Cloudflare packaging and maintenance notes.

## Decisions and evidence · 2026-12-29

The live page and source at 745fbb6 have one root URL, a cap portrait, command suggestions, man-page humor, short sounds, Matrix rain and four useful public contact links. The slow boot and an invented shell put discovery ahead of the person. The CV and publication-ready achievements support specific work on how to wait, switch sources, and stop stale price streams. Keep contact details from the public site only. No raw CV, private appendix, location, availability, or tracking.

| Direction | Reward | Cost | Decision |
| --- | --- | --- | --- |
| River of rates | A navigable topographic stream mapped to the career | Abstract on first contact, implies access to live data, competes with reading | Reject |
| DMYTRO(1) | Dense, keyboard-friendly manual with real links and disclosures | Weak visual introduction alone | Give it a complete Lo-Fi edition |
| Self-portrait in code | A recognizable human emerges from the phosphor glyphs of the old site. Change how the same data renders and explore when payments move | Needs art direction and a cheap fallback | Enhanced. Static portrait first, local rendering on demand |

[Felix Rieseberg](https://felixrieseberg.com/) pairs tactile media with software nostalgia and immediate alternate paths. Keep the specificity, skip physical devices and intro time. [Mechanical Watch](https://ciechanow.ski/mechanical-watch/) lets readers manipulate the actual idea. Use a small payment example. [The Deep Sea](https://neal.fun/deep-sea/) makes the scroll axis meaningful. Use real years, short summaries and native disclosure. [Figma's 2026 survey](https://www.figma.com/resource-library/web-design-trends/) and [Webflow](https://webflow.com/blog/web-design-trends) inform experiments with tactile texture and responsive type. Treat 2027 as a design brief, not a forecast.

## Contract

Visitors evaluating Dmytro see his name, role, field, work and contact paths immediately. Readers can deep-link to both visible articles and expand each career entry. Native scroll, links and disclosure always work. Mode switching keeps the reading position and open state. Enhanced on first visit. Lo-Fi avoids any large images or font downloads. Sound silent until explicitly enabled. No continuous decorative render loop. No dynamic content source, empty list, login or account states. The text is present while loading. Missing script, canvas, image, audio, storage or reduced motion must not prevent reading. Persistent preferences where possible.

Target 320x568, 390x844, 768x1024 and 1440x900 plus landscape. Keyboard, touch, pointer, readable at zoom, visible focus, automated contrast and accessibility checks plus visual review. Test Chromium, Firefox, WebKit and throttled Chromium. Cold first-view transfer caps 200 KiB mobile Enhanced, 370 KiB desktop Enhanced, 45 KiB Lo-Fi. Target LCP <=2.5s, CLS <=0.10, INP <=200ms at field p75. Lab evidence is a proxy only.

## Team and tools

Lead owns art, build, interaction, sound and integration. Editorial agent owns verified story fragment. QA agent owns cross-browser suite and lab probe. Independent critic reviews the actual render. Local tool inventory included Git, Node 24, npm, Vite, WebP tools, Rex, Chromium/Playwright, Chrome DevTools, IDE, GitHub, Context7, web research, imagegen, Sound, and ECC, Superpowers, Ponytail and Cloudflare skills. No ultracode control exposed. No additional hosted services needed.

- [ECC](https://ecc.tools/) offers agent skills, research, planning, review and orchestration. Use its local design and browser checks, the built-in agent team and a tracked plan. No GitHub app install.
- [e2e](https://e2e.com/) supports deterministic and optional model-driven tests, including Playwright on the web. Two visitor journeys run through the local web engine without a model. Direct [Playwright](https://playwright.dev/docs/test-snapshots) and axe give deterministic browser, screenshot and accessibility coverage here.
- [lati.do](https://lati.do/) is a browser DAW with MIDI, samples, WAV export and an agent bridge. It would help with a scored piece. Short, responsive switch sounds need only [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). Avoid music, loops and a remote service.
- Keep Vite, TypeScript and the existing [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/) deployment. One static document avoids hydration, SSR, API calls and content drift. Native document navigation preserves the existing URL.

## Completion log

- A failing mode test against the old production build established the baseline. Three further failures covered bookmarking, missing portrait actions and the payment example.
- The implementation kept the static Worker path, replaced the React shell, preserved root navigation and added permanent fragment targets. See the [architecture decision](../docs/adr/0001-static-portfolio.md).
- Review rounds covered the cap and type, layout shifts, anchored navigation, delayed optional code, contact access, disabled storage, Lo-Fi layout, portrait parity and payment diagrams. See the [final validation evidence](../docs/review/README.md).
- Vite preview verified at http://127.0.0.1:4173/ in the dedicated Rex session named dkoderinc 2027 preview. Rebuild with npm run build after changes. No remote publication. The remaining production decision belongs to Dmytro.

## Review cycle · Portrait and profile

- [x] Compare the original engraved profile with the third remix and test multiple ASCII densities. Use fixed scanlines with variable weight and brightness. Retain the original cap, face and smile in a new 112×60 Lo-Fi print.
- [x] Lead with treasury payments. Put the personal Claude Code setup under tools, qualify Python and describe concurrency broadly. Show teamwork through specific examples. Keep provider counts in the case body. Use X and update the public profile link.
- [x] Review [Jacek Spólnik’s profile](https://spolnik.github.io/AboutMe/) for the way it separates responsibilities, career history and skills. Give Dmytro’s About section the first chapter. Keep direct access to interactive work, add one control for reading every role, and separate collaboration from engineering skills.
- [x] Verify the revised reading paths, all portrait states, accessibility checks, screenshots, mobile budgets and local Cloudflare package. See the [review report](../docs/review/README.md).
- [x] Refine About to lead with payments and FX experience since 2007 and the scope of treasury engineering at ARQ. Keep the applied mathematics degree without naming the institution or its city. Check the published HTML and earlier roles in both editions.
- [x] Show the demands of fintech through the rollout of ARQ’s shared exchange rate feed. Keep education and languages in Skills so About focuses on engineering decisions and responsibility for live systems.
- [x] Broaden the introduction and search previews to distributed systems. Connect the profile to work across industries and describe fintech as the current focus. Remove the rollout anecdote from About, keep the interactive FX case in Selected Work and link [ARQ USDs](https://reserves.bridge.xyz/usds_arq) to Bridge’s public reserves page.

## Editorial review · 29 December 2026

- [x] Compare [Jacek’s profile](https://spolnik.github.io/AboutMe/) with the current reading path. Have editorial, design and evidence reviewers challenge which details deserve space. Verify technical leadership against the CV and the streaming search presentation. Keep private materials out of the repo.
- [x] Lead with hands-on engineering and show two decisions through the work. Make UBS Neo FX and ARQ visible together. Retire both diagrams, provider counts and the separate teamwork anecdotes. Keep Glia only in the chronology.
- [x] Preserve fragment links, keyboard access, both modes and the reading position. Review the rendered result independently, test the revised visitor journeys, update screenshots, check performance and verify the local build.

The two articles replace the earlier interactive cases. The former rate and price stream bookmarks open the corresponding experience entries. Independent testing also identified lost reading position after switching modes or returning through history. The [updated report](../docs/review/README.md) records the fixes, the Firefox audio limitation and the final checks.

## Experience copy · 30 December 2026

- [x] Compare the older CV with the current one. Keep the approved ARQ entry, dates, roles and other sections intact.
- [x] Clarify the six earlier roles. Give each a purpose and a specific contribution, distinguish work at Luxoft from the later role at UBS, and keep Glia brief.
- [x] Review the expanded timeline in both editions, check the copy against the sources, verify the production build and update the preview.

The portal and mobile payments API at Infopulse were separate projects. Project leadership applies to the portal. The Luxoft bookmark now checks the price subscription paragraph specifically. The expanded timeline fit at 320, 390, 768 and 1440 pixels in both editions. All 87 browser tests, 24 screenshot comparisons and two visitor journeys passed.

## ARQ team clarification · 30 December 2026

- [x] Use Dmytro’s correction as the source for the team name, Finance. Update About, Selected Work and Experience together. Describe treasury, invoice payment automation, the ledger and reconciliation as team responsibilities. Credit Dmytro for the USDs integration and his contributions to exchange rates and accounting, and credit the payout migration to the team.
- [x] Match Selected Work to the timeline’s newest-first order. Show ARQ before UBS Neo FX in both editions and preserve both project bookmarks.
- [x] Use that same order in About. Keep the personal introduction, follow it with current responsibility at ARQ, then move from technical leadership on Neo FX to earlier pricing and execution work. Check that the project links follow the order of Selected Work.

## Glia experience · 30 December 2026

- [x] Keep Glia in the timeline only. Both CVs support standardising historical backfills across services. The older CV also ties the SQL work to better reporting accuracy. Check the expanded entry in both modes from 320 to 1440 pixels.

## Contact · 30 December 2026

- [x] Match the introduction’s Email label and retain the same mail link. Put the channel icons at the right edge in Enhanced so the X logo and label sit apart. Show the outgoing arrow on hover and keyboard focus. Keep the arrows in Lo-Fi. Check both modes at 320, 390, 768 and 1440 pixels.
- [x] Match the introduction’s order in Get in touch. List GitHub, LinkedIn and Email, followed by X. Keep the highlight on the email link regardless of its position.

## Expertise · 30 December 2026

- [x] Remove GitLab CI. Replace Tooling with Testing and AI coding tools. Pair Testcontainers with WireMock from the supporting CV materials. Include Codex alongside Claude Code and name skills, subagents and MCP integrations. Check both modes at seven sizes from 320 to 1440 pixels. Tighten the mobile spacing so the Skills bookmark shows all eight rows at 390 × 844.
- [x] After review, remove the Testing row to keep Expertise focused on broader capabilities. Leave Backend and AI coding tools unchanged. Restore the original mobile spacing. All seven rows fit at the Skills bookmark at 390 × 844 in both modes.

## Remix portrait · 30 December 2026

- [x] Reorder both sequences to 2 → 3 → 1. Keep the two editions at the same position and preserve the original artwork. Check the opening frame, progress marks, keyboard and touch wraparound. Prevent the static print from flashing during startup and retain it if rendering fails.
- [x] Account for late font loading when restoring bookmarks. Twelve fresh Firefox sessions retained Contact across mode switches. All 87 browser tests, 28 screenshots and two visitor journeys passed. Record the separate canvas timings in the review report.

## Opening line · 30 December 2026

- [x] Compare five lines in both editions. Choose “Software is my craft” to introduce Dmytro’s approach to engineering. The next sentence describes what he builds. Keep the current position in Experience, search metadata and the share card.
- [x] Follow the headline with “I design and build distributed systems that last.” Use the same sentence in the social preview description and keep the ARQ line unchanged.
- [x] Use Dmytro’s choice, “Software engineer · Tinkerer”, in both editions. Keep the introduction and formal job title unchanged.

## Visual references · 30 December 2026

- [x] Keep phone and desktop homepages for both editions in Git. Capture the other 24 views locally and preserve optional pixel comparisons for every view. Leave existing branch history intact.
