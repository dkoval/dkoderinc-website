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
    addRain();
  };
  source.onerror = () => {
    print.style.backgroundImage = 'url(/images/headshot-560.webp)';
    print.classList.add('fallback');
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
  return tones;
}

function makeRenderer(image: HTMLImageElement) {
  const tones = samplePrint(image);
  render.width = render.height = 1440;
  const ctx = render.getContext('2d')!;
  ctx.font = 'bold 15px monospace';
  const chars = '.:=+xok0%W#@';
  return (mode: RenderStyle) => {
    ctx.clearRect(0, 0, 1440, 1440);
    ctx.fillStyle = mode === 'ASCII' ? ink : '#abffda';
    for (let y = 0; y < 180; y += mode === 'ASCII' ? 2 : 1) {
      for (let x = 0; x < 180; x++) {
        const value = tones[y * 180 + x];
        if (mode === 'ASCII') {
          const light = (value + tones[(y + 1) * 180 + x]) / 2;
          if (light < 0.018) continue;
          // A dim cell behind the glyph preserves tone on small displays,
          // even when a letter is just two physical pixels wide.
          const tone = Math.min(1, light * 1.55);
          ctx.globalAlpha = tone * 0.26;
          ctx.fillRect(x * 8, y * 8, 8, 16);
          ctx.globalAlpha = tone;
          const glyph = chars[Math.round(Math.sqrt(tone) * (chars.length - 1))];
          ctx.fillText(glyph, x * 8, y * 8 + 13, 8);
        } else {
          if (value < 0.025) continue;
          // Each scanline has its own eight-pixel band. Vary both the
          // thickness and the light output without crossing the next line.
          const tone = Math.min(1, Math.sqrt(value * 1.33));
          const height = 1.4 + 5.4 * tone;
          ctx.globalAlpha = tone;
          ctx.fillRect(x * 8, y * 8 + 4 - height / 2, 8, height);
        }
      }
    }
    ctx.globalAlpha = 1;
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
