const portrait = document.querySelector<HTMLElement>('.portrait')!;
const print = portrait.querySelector<HTMLElement>('.print')!;
const render = document.querySelector<HTMLCanvasElement>('#render')!;
const rain = document.querySelector<HTMLCanvasElement>('#rain')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Match the midtones of the Matrix print in both canvas portraits.
const phosphor = { r: 150, g: 255, b: 196 };
const ink = `rgb(${phosphor.r} ${phosphor.g} ${phosphor.b})`;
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
const eyes = [
  { x: 73.75, y: 58, slope: 0.04 },
  { x: 99.5, y: 62, slope: 0.14 },
];
const eyeBand = { left: 60, top: 50, width: 54, height: 20 };
const cell = 8;
const printSide = 180 * cell;

function tint(pixels: Uint8ClampedArray, i: number, light: number) {
  pixels[i] = phosphor.r * light;
  pixels[i + 1] = phosphor.g * light;
  pixels[i + 2] = phosphor.b * light;
}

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
      tint(pixels, i, light);
    }
  }
  grid.putImageData(layer, 0, 0);
  return { strip, left, top };
}

// Scanlines use disjoint 4 × 4 samples. For ASCII, move the same window
// by two pixels so fine shading survives between rows of characters.
function sampleTones(pixels: Uint8ClampedArray, step: 2 | 4) {
  const side = 720 / step;
  const tones = new Float32Array(side * side);
  const inset = (4 - step) / 2;
  for (let y = inset; y < side - inset; y++) {
    for (let x = inset; x < side - inset; x++) {
      const left = x * step - inset;
      const top = y * step - inset;
      const i = y * side + x;
      for (let row = top; row < top + 4; row++) {
        for (let col = left; col < left + 4; col++) {
          tones[i] += pixels[4 * (row * 720 + col) + 1] / (16 * 255);
        }
      }
    }
  }

  // Open the shadows under the cap at both resolutions.
  const scale = 4 / step;
  for (const eye of eyes) {
    const cx = Math.floor(eye.x) * scale;
    const cy = eye.y * scale;
    for (let y = -8 * scale; y <= 8 * scale; y++) {
      for (let x = -13 * scale; x <= 13 * scale; x++) {
        const weight = Math.max(0, 1 - (x / (13 * scale)) ** 2 - (y / (8 * scale)) ** 2);
        const i = (cy + y) * side + cx + x;
        tones[i] += 1.1 * weight * tones[i] * (1 - tones[i]);
      }
    }
  }
  return tones;
}

// Keep the fine print for subsequent remixes. Dark areas let more of the
// green lettering through, while highlights follow the source closely.
function asciiShading(pixels: Uint8ClampedArray) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const tones = sampleTones(pixels, 2);
  const layer = ctx.createImageData(360, 360);
  for (let i = 0; i < tones.length; i++) {
    const light = Math.min(1, 1.16 * tones[i] ** 0.84);
    const alpha = 0.6 + 0.4 * light;
    tint(layer.data, 4 * i, light / alpha);
    layer.data[4 * i + 3] = 255 * alpha;
  }
  ctx.putImageData(layer, 0, 0);
  return canvas;
}

function samplePrint(image: HTMLImageElement) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 720;
  const grid = sample.getContext('2d')!;
  grid.drawImage(image, 0, 0, 720, 720);
  const pixels = grid.getImageData(0, 0, 720, 720).data;
  const tones = sampleTones(pixels, 4);
  const detail = sampleEyes(image, grid);
  return { tones, detail, shading: asciiShading(pixels) ?? image, image };
}

// Below three device pixels per line, filter the grid before the browser
// scales it. Otherwise the gaps interfere and form bands across the face.
function printSize() {
  return portrait.offsetWidth * devicePixelRatio < 540 ? 360 : printSide;
}

const chars = '.:-=+xok08%W#@';
const lineHeight = 12;

type PrintSamples = ReturnType<typeof samplePrint>;

function drawAscii(ctx: CanvasRenderingContext2D, { tones, shading, image, detail }: PrintSamples) {
  // Let more of the fine shading show through near the eyes and smile.
  const ground = ctx.createRadialGradient(692, 578, 115, 692, 578, 305);
  ground.addColorStop(0, 'rgba(0,0,0,0.8)');
  ground.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, printSide, printSide);

  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = ink;
  for (let y = 0; y < printSide; y += lineHeight) {
    const row = (y + lineHeight / 2) / cell;
    const eye = eyes.find(({ y: cy }) => cy * cell >= y && cy * cell < y + lineHeight);
    const catchlight = eye ? Math.floor(eye.x) : -1;
    for (let col = 0; col < 180; col++) {
      const value = tones[Math.floor(row) * 180 + col];
      if (value < 0.018) continue;
      const glint = col === catchlight;
      const face = Math.max(0, 1 - ((col + 0.5 - 86) / 38) ** 2 - ((row - 72) / 39) ** 2);
      // Break up repeated characters in flat tones without randomising each render.
      const grain = ((col * 13 + y * 31 + col * y * 17) % 19 - 9) / 112;
      const tone = Math.min(1, Math.max(0, value ** 0.74 + grain));
      const glyph = glint ? '*' : chars[Math.round(tone * (chars.length - 1))];
      ctx.globalAlpha = glint ? 0.38 : Math.min(1, 1.15 * Math.sqrt(value)) * (1 - 0.44 * face);
      ctx.fillText(glyph, col * cell, y + lineHeight - 1, cell);
    }
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 1;
  ctx.drawImage(shading, 0, 0, printSide, printSide);
  // Lay a trace of the original halftone over the type and the gaps.
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.16;
  ctx.drawImage(image, 0, 0, printSide, printSide);
  ctx.globalAlpha = 0.25;
  ctx.drawImage(detail.strip, detail.left, detail.top);
}

function drawScanlines(ctx: CanvasRenderingContext2D, { tones, detail, image }: PrintSamples, rows: number) {
  ctx.fillStyle = ink;
  for (let y = 0; y < 180; y += rows) {
    for (let x = 0; x < 180; x++) {
      const i = y * 180 + x;
      const value = rows === 2 ? (tones[i] + tones[i + 180]) / 2 : tones[i];
      if (value < 0.025) continue;
      const tone = Math.min(1, Math.sqrt(value) * 1.08);
      const height = rows * (2.3 + 4.5 * tone);
      ctx.globalAlpha = tone;
      ctx.fillRect(x * cell, (y + rows / 2) * cell - height / 2, cell, height);
    }
  }

  // The coarser double rows need more of the original detail.
  ctx.globalAlpha = rows === 2 ? 0.68 : 0.32;
  ctx.drawImage(detail.strip, detail.left, detail.top);
  // Tint the strokes without filling in the gaps between scanlines.
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.28;
  ctx.drawImage(image, 0, 0, printSide, printSide);
  ctx.globalAlpha = 0.72;
  ctx.drawImage(detail.strip, detail.left, detail.top);
}

function makeRenderer(image: HTMLImageElement) {
  const sample = samplePrint(image);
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
    ctx.save();
    if (mode === 'ASCII') drawAscii(ctx, sample);
    else drawScanlines(ctx, sample, size === 360 ? 2 : 1);
    ctx.restore();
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
        ctx.fillStyle = j ? '#84ffbc' : 'white';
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
