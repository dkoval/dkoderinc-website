const tones = '.:-=+txovuk0O8W%#@';
const glyphs = tones + '*';
const ns = 'http://www.w3.org/2000/svg';
const columns = 144;
const cellWidth = 12;
const cellHeight = 16;

// The nostrils and closed smile are thinner than a character. Split just
// their shading into four horizontal bands, keeping one glyph per cell.
// Each line uses the same palette as the drawing in index.html.
const contours: Partial<Record<number, { left: number; bands: string[] }>> = {
  40: {
    left: 63,
    bands: [
      '8OO8WW%%###%##',
      '800OWW%%######',
      'Ouu0WWW%%####@',
      'OuxvWWWW%#####',
    ],
  },
  41: {
    left: 63,
    bands: [
      'O0vtk888%%%88%',
      'OOkouOOOW%%O8%',
      'OO0uu00OW%Wu0W',
      'O00ukO0O8%0ou8',
    ],
  },
  45: {
    left: 59,
    bands: [
      'kuukk0O8O8888OOO0OOOk',
      'u-ouk000O88888OOO8O00',
      'kxxk0OOOO888OOOOO8800',
      '0kvv0OOOOOOO0000O88O0',
    ],
  },
  46: {
    left: 59,
    bands: [
      'O80kuu000000O000k000k',
      'O8OOkvk000OOO0OOkkkkk',
      'O88OO0vuk00OOOOO00vxv',
      '888OOOkuvuv0O8OOk0x:o',
    ],
  },
  47: {
    left: 59,
    bands: [
      'WWWW8W8OOvoxvuvvovxku',
      'WWWWWW888OOkvok888O80',
      'WWWWW888W88OOOWWWWW80',
      'WWWWW8888OOOOO888%W80',
    ],
  },
};

function rectangle(x: number, y: number, height: number) {
  return `M${x} ${y}h${cellWidth}v${height}h-${cellWidth}z`;
}

export function typesetPortrait(frame: HTMLElement) {
  const rows = frame.textContent!.split('\n');
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${columns * cellWidth} ${rows.length * cellHeight}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');

  // A 12 × 16 cell fits a 20-unit monospace glyph. Place each character
  // explicitly so spaces, fallback fonts and text spacing can't move a row.
  const paths = Array<string>(glyphs.length).fill('');
  const xs: number[] = [];
  const ys: number[] = [];
  let ascii = '';
  for (const [row, line] of rows.entries()) {
    const detail = contours[row];
    for (let col = 0; col < line.length; col++) {
      const index = glyphs.indexOf(line[col]);
      if (index < 0) continue;
      const x = col * cellWidth;
      const y = row * cellHeight;
      xs.push(x);
      ys.push(y + cellHeight - 1);
      ascii += line[col];
      if (detail && detail.bands[0][col - detail.left]) {
        const height = cellHeight / detail.bands.length;
        for (const [i, band] of detail.bands.entries()) {
          const shade = glyphs.indexOf(band[col - detail.left]);
          paths[shade] += rectangle(x, y + i * height, height);
        }
      } else {
        paths[index] += rectangle(x, y, cellHeight);
      }
    }
  }

  // All three prints keep the full shading, including the fine contours.
  const blocks = document.createElementNS(ns, 'g');
  const canMix = CSS.supports('color', 'color-mix(in srgb, black, white)');
  svg.append(blocks);
  for (const [i, path] of paths.entries()) {
    // Keep the two small reflections readable without lighting the entire pupil.
    const light = glyphs[i] === '*' ? 0.48 : (i + 1) / tones.length;
    const fill = document.createElementNS(ns, 'path');
    fill.setAttribute('d', path);
    const shade = light ** 1.5;
    if (canMix) fill.style.fill = `color-mix(in srgb, currentColor ${shade * 100}%, var(--bg))`;
    else fill.style.fillOpacity = String(shade);
    blocks.append(fill);
  }

  // Repeat the name in binary through the inked cells. Choosing digits by
  // brightness would turn every uniform shade into a stripe of 0s or 1s.
  const bits = Array.from('Dmytro Koval', (c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');
  const binary = bits.repeat(Math.ceil(ascii.length / bits.length)).slice(0, ascii.length);
  const prints = { Binary: binary, Blocks: '', ASCII: ascii };
  const text = document.createElementNS(ns, 'text');
  text.setAttribute('x', xs.join(' '));
  text.setAttribute('y', ys.join(' '));
  svg.append(text);
  frame.replaceChildren(svg);

  return (style: keyof typeof prints) => {
    if (frame.dataset.style === style) return;
    frame.dataset.style = style;
    text.textContent = prints[style];
  };
}
