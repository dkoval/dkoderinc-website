const portrait = document.querySelector<HTMLElement>('.portrait')!;
const print = portrait.querySelector<HTMLElement>('.print')!;
const render = document.querySelector<HTMLCanvasElement>('#render')!;
const rain = document.querySelector<HTMLCanvasElement>('#rain')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#84ffbc';
const letters = '01/|{}*:+=-<>.DK';
let source: HTMLImageElement | undefined;

export function mount(ready: (draw: (style: number) => void) => void) {
  if (source || !render.getContext('2d') || !rain.getContext('2d')) return;
  source = new Image();
  source.onload = () => {
    let draw: ReturnType<typeof makeRenderer> | undefined;
    let current = 0;
    ready((mode) => {
      if (mode === current) return;
      current = mode;
      render.hidden = !mode;
      print.hidden = !!mode;
      if (mode) {
        draw ??= makeRenderer(source!);
        draw(mode);
      }
      if (!reduced.matches) {
        portrait.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 280 });
      }
    });
    addRain();
  };
  source.onerror = () => {
    print.style.backgroundImage = 'url(/images/headshot-560.webp)';
    print.classList.add('fallback');
  };
  source.src = getComputedStyle(print).backgroundImage.slice(5, -2);
}

// Downsample once. Per-cell brightness becomes either glyph density or trace amplitude.
function makeRenderer(image: HTMLImageElement) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 180;
  const grid = sample.getContext('2d')!;
  grid.drawImage(image, 0, 0, 180, 180);
  const data = grid.getImageData(0, 0, 180, 180).data;
  render.width = render.height = 1440;
  const ctx = render.getContext('2d')!;
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.font = 'bold 14px monospace';
  ctx.lineWidth = 2.2;
  const chars = ' .:÷+=xkD#@';
  return (mode: number) => {
    ctx.clearRect(0, 0, 1440, 1440);
    for (let y = 0; y < 180; y += mode === 1 ? 2 : 1) {
      ctx.beginPath();
      for (let x = 0; x < 180; x++) {
        const value = data[4 * (y * 180 + x) + 1] / 255;
        if (mode === 1) {
          ctx.globalAlpha = Math.min(1, value * 2.4);
          if (value > 0.035) ctx.fillText(chars[Math.ceil(value * 10)], x * 8, y * 8 + 14);
        } else {
          if (value < 0.04) ctx.moveTo(x * 8, y * 8);
          else ctx.lineTo(x * 8, y * 8 - value * 22);
        }
      }
      ctx.globalAlpha = 1;
      if (mode === 2) ctx.stroke();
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
