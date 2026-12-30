const portrait = document.querySelector<HTMLElement>('.portrait')!;
const print = portrait.querySelector<HTMLElement>('.print')!;
const render = document.querySelector<HTMLCanvasElement>('#render')!;
const rain = document.querySelector<HTMLCanvasElement>('#rain')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#84ffbc';
const letters = '01/|{}*:+=-<>.DK';
let source: HTMLImageElement | undefined;

type RenderStyle = 'ASCII' | 'Scanlines';
type PortraitStyle = RenderStyle | 'Matrix';
export type DrawPortrait = (style: PortraitStyle) => void;

export function mount(ready: (draw?: DrawPortrait) => void) {
  if (source) return;
  if (!render.getContext('2d') || !rain.getContext('2d')) return ready();
  source = new Image();
  source.onload = () => {
    let draw: ReturnType<typeof makeRenderer>;
    try {
      draw = makeRenderer(source!);
    } catch {
      // Some browsers allow canvas drawing but block reading the source pixels.
      return ready();
    }
    let current: PortraitStyle | undefined;
    ready((mode) => {
      if (mode === current) return;
      if (mode !== 'Matrix') draw(mode);
      render.hidden = mode === 'Matrix';
      print.hidden = mode !== 'Matrix';
      if (current && !reduced.matches) {
        portrait.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 280 });
      }
      current = mode;
    });
    // Rotation or switching editions can expose the same print at a new size.
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => {
        if (!current || current === 'Matrix' || !portrait.offsetWidth) return;
        if (render.width !== printSize()) draw(current);
      }).observe(portrait);
    }
    addRain();
  };
  source.onerror = () => {
    print.style.backgroundImage = 'url(/images/headshot-560.webp)';
    ready();
  };
  source.src = getComputedStyle(print).backgroundImage.slice(5, -2);
}

// The two eye openings in the reference photo have different widths and tilts.
// Each hand-set row follows the 180-column print. The * catches the light.
const eyes = [
  { x: 73.75, y: 58, slope: 0.04, row: 'o+xokx*:xok+' },
  { x: 99.5, y: 62, slope: 0.14, row: 'oxook*.+xoxx' },
];
const eyeBand = { left: 60, top: 50, width: 54, height: 20 };
const cell = 8;
const printSide = 180 * cell;

// The eyelid, pupil and reflection can all land in one character. Reuse
// the sampler to keep just this strip of the print at full resolution.
function sampleEyes(image: HTMLImageElement, grid: CanvasRenderingContext2D) {
  const left = eyeBand.left * cell;
  const top = eyeBand.top * cell;
  const width = eyeBand.width * cell;
  const height = eyeBand.height * cell;
  const strip = grid.canvas;
  strip.width = width;
  strip.height = height;
  grid.drawImage(image, -left, -top, printSide, printSide);
  const layer = grid.getImageData(0, 0, width, height);
  const pixels = layer.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const eye = eyes[x < width / 2 ? 0 : 1];
      const dx = (left + x + 0.5) / cell - eye.x;
      const dy = (top + y + 0.5) / cell - eye.y - eye.slope * dx;
      const weight = 1 - (dx / 13) ** 2 - (dy / 6) ** 2;
      const i = (y * width + x) * 4;
      // Fade out before the edge of the strip. ImageData clamps alpha to 0–255.
      pixels[i + 3] = 255 * 1.2 * weight;
      if (weight <= 0) continue;
      // Lift midtones while keeping true black and the actual reflections.
      const green = pixels[i + 1] / 255;
      const light = (3.7 * green) / (1 + 2.7 * green);
      pixels[i] = 150 * light;
      pixels[i + 1] = 255 * light;
      pixels[i + 2] = 201 * light;
    }
  }
  grid.putImageData(layer, 0, 0);
  return { strip, left, top };
}

// Average a 4×4 block per cell so the halftone dots don't alias into stripes.
function samplePrint(image: HTMLImageElement) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 720;
  const grid = sample.getContext('2d')!;
  grid.drawImage(image, 0, 0, 720, 720);
  const pixels = grid.getImageData(0, 0, 720, 720).data;
  const tones = new Float32Array(180 * 180);
  for (let y = 0; y < 720; y++) {
    for (let x = 0; x < 720; x++) {
      const green = pixels[4 * (y * 720 + x) + 1];
      tones[(y >> 2) * 180 + (x >> 2)] += green / (16 * 255);
    }
  }
  // Lighten the surrounding characters under the cap's shadow.
  for (const eye of eyes) {
    const cx = Math.floor(eye.x);
    const cy = eye.y;
    for (let y = -8; y <= 8; y++) {
      for (let x = -13; x <= 13; x++) {
        const weight = Math.max(0, 1 - (x / 13) ** 2 - (y / 8) ** 2);
        const i = (cy + y) * 180 + cx + x;
        tones[i] += 1.1 * weight * tones[i] * (1 - tones[i]);
      }
    }
  }
  return { tones, detail: sampleEyes(image, grid) };
}

// Below three device pixels per line, filter the grid before the browser
// scales it. Otherwise the gaps interfere and form bands across the face.
function printSize() {
  return portrait.offsetWidth * devicePixelRatio < 540 ? 360 : printSide;
}

// Subdue the bright halftone dots beneath the text so they don't read as
// extra reflections beside the asterisks.
function shadeIrises(ctx: CanvasRenderingContext2D) {
  const radius = 2.4 * cell;
  for (const eye of eyes) {
    const x = Math.round(eye.x) * cell;
    const y = eye.y * cell;
    const shade = ctx.createRadialGradient(x, y, 5, x, y, radius);
    shade.addColorStop(0, '#10241a');
    shade.addColorStop(1, '#10241a00');
    ctx.fillStyle = shade;
    ctx.globalAlpha = 0.76;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

const chars = '.:=+xok0%W#@';

function drawGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, value: number) {
  const tone = Math.min(1, value ** 0.62 * 1.09);
  let glyph = chars[Math.round(tone * (chars.length - 1))];
  let alpha = tone * 0.93;
  let baseline = y * cell + 13;

  const { left, top, width, height } = eyeBand;
  if (y >= top && y < top + height && x >= left && x < left + width) {
    // The pupils fall between double rows. Ease the type onto each
    // lid and back to the regular baseline towards the cheek.
    const eye = eyes[x < left + width / 2 ? 0 : 1];
    const column = x - Math.round(eye.x);
    const dx = column + 0.5;
    const dy = y + 1 - eye.y;
    const weight = Math.max(0, 1 - (dx / 11) ** 2 - (dy / 7) ** 2);
    baseline -= cell * weight * (0.55 - 0.6 * dx * eye.slope);

    if (y <= eye.y && eye.y < y + 2) {
      const mark = eye.row[column + Math.floor(eye.row.length / 2)];
      if (mark) {
        glyph = mark;
        const density = chars.indexOf(mark) / (chars.length - 1);
        alpha = mark === '*' ? 0.62 : alpha * 0.35 + density * 0.65;
      }
    }
  }
  ctx.globalAlpha = alpha;
  ctx.fillText(glyph, x * cell, baseline, cell);
}

function makeRenderer(image: HTMLImageElement) {
  const { tones, detail } = samplePrint(image);
  const output = render.getContext('2d')!;
  let buffer: CanvasRenderingContext2D | null = null;
  return (mode: RenderStyle) => {
    const size = printSize();
    if (size === 360) buffer ??= document.createElement('canvas').getContext('2d');
    else buffer = null;
    const ctx = buffer ?? output;
    const side = buffer ? 720 : printSide;
    if (ctx.canvas.width !== side) {
      ctx.canvas.width = ctx.canvas.height = side;
      if (buffer) ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    }
    ctx.clearRect(0, 0, printSide, printSide);
    ctx.font = 'bold 15px monospace';
    // Keep the eyelids behind the type so the face shares one character grid.
    if (mode === 'ASCII') {
      ctx.globalAlpha = 0.61;
      ctx.drawImage(image, 0, 0, printSide, printSide);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(detail.strip, detail.left, detail.top);
      shadeIrises(ctx);
    }
    ctx.fillStyle = mode === 'ASCII' ? ink : '#abffda';
    const rows = mode === 'ASCII' || size === 360 ? 2 : 1;
    for (let y = 0; y < 180; y += rows) {
      for (let x = 0; x < 180; x++) {
        const i = y * 180 + x;
        const value = rows === 2 ? (tones[i] + tones[i + 180]) / 2 : tones[i];
        if (mode === 'ASCII') {
          if (value >= 0.018) drawGlyph(ctx, x, y, value);
        } else {
          if (value < 0.025) continue;
          // Pair rows on small displays to keep the gaps between lines.
          const tone = Math.min(1, Math.sqrt(value) * 1.08);
          const height = rows * (2.3 + 4.5 * tone);
          ctx.globalAlpha = tone;
          ctx.fillRect(x * cell, (y + rows / 2) * cell - height / 2, cell, height);
        }
      }
    }
    if (mode === 'Scanlines') {
      // The coarser double rows need more of the original detail.
      ctx.globalAlpha = rows === 2 ? 0.68 : 0.32;
      ctx.drawImage(detail.strip, detail.left, detail.top);
      // Tint the strokes without filling in the gaps between scanlines.
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.28;
      ctx.drawImage(image, 0, 0, printSide, printSide);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(detail.strip, detail.left, detail.top);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (buffer) {
      if (render.width !== size) render.width = render.height = size;
      output.clearRect(0, 0, size, size);
      output.imageSmoothingQuality = 'high';
      output.drawImage(buffer.canvas, 0, 0, size, size);
    }
  };
}

// A finite trail of falling glyphs under the pointer. No idle animation loop.
function addRain() {
  rain.width = rain.height = 960;
  const ctx = rain.getContext('2d')!;
  ctx.font = '14px monospace';
  const trails: { x: number; y: number; start: number }[] = [];
  let frame = 0;
  function paint(time: number) {
    ctx.clearRect(0, 0, 960, 960);
    for (let i = trails.length - 1; i >= 0; i--) {
      const { x, y, start } = trails[i];
      const life = Math.max(0, time - start) / 860;
      if (life > 1 || reduced.matches || !portrait.offsetWidth) {
        trails.splice(i, 1);
        continue;
      }
      for (let j = 0; j < 6; j++) {
        ctx.globalAlpha = (1 - life) * (1 - j / 6);
        ctx.fillStyle = j ? ink : 'white';
        ctx.fillText(letters[(i + j + Math.floor(life * 9)) % letters.length], x, y + 145 * life - j * 15);
      }
    }
    frame = trails.length ? requestAnimationFrame(paint) : 0;
  }
  function trail(event: PointerEvent) {
    if (reduced.matches || trails.length >= 32) return;
    const bounds = rain.getBoundingClientRect();
    const scale = 960 / bounds.width;
    const x = Math.round(((event.clientX - bounds.left) * scale) / 12) * 12;
    const y = Math.round(((event.clientY - bounds.top) * scale) / 15) * 15;
    if (event.type === 'pointermove' && trails.at(-1)?.x === x) return;
    const spread = event.type === 'pointerdown' ? 5 : 0;
    for (let i = -spread; i <= spread; i++) {
      trails.push({ x: x + i * 12, y: y + Math.sin(i * 5) * 35, start: performance.now() });
    }
    if (!frame) frame = requestAnimationFrame(paint);
  }
  portrait.onpointermove = portrait.onpointerdown = trail;
}
