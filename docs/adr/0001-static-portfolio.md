# 0001 · One static document with optional rendering

Accepted on 29 December 2026 for the 2027 redesign.

## Context and decision

Dmytro’s work spans payment checks and safe changes to live systems. A reader should be able to see the conditions of a payout or change the source behind a quote, then follow the related career history. Both editions need the same facts, stable URLs, quick first paint and no entry sequence.

Use Vite to assemble semantic HTML at build time. Keep TypeScript for focused behavior and use native fragment navigation, links and disclosure. The browser handles history. Open details, checkboxes and the selected example remain in the document during a mode change. The script aligns the current reading target again after the layout changes. Local storage remembers mode and sound if available.

## Alternatives and trade-offs

| Option | Benefit | Cost |
| --- | --- | --- |
| Retain React terminal | Mature command handlers and old tests | Client rendering and invisible content during startup, duplicate command variations and a simulation visitors need to learn |
| Add server rendering or a content backend | Useful for frequent multi-author updates | Runtime and publishing complexity for infrequent personal edits |
| Interactive 3D scene | Spatial exploration and lighting | Extra GPU, mobile battery and fallback work for an identity built from flat glyphs |
| Static HTML plus canvas | One source, native reading without scripting, static edge delivery | HTML is hand-authored and artwork updates include a text rendition |

The old terminal component tests went with the retired UI. Browser tests cover the replacement’s real DOM, controls and preference behavior. Development tools stay outside the deployed bundle. No analytics, cookies, external font connections or visitors’ financial data. The example controls are illustrative and transmit nothing.

## Design system

- **Color.** Pine black `#060a09`, paper `#f0f5f2`, secondary text `#aab8b2`, phosphor `#79ffbb`. The manual uses a softer green `#a5e8a7`. Current and selected states pair color with a dot, outline, check, dashed path, underline or text.
- **Type.** Variable Geist provides compact name and section typography. Monaspace Neon carries prompts, labels and dates. The manual uses the system monospace stack and an 88-character maximum measure. The green cursor and pixel DK mark tie both editions to the original.
- **Composition.** A wide split at the opening gives way to a sticky section label and readable detail column. Labels align with the content as the reader moves down. The main container caps at 1320px. Narrow screens stack art and copy. A short landscape layout pairs them again. A menu replaces the full navigation below 961px.
- **Interaction.** About connects the introduction to three past roles, the treasury project and the public ARQ USDs reserves page. A native summary opens each story. The Experience control opens or closes every role, while Skills links teamwork examples back to the relevant roles. The payment example connects two independent approvals and a balance check to one outcome. The FX diagram compares the feed before and after the chosen instant. No actual prices, balances or durations are simulated. The footer provides a direct route back.
- **Artwork.** A softly masked WebP print and faint dot field carry the first paint. The Enhanced chunk samples a 180×180 grid only when needed. Averaging 4×4 samples per cell reduces aliasing across engines. The ASCII renderer varies the character, ink and a dim background. The third print varies line weight and brightness within fixed bands so the lips and eyes remain in place. A pointer deposits finite trails that expire in 860ms. Lo-Fi lays out a 112×60 ASCII portrait in nine aligned shades. Binary and block remixes reuse the same tones without canvas or images.
- **Motion and feedback.** Short state changes, 240ms detail reveals and 280ms image transitions. Reduced motion keeps the states and suppresses travel, trails and fades. No automatic soundtrack. A 105ms decaying waveform combines a switch body, a second resonance and a brief noise impulse. Sound is off by default. The stored opt-in still needs a control interaction before playback.
- **Boundaries.** Text and links survive script or graphics failure. With JavaScript disabled the supplemental examples and preference controls are absent. An unsupported canvas leaves the static print. A cold manual load avoids portrait bitmaps, the graphics module and web fonts. It cannot undo bytes already fetched before a switch.
