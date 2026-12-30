import { initSound } from './sound';
import type { DrawPortrait } from './portrait';

const root = document.documentElement;
const menu = document.querySelector<HTMLButtonElement>('#menu')!;
const nav = document.querySelector('nav')!;
const links = [...nav.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section')];
const choices = document.querySelectorAll<HTMLButtonElement>('[data-choice]');
const header = document.querySelector('header')!;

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
  const section = sections.findLast((item) => item.getBoundingClientRect().top <= line) ?? sections[0];
  return (
    [...section.querySelectorAll('article, details')].find((item) => {
      const rect = item.getBoundingClientRect();
      return rect.top <= line && rect.bottom > top + 10;
    }) ?? section
  );
}

function highlight() {
  const section = readingAnchor().closest('section')!;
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
const original = ascii.textContent!;
const tones = ' .:-=+tioxwk0Z8W%#@';
const portraits = [
  { enhanced: 'ASCII', lofi: 'Binary', palette: ' 100110100111010100' },
  { enhanced: 'Scanlines', lofi: 'Blocks', palette: ' ░░░░▒▒▒▒▓▓▓▓▓█████' },
  { enhanced: 'Matrix', lofi: 'ASCII', palette: tones },
] as const;
let position = 0;
let drawPortrait: DrawPortrait | undefined;

// One text layer per pair of tones keeps the binary and block prints shaded
// without adding thousands of elements. Spaces keep all nine layers in register.
function typesetPortrait() {
  const { lofi, palette } = portraits[position];
  ascii.dataset.style = lofi;
  const layers = Array.from({ length: 9 }, (_, i) => {
    const layer = document.createElement('span');
    const tone = (i + 1) / 9;
    layer.style.opacity = String(lofi === 'ASCII' ? tone ** 0.78 : tone);
    layer.textContent = original.replace(/\S/g, (glyph) => {
      const level = tones.indexOf(glyph);
      return Math.ceil(level / 2) === i + 1 ? palette[level] : ' ';
    });
    return layer;
  });
  ascii.replaceChildren(...layers);
}

function renderPortrait() {
  const manual = root.dataset.mode === 'lofi';
  const { enhanced, lofi } = portraits[position];
  remix.hidden = !manual && !drawPortrait;
  remix.dataset.style = String(position);
  remix.querySelector('.render-name')!.textContent = manual ? lofi : enhanced;
  if (manual) typesetPortrait();
  else drawPortrait?.(enhanced);
}
remix.querySelector('button')!.onclick = () => {
  position = (position + 1) % portraits.length;
  renderPortrait();
};

function portraitReady(draw?: DrawPortrait) {
  drawPortrait = draw;
  root.classList.remove('portrait-pending');
  renderPortrait();
}

function updateMode() {
  const mode = root.dataset.mode;
  choices.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.choice)));
  renderPortrait();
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
