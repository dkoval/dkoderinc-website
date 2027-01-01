import { initSound } from './sound';
import type { DrawPortrait } from './portrait';

const root = document.documentElement;
const menu = document.querySelector<HTMLButtonElement>('#menu')!;
const nav = document.querySelector('nav')!;
const links = [...nav.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section')];
const choices = document.querySelectorAll<HTMLButtonElement>('[data-choice]');
const header = document.querySelector('header')!;
const brand = header.querySelector<HTMLAnchorElement>('.brand')!;
const backTop = document.querySelector('.back-top')!;

function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target as Node)) setMenu(false);
  // A second visit to the same fragment does not emit hashchange.
  const link = (event.target as Element).closest('a[href^="#"]');
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!modified && link?.getAttribute('href') === location.hash) openTarget();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!(event.target as Element).closest('header')) setMenu(false);
});

// Several sections can share the last scroll position on a tall screen.
const atPageEnd = () => Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
let clampedAnchor: Element | undefined;

function readingAnchor(keepParagraph = false) {
  const top = header.offsetHeight;
  const atEnd = atPageEnd();
  if (!atEnd || clampedAnchor?.closest('details:not([open])')) clampedAnchor = undefined;
  if (clampedAnchor) return clampedAnchor;
  const target = document.querySelector('main :target');
  if (target) {
    const y = target.getBoundingClientRect().top;
    // Include the gap below the header and the extra space above project headings.
    if (y >= top - 5 && (y <= top + 40 || (atEnd && y < innerHeight))) return target;
  }
  if (atEnd) return sections.at(-1)!;
  // During a mode change, preserve text at the reading edge even if the
  // navigation already highlights the next chapter.
  if (keepParagraph) {
    for (const item of document.querySelectorAll('main .prose p, main dd')) {
      if (item.closest('details:not([open])')) continue;
      const rect = item.getBoundingClientRect();
      if (rect.top <= top + 16 && rect.bottom > top + 8) return item;
    }
  }
  const line = Math.max(top + 20, innerHeight * 0.27);
  const index = sections.findLastIndex((item) => item.getBoundingClientRect().top <= line);
  const section = sections[index] ?? sections[0];
  // The reading line can fall on a landscape after the preceding text is gone.
  if (section.getBoundingClientRect().bottom <= top) return sections[index + 1] ?? section;
  return (
    [...section.querySelectorAll('article, details')].find((item) => {
      const rect = item.getBoundingClientRect();
      return rect.top <= line && rect.bottom > top + 10;
    }) ?? section
  );
}

function updateReturnLink(reading: boolean) {
  // When the menu replaces desktop navigation the gutter is too narrow.
  const compact = menu.offsetWidth > 0;
  const hadFocus = document.activeElement === backTop && backTop.classList.contains('top-key');
  backTop.classList.toggle('top-key', reading && !compact);
  const inHeader = reading && compact && backTop.getBoundingClientRect().bottom > innerHeight;
  if (brand.classList.contains('return') !== inHeader) {
    brand.classList.toggle('return', inHeader);
    brand.setAttribute('aria-label', inHeader ? 'Back to top' : 'dkoderinc home');
  }
  // Don't strand keyboard focus in an offscreen footer on resize or Home.
  if (hadFocus && (inHeader || !reading)) brand.focus({ preventScroll: true });
}

function highlight() {
  const section = readingAnchor().closest('section')!;
  updateReturnLink(scrollY > 0 && section !== sections[0]);
  for (const link of links) {
    if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('resize', () => {
  // Don't reopen the drawer when a tablet rotates back to portrait.
  if (nav.classList.contains('open') && !menu.offsetWidth) setMenu(false);
  highlight();
});

function openTarget() {
  clampedAnchor = undefined;
  const target = document.querySelector('main :target');
  // The former #rates and #streams bookmarks now point to role summaries.
  const role = target?.closest('details');
  if (role) role.open = true;
  // After Back or a reload, stored pixels may belong to the other edition.
  (role ?? target)?.scrollIntoView({ behavior: role ? 'instant' : 'auto' });
  highlight();
}
window.addEventListener('hashchange', () => requestAnimationFrame(openTarget));
// A late font swap can move the end of the page away from a Contact bookmark.
window.addEventListener('pageshow', async () => {
  await document.fonts.ready;
  requestAnimationFrame(openTarget);
});

const remix = document.querySelector<HTMLElement>('.remix')!;
const ascii = document.querySelector<HTMLElement>('.ascii')!;
const textPrint = ascii.textContent!;
// The two asterisks replace Z in the ASCII edition only. Binary and Blocks
// use the original brightness of those cells.
const original = textPrint.replaceAll('*', 'Z');
const tones = ' .:-=+tioxwk0Z8W%#@';
const portraits = [
  { enhanced: 'ASCII', lofi: 'Binary', palette: ' 100110100111010100' },
  { enhanced: 'Scanlines', lofi: 'Blocks' },
  { enhanced: 'Matrix', lofi: 'ASCII', palette: tones },
] as const;
let position = 0;
let drawPortrait: DrawPortrait | undefined;
let blocks: SVGSVGElement | undefined;

const picker = remix.querySelector('.ticks')!;
const portraitChoices = portraits.map((_, index) => {
  const choice = document.createElement('input');
  choice.type = 'radio';
  choice.name = 'portrait-style';
  choice.onchange = () => selectPortrait(index);
  picker.append(choice);
  return choice;
});

// A fallback font can give ░▒▓█ different widths from spaces. Place the cells
// on the original text grid and group them by tone to keep the DOM small.
function blockPortrait() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const rows = original.split('\n');
  svg.setAttribute('viewBox', `0 0 112 ${rows.length}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.height = `${rows.length}lh`;

  const paths = Array<string>(tones.length).fill('');
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < row.length; x++) {
      const level = tones.indexOf(row[x]);
      if (level > 0) paths[level] += `M${x} ${y}h1v1h-1z`;
    }
  }

  // Opaque shades prevent bright seams between adjacent cells in WebKit.
  const canMix = CSS.supports('color', 'color-mix(in srgb, black, white)');
  for (const [level, cells] of paths.entries()) {
    if (!cells) continue;
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', cells);
    const tone = (level / (tones.length - 1)) ** 1.28;
    if (canMix) path.style.fill = `color-mix(in srgb, currentColor ${tone * 100}%, var(--bg))`;
    else path.style.fillOpacity = String(tone);
    svg.append(path);
  }
  return svg;
}

function typesetPortrait() {
  const portrait = portraits[position];
  ascii.dataset.style = portrait.lofi;
  if (portrait.lofi === 'Blocks') {
    blocks ??= blockPortrait();
    ascii.replaceChildren(blocks);
    return;
  }

  // Binary and ASCII use one text layer per pair of tones.
  const { lofi, palette } = portrait;
  const grid = lofi === 'ASCII' ? textPrint : original;
  const layers = Array.from({ length: 9 }, (_, i) => {
    const layer = document.createElement('span');
    const tone = (i + 1) / 9;
    layer.style.opacity = String(lofi === 'ASCII' ? tone ** 0.78 : tone);
    layer.textContent = grid.replace(/\S/g, (glyph) => {
      if (glyph === '*') return i === 8 ? '*' : ' ';
      const level = tones.indexOf(glyph);
      return Math.ceil(level / 2) === i + 1 ? palette[level] : ' ';
    });
    return layer;
  });
  ascii.replaceChildren(...layers);
}

function renderPortrait() {
  const mode = root.dataset.mode === 'lofi' ? 'lofi' : 'enhanced';
  const portrait = portraits[position];
  remix.hidden = mode === 'enhanced' && !drawPortrait;
  remix.dataset.style = String(position);
  portraitChoices.forEach((choice, index) => {
    const name = portraits[index][mode];
    choice.setAttribute('aria-label', name);
    choice.title = name;
    choice.checked = index === position;
  });
  remix.querySelector('.render-name')!.textContent = portrait[mode];
  if (mode === 'lofi') typesetPortrait();
  else drawPortrait?.(portrait.enhanced);
}

function selectPortrait(index: number) {
  position = index;
  renderPortrait();
}

remix.querySelector('button')!.onclick = () => selectPortrait((position + 1) % portraits.length);

function portraitReady(draw?: DrawPortrait) {
  drawPortrait = draw;
  root.classList.remove('portrait-pending');
  renderPortrait();
}

// A hidden lazy image can still be revalidated on a Lo-Fi reload. Give the
// browser the URL only near a visible print and keep the text if it fails.
function loadScenes(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
  for (const { target, isIntersecting } of entries) {
    const url = target.getAttribute('data-scene');
    if (!isIntersecting || !url || root.dataset.mode !== 'enhanced') continue;
    observer.unobserve(target);
    target.removeAttribute('data-scene');
    const image = new Image();
    image.alt = '';
    image.onload = () => target.prepend(image);
    image.src = url;
  }
}

// Skip the previous print under the sticky header on direct chapter visits.
const scenes = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver(loadScenes, { rootMargin: '-104px 0px 240px' })
  : null;

// A slow print must not delay pageshow and restore a bookmark after the
// visitor has already started scrolling.
function watchScenes() {
  if (!scenes || document.readyState !== 'complete') return;
  if (root.dataset.mode === 'lofi') scenes.disconnect();
  else document.querySelectorAll('[data-scene]').forEach((item) => scenes.observe(item));
}
window.addEventListener('load', watchScenes);

function updateMode() {
  const mode = root.dataset.mode;
  choices.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.choice)));
  renderPortrait();
  watchScenes();
  if (mode === 'enhanced' && !drawPortrait) {
    import('./portrait')
      .then(({ mount }) => {
        if (root.dataset.mode === 'enhanced') mount(portraitReady);
      })
      .catch(() => portraitReady());
  }
}

choices.forEach((button) => {
  button.onclick = () => {
    const next = button.dataset.choice!;
    if (next === root.dataset.mode) return;
    const anchor = readingAnchor(true);
    const previousTop = anchor.getBoundingClientRect().top;
    root.dataset.mode = next;
    try {
      localStorage.setItem('dkoder-mode', next);
    } catch {
      /* Session only */
    }
    updateMode();
    if (anchor.matches('#home, p, dd') || previousTop >= 0) anchor.scrollIntoView({ behavior: 'instant' });
    else {
      const rect = anchor.getBoundingClientRect();
      const offset = Math.min(-previousTop, Math.max(0, rect.height - innerHeight / 2));
      window.scrollBy({ top: rect.top + offset, behavior: 'instant' });
    }
    // The compact edition can fit several final chapters in the same viewport.
    // Remember the reader's place until they scroll away or follow a new link.
    clampedAnchor = atPageEnd() ? anchor : undefined;
    highlight();
  };
});

const roles = [...document.querySelectorAll<HTMLDetailsElement>('#roles details')];
const allRoles = document.querySelector<HTMLButtonElement>('.all-roles')!;
function updateRoles() {
  const expanded = roles.every((role) => role.open);
  allRoles.textContent = expanded ? 'Collapse all roles' : 'Expand all roles';
  allRoles.setAttribute('aria-expanded', String(expanded));
}
for (const role of roles) role.addEventListener('toggle', updateRoles);
allRoles.onclick = () => {
  const expand = roles.some((role) => !role.open);
  for (const role of roles) role.open = expand;
  updateRoles();
  if (!expand) document.getElementById('journey')!.scrollIntoView();
};
updateRoles();

initSound();
root.classList.add('interactive');
updateMode();
openTarget();
