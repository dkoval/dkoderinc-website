const ns = 'http://www.w3.org/2000/svg';
const tones = ".`',-_:;~+xok08W#@";
const width = 360;
const height = 300;

// The 120 × 75 type sits on a finer grid. Each letter spans 3 × 4 shades,
// so a single glyph never sets the shape of an eyelid or the smile.
function shading(rows: string[]) {
  const paths = Array<string>(tones.length).fill('');
  for (const [y, row] of rows.entries()) {
    // Join adjacent samples of the same tone into one horizontal run.
    for (const run of row.matchAll(/(\S)\1*/g)) {
      const length = run[0].length;
      // The two eye reflections share the midtone of a lowercase o.
      const tone = tones.indexOf(run[1] === '*' ? 'o' : run[1]);
      paths[tone] += `M${run.index} ${y}h${length}v1h-${length}z`;
    }
  }

  // Opaque shades prevent seams where WebKit rounds neighbouring cells
  // onto the same device pixel at fractional scale factors.
  const canMix = CSS.supports('color', 'color-mix(in srgb, black, white)');
  const blocks = document.createElementNS(ns, 'g');
  for (const [i, path] of paths.entries()) {
    const fill = document.createElementNS(ns, 'path');
    fill.setAttribute('d', path);
    const light = ((i + 1) / tones.length) ** 1.5;
    if (canMix) fill.style.fill = `color-mix(in srgb, currentColor ${light * 100}%, var(--bg))`;
    else fill.style.fillOpacity = String(light);
    blocks.append(fill);
  }
  return blocks;
}

function lettering(rows: string[]) {
  // Sample inside each cell. Explicit positions keep the letters aligned
  // with the shading even when system fonts or spacing preferences change.
  const xs: number[] = [];
  const ys: number[] = [];
  let ascii = '';
  for (let y = 0; y + 1 < rows.length; y += 4) {
    const row = rows[y + 1];
    for (let x = 0; x + 1 < row.length; x += 3) {
      const glyph = row[x + 1];
      if (glyph === ' ') continue;
      xs.push(x);
      ys.push(y + 3.75);
      ascii += glyph;
    }
  }
  const text = document.createElementNS(ns, 'text');
  text.setAttribute('x', xs.join(' '));
  text.setAttribute('y', ys.join(' '));
  return { text, ascii };
}

// Soften the type over the eyes and smile without losing the texture of the cap.
function inkContrast() {
  const gradient = document.createElementNS(ns, 'radialGradient');
  gradient.id = 'lofi-contrast';
  gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
  gradient.setAttribute('cx', '180');
  gradient.setAttribute('cy', '135');
  gradient.setAttribute('r', '72');
  for (const [offset, opacity] of [[0, 0.4], [0.68, 0.74], [1, 1]]) {
    const stop = document.createElementNS(ns, 'stop');
    stop.setAttribute('offset', String(offset));
    stop.setAttribute('stop-color', 'var(--bg)');
    stop.setAttribute('stop-opacity', String(opacity));
    gradient.append(stop);
  }
  return gradient;
}

export function typesetPortrait(frame: HTMLElement) {
  const rows = frame.textContent!.split('\n');
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(inkContrast(), shading(rows));

  // One line per pair of rows echoes the Enhanced Scanlines print.
  const scan = document.createElementNS(ns, 'path');
  scan.setAttribute('d', Array.from({ length: height / 2 }, (_, i) => `M0 ${i * 2}H${width}`).join(''));
  const { text, ascii } = lettering(rows);

  // A single mask cuts the digits and scanlines into the print. ASCII
  // reverses the mask so its letters pick up the light of the face.
  const mask = document.createElementNS(ns, 'mask');
  mask.id = 'lofi-ink';
  const ink = document.createElementNS(ns, 'rect');
  ink.setAttribute('width', '100%');
  ink.setAttribute('height', '100%');
  mask.append(ink.cloneNode(), scan, text);
  ink.setAttribute('mask', 'url(#lofi-ink)');
  svg.append(mask, ink);
  frame.replaceChildren(svg);

  // Repeat the name in binary through the inked cells.
  const bits = Array.from('Dmytro Koval', (c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');
  const binary = bits.repeat(Math.ceil(ascii.length / bits.length)).slice(0, ascii.length);
  const prints = { Binary: binary, Blocks: '', ASCII: ascii };
  return (style: keyof typeof prints) => {
    if (frame.dataset.style === style) return;
    frame.dataset.style = style;
    text.textContent = prints[style];
  };
}
