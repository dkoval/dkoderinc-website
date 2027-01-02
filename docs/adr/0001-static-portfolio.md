# 0001 · One static document with optional rendering

Accepted on 29 December 2026 for the 2027 redesign.

## Context and decision

Dmytro combines technical direction with hands-on engineering. Readers can see his role and the design decisions behind live trade search at UBS and treasury payments at ARQ before opening the career timeline. Both editions need the same facts, stable URLs, quick first paint and no entry sequence.

Use Vite to assemble semantic HTML at build time. Keep TypeScript for focused behavior and use native fragment navigation, links and disclosure. The browser handles history. Both projects remain visible, and the career entries retain their expanded state during a mode change. The script aligns the current reading target again after the layout changes. Local storage remembers mode and sound if available.

## Alternatives and trade-offs

| Option | Benefit | Cost |
| --- | --- | --- |
| Retain React terminal | Mature command handlers and old tests | Client rendering and invisible content during startup, duplicate command variations and a simulation visitors need to learn |
| Add server rendering or a content backend | Useful for frequent multi-author updates | Runtime and publishing complexity for infrequent personal edits |
| Interactive 3D scene | Spatial exploration and lighting | Extra GPU, mobile battery and fallback work for an identity built from flat glyphs |
| Static HTML plus canvas | One source, native reading without scripting, static edge delivery | HTML is hand-authored and artwork updates include a text rendition |

The old terminal component tests went with the retired UI. Browser tests cover the replacement’s real DOM, controls and preference behavior. Development tools stay outside the deployed bundle. No analytics, cookies, external font connections or visitors’ financial data.

## Design system

- **Color.** Pine black `#060a09`, paper `#f0f5f2`, secondary text `#aab8b2`, phosphor `#79ffbb`. The manual uses a softer green `#a5e8a7`.
- **Navigation.** A steady underscore marks the current section in both editions. Enhanced adds two drawings per menu link on a 16×16 pixel grid. The second appears on hover, keyboard focus or selection. The label stays in place. Lo-Fi keeps just the menu text and cursor.
- **Return to top.** Once the reader leaves Home, the footer link floats as a small Top key in the right margin. On compact layouts the sticky header’s home link shows the key until the footer link is fully visible. This keeps the text and timeline controls clear. Both links target `#home` and work without scripting.
- **Experience.** Each employer has a pixel mark drawn on a 16-unit-high SVG grid. Enhanced places the marks along a vertical timeline. Lo-Fi connects them like entries in a UNIX directory tree. The first role is current. Keep the marks decorative and put the company name, dates and title in the summary text.
- **Type.** Variable Geist provides compact name and section typography. Monaspace Neon carries prompts, labels and dates. The manual uses the system monospace stack and an 88-character maximum measure. The green cursor and pixel DK mark tie both editions to the original.
- **Composition.** A wide split at the opening gives way to a sticky section label and readable detail column. Labels align with the content as the reader moves down. The main container caps at 1320px. Narrow screens stack art and copy. A short landscape layout pairs them again. A menu replaces the full navigation below 961px.
- **Section endings.** Lo-Fi separates chapters with dashed rules. Enhanced shows five 1120×160 illustrations outside the sticky headings. A code editor and the cap from the portrait set the scene. After the bridge, a signal travels from a telecom mast to office towers, tracing Dmytro’s path from telecom to fintech. A server aisle represents distributed systems. Radio dishes close the sequence. Keep focal details within the central 470 pixels for phone crops. Each image replaces an ASCII fallback once loaded. Edit the fallbacks in a monospace font and keep each line under 60 characters.
- **Interaction.** About links directly to the two selected projects and the public ARQ USDs reserves page. Each project explains one engineering decision. An earlier version gave two diagrams more prominence than the technical lead role. Removing them keeps both stories visible at desktop sizes and avoids extra controls on mobile. Native disclosures reveal the career details. Experience also offers one control to expand every role. Old project links now open the relevant role. Mode switching tracks the current article or paragraph and remembers the reader’s place if the shorter edition reaches the footer.
- **Artwork.** Enhanced opens with ASCII, moves to Scanlines and ends with the Matrix print. The renderer averages 4×4 samples per cell of a 180×180 grid. It blends finer detail from the same print around the eyes so each reflection stays distinct from the eyelid. A faint underprint preserves facial contours between glyphs. Scanlines vary in thickness and brightness. At fewer than three device pixels per row the renderer pairs scanlines and filters the image to prevent banding. A pointer deposits finite trails that expire in 860ms.
- **Lo-Fi portrait.** Vite inlines [one 360×300 text drawing](../../src/lofi-portrait.txt) based on the Enhanced Scanlines portrait. It doubles as the plain-text fallback. The SVG renderer keeps the fine shading under a 120×75 character grid so the eye reflections and smile survive the change in type. Binary repeats the bits of “Dmytro Koval” through the nonblank cells. Blocks adds horizontal scanlines. ASCII picks one character per 3×4 cell, including an asterisk in each eye. All three use `#a5e8b3`.
- **Portrait controls.** Remix portrait cycles through the three prints. Each bar selects a print directly, with a 44×44 px target on touchscreens. The bars form one radio group for arrow-key navigation. Switching editions preserves the selected position and updates the style names.
- **Motion and feedback.** Short state changes, 240ms detail reveals and 280ms image transitions. Reduced motion keeps the states and suppresses travel, trails and fades. No automatic soundtrack. A 105ms decaying waveform combines a switch body, a second resonance and a brief noise impulse. Sound is off by default. The stored opt-in still needs a control interaction before playback.
- **Boundaries.** Text and links survive script or graphics failure. With JavaScript disabled, the preference controls and bulk expander are absent. Both project articles and individual role disclosures remain available. An unsupported canvas leaves the static print. A cold manual load avoids portrait bitmaps, the graphics module and web fonts. It cannot undo bytes already fetched before a switch.
