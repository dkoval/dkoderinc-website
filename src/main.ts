import { initSound } from './sound';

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
function readingAnchor() {
  const top = header.offsetHeight;
  const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
  const target = document.querySelector('main :target');
  if (target) {
    const y = target.getBoundingClientRect().top;
    if (y >= top - 5 && (y <= top + 32 || (atEnd && y < innerHeight))) return target;
  }
  if (atEnd) return sections.at(-1)!;
  const line = Math.max(top + 20, innerHeight * 0.27);
  const section = sections.findLast((item) => item.getBoundingClientRect().top <= line) ?? sections[0];
  return (
    [...section.querySelectorAll('details')].find((item) => {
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
window.addEventListener('resize', highlight);

function openTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) {
    if (target.closest('#work')) {
      document
        .querySelectorAll<HTMLDetailsElement>('#work details')
        .forEach((item) => (item.open = item === target));
    } else target.open = true;
    target.scrollIntoView({ behavior: 'instant' });
  }
  highlight();
}
window.addEventListener('hashchange', openTarget);

const remix = document.querySelector<HTMLElement>('.remix')!;
const ascii = document.querySelector<HTMLElement>('.ascii')!;
const original = ascii.textContent!;
const tones = ' .:-=+tioxwk0Z8W%#@';
const palettes = [tones, ' 100110100111010100', ' ░░░░▒▒▒▒▓▓▓▓▓█████'];
let style = 0;
let drawPortrait: ((style: number) => void) | undefined;

// One text layer per pair of tones keeps the binary and block prints shaded
// without adding thousands of elements. Spaces keep all nine layers in register.
function typesetPortrait() {
  ascii.dataset.style = String(style);
  const layers = Array.from({ length: 9 }, (_, i) => {
    const layer = document.createElement('span');
    const tone = (i + 1) / 9;
    layer.style.opacity = String(style === 0 ? tone ** 0.78 : tone);
    layer.textContent = original.replace(/\S/g, (glyph) => {
      const level = tones.indexOf(glyph);
      return Math.ceil(level / 2) === i + 1 ? palettes[style][level] : ' ';
    });
    return layer;
  });
  ascii.replaceChildren(...layers);
}

function renderPortrait() {
  const manual = root.dataset.mode === 'lofi';
  remix.hidden = !manual && !drawPortrait;
  remix.dataset.style = String(style);
  const names = manual ? ['ASCII', 'Binary', 'Blocks'] : ['Matrix', 'ASCII', 'Scanlines'];
  remix.querySelector('.render-name')!.textContent = names[style];
  if (manual) typesetPortrait();
  else drawPortrait?.(style);
}
remix.querySelector('button')!.onclick = () => {
  style = (style + 1) % 3;
  renderPortrait();
};

function updateMode() {
  const mode = root.dataset.mode;
  choices.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.choice)));
  renderPortrait();
  if (mode === 'enhanced' && !drawPortrait) {
    import('./portrait')
      .then(({ mount }) => {
        if (root.dataset.mode === 'enhanced')
          mount((draw) => {
            drawPortrait = draw;
            renderPortrait();
          });
      })
      .catch(() => {
        // The static print remains visible if the optional chunk is unavailable.
      });
  }
}

choices.forEach((button) => {
  button.onclick = () => {
    const next = button.dataset.choice!;
    if (next === root.dataset.mode) return;
    const anchor = readingAnchor();
    const previousTop = anchor.getBoundingClientRect().top;
    root.dataset.mode = next;
    try {
      localStorage.setItem('dkoder-mode', next);
    } catch {
      /* Session only */
    }
    updateMode();
    if (anchor.id === 'home' || previousTop >= 0) anchor.scrollIntoView({ behavior: 'instant' });
    else {
      const rect = anchor.getBoundingClientRect();
      const offset = Math.min(-previousTop, Math.max(0, rect.height - innerHeight / 2));
      window.scrollBy({ top: rect.top + offset, behavior: 'instant' });
    }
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

const example = document.querySelector<HTMLFieldSetElement>('#payments fieldset')!;
const [first, second, funds] = example.querySelectorAll('input');
function checkPayment() {
  const count = Number(first.checked) + Number(second.checked);
  const state = count < 2 ? count + '/2 approvals' : funds.checked ? 'Ready for payout' : 'Waiting for funds';
  example.querySelector('output')!.value = state;
  example.classList.toggle('ready', count === 2 && funds.checked);
}
example.onchange = checkPayment;
window.addEventListener('pageshow', checkPayment);

const feeds = document.querySelector('.feeds')!;
const steps = feeds.querySelectorAll('button');
steps.forEach((step, index) => {
  step.onclick = () => {
    steps.forEach((other) => other.setAttribute('aria-pressed', String(step === other)));
    feeds.classList.toggle('switched', index === 1);
    feeds.querySelector('output')!.value =
      index === 1
        ? 'New feed serves prices. The original source is out of the request path.'
        : 'Original feed serves prices. The new feed runs in parallel for comparison.';
  };
});

initSound();
root.classList.add('interactive');
updateMode();
openTarget();
