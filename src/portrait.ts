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

// Browser downscaling can alias the printed dots into stripes. Average
// a 4×4 block per cell to keep the fine details around the eyes and smile.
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
  // Lift the shadows under the tilted brim. At glyph scale the dark
  // eyelids otherwise merge with the pupils and the cap's shadow.
  for (const [cx, cy] of [[73, 57], [99, 61]]) {
    for (let y = -8; y <= 8; y++) {
      for (let x = -13; x <= 13; x++) {
        const weight = Math.max(0, 1 - (x / 13) ** 2 - (y / 8) ** 2);
        const i = (cy + y) * 180 + cx + x;
        tones[i] += 1.55 * weight * tones[i] * (1 - tones[i]);
      }
    }
    tones[cy * 180 + cx] = 0.54; // Preserve the catchlight.
  }
  return tones;
}

// Below three device pixels per line, filter the grid before the browser
// scales it. Otherwise the gaps interfere and form bands across the face.
function printSize() {
  return portrait.offsetWidth * devicePixelRatio < 540 ? 360 : 1440;
}

function makeRenderer(image: HTMLImageElement) {
  const tones = samplePrint(image);
  const output = render.getContext('2d')!;
  let buffer: CanvasRenderingContext2D | null = null;
  const chars = '.:=+xok0%W#@';
  return (mode: RenderStyle) => {
    const size = printSize();
    if (size === 360) buffer ??= document.createElement('canvas').getContext('2d');
    else buffer = null;
    const ctx = buffer ?? output;
    const side = buffer ? 720 : 1440;
    if (ctx.canvas.width !== side) {
      ctx.canvas.width = ctx.canvas.height = side;
      if (buffer) ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    }
    ctx.clearRect(0, 0, 1440, 1440);
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = mode === 'ASCII' ? ink : '#abffda';
    // Let fine contours show through the spaces between characters.
    if (mode === 'ASCII') {
      ctx.globalAlpha = 0.43;
      ctx.drawImage(image, 0, 0, 1440, 1440);
    }
    const rows = mode === 'ASCII' || size === 360 ? 2 : 1;
    for (let y = 0; y < 180; y += rows) {
      for (let x = 0; x < 180; x++) {
        const i = y * 180 + x;
        const value = rows === 2 ? (tones[i] + tones[i + 180]) / 2 : tones[i];
        if (mode === 'ASCII') {
          if (value < 0.018) continue;
          const tone = Math.min(1, value ** 0.62 * 1.09);
          ctx.globalAlpha = tone;
          const glyph = chars[Math.round(tone * (chars.length - 1))];
          ctx.fillText(glyph, x * 8, y * 8 + 13, 8);
        } else {
          if (value < 0.025) continue;
          // Pair rows on small displays to keep the gaps between lines.
          const tone = Math.min(1, Math.sqrt(value) * 1.08);
          const height = rows * (2.3 + 4.5 * tone);
          ctx.globalAlpha = tone;
          ctx.fillRect(x * 8, y * 8 + rows * 4 - height / 2, 8, height);
        }
      }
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
