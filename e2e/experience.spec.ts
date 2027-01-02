import { expect, test, type Page } from '@playwright/test';

// Use the pointer directly. Locator clicks can scroll the sticky header to
// the centre of the viewport, changing the reading position before the click.
async function selectMode(page: Page, name: string) {
  const button = page.getByRole('button', { name });
  const box = (await button.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

test('both editions show the newest project first and both projects in full', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#work');
  await page.evaluate(() => document.fonts.ready);
  for (const name of ['Enhanced', 'Lo-Fi']) {
    await selectMode(page, name);
    const projects = page.locator('#work article');
    await expect(projects).toHaveCount(2);
    await expect(projects.first()).toHaveId('payments');
    await expect(projects.last()).toHaveId('trade-search');
    for (const article of await projects.all()) {
      await expect(article.locator('h3')).toBeInViewport({ ratio: 1 });
      await expect(article.locator('p').last()).toBeInViewport({ ratio: 1 });
    }
  }
});

test('Remix follows the same three positions across editions and returns to the opening portrait', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Remix portrait' });
  await expect(button).toBeVisible();
  const canvas = page.locator('canvas#render');
  const label = page.locator('.render-name');
  const original = await canvas.evaluateHandle((el: HTMLCanvasElement) => el.toDataURL());
  const matchesOpening = () => canvas.evaluate((el: HTMLCanvasElement, first) => el.toDataURL() === first, original);
  for (const [position, enhanced, manual] of [
    ['0', 'Scanlines', 'Blocks'],
    ['1', 'ASCII', 'ASCII'],
    ['2', 'Matrix', 'Binary'],
  ]) {
    await expect(label).toHaveText(enhanced);
    await expect(page.locator('.remix')).toHaveAttribute('data-style', position);
    await expect(page.locator('.print')).toBeVisible({ visible: enhanced === 'Matrix' });
    await expect(canvas).toBeVisible({ visible: enhanced !== 'Matrix' });
    if (enhanced === 'ASCII') expect(await matchesOpening()).toBe(false);
    await selectMode(page, 'Lo-Fi');
    await expect(label).toHaveText(manual);
    await expect(page.locator('.remix')).toHaveAttribute('data-style', position);
    await selectMode(page, 'Enhanced');
    await expect(label).toHaveText(enhanced);
    await button.press('Enter');
  }
  await expect(label).toHaveText('Scanlines');
  await expect(page.locator('.remix')).toHaveAttribute('data-style', '0');
  await expect(canvas).toBeVisible();
  expect(await matchesOpening()).toBe(true);
});

test('portrait choices jump directly and stay in sync with Remix and mode changes', async ({ page }) => {
  await page.goto('/');
  const styles = page.getByRole('radiogroup', { name: 'Portrait style' });
  const pick = (name: string) => styles.getByRole('radio', { name, exact: true });
  await expect(styles.getByRole('radio')).toHaveCount(3);
  await expect(pick('Scanlines')).toBeChecked();
  await pick('Matrix').click();
  await expect(page.locator('.print')).toBeVisible();
  await pick('Matrix').click();
  await expect(pick('Matrix')).toBeChecked();
  await expect(page.locator('.render-name')).toHaveText('Matrix');

  await selectMode(page, 'Lo-Fi');
  await expect(pick('Binary')).toBeChecked();
  await pick('Blocks').click();
  await expect(page.locator('.ascii')).toHaveAttribute('data-style', 'Blocks');
  await pick('Blocks').press('ArrowRight');
  await expect(pick('ASCII')).toBeChecked();
  await expect(pick('ASCII')).toBeFocused();
  await expect(page.locator('.ascii svg')).toBeVisible();

  await selectMode(page, 'Enhanced');
  await expect(pick('ASCII')).toBeChecked();
  await pick('ASCII').press('ArrowLeft');
  await expect(pick('Scanlines')).toBeChecked();
  await expect(page.locator('#render')).toBeVisible();
  await page.getByRole('button', { name: 'Remix portrait' }).click();
  await expect(pick('ASCII')).toBeChecked();
});

for (const style of ['ASCII', 'Scanlines']) {
  test(`resizing keeps ${style} and restores its detail after a mode switch`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('radio', { name: style, exact: true }).check();
    const canvas = page.locator('#render');
    await expect(canvas).toHaveJSProperty('width', 1440);
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(canvas).toHaveJSProperty('width', 360);
    await expect(page.locator('.render-name')).toHaveText(style);
    await selectMode(page, 'Lo-Fi');
    await page.setViewportSize({ width: 1440, height: 900 });
    await selectMode(page, 'Enhanced');
    await expect(canvas).toHaveJSProperty('width', 1440);
    await expect(page.locator('.render-name')).toHaveText(style);
  });
}

test('a failed portrait request leaves the smaller print and text remixes available', async ({ page }) => {
  await page.route(/\/images\/dmytro(-small)?\.webp$/, (route) => route.abort());
  const fallback = page.waitForResponse(/\/images\/headshot-560\.webp$/);
  await page.goto('/');
  expect((await fallback).ok()).toBe(true);
  await expect(page.locator('.print')).toBeVisible();
  const remix = page.getByRole('button', { name: 'Remix portrait' });
  await expect(remix).toBeHidden();
  await selectMode(page, 'Lo-Fi');
  await expect(page.locator('.render-name')).toHaveText('Blocks');
  await remix.click();
  await expect(page.locator('.render-name')).toHaveText('ASCII');
});

test('a role can be bookmarked and reopened from the URL', async ({ page }) => {
  await page.goto('/#ubs');
  const role = page.locator('#ubs');
  await expect(role).toHaveJSProperty('open', true);
  await role.locator('summary').click();
  await expect(role).toHaveJSProperty('open', false);
  await page.reload();
  await expect(role).toHaveJSProperty('open', true);
});

test('following the same employer link again reopens a collapsed role', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#arq');
  const role = page.locator('#arq');
  await expect(role).toHaveJSProperty('open', true);
  await role.locator('summary').click();
  await expect(role).toHaveJSProperty('open', false);
  await page.locator('.intro a[href="#arq"]').click();
  await expect(role).toHaveJSProperty('open', true);
  await expect(role.locator('p').first()).toBeInViewport();
});

test('legacy project links lead to the relevant experience', async ({ page }) => {
  for (const [hash, role] of [['rates', 'arq'], ['streams', 'luxoft']]) {
    await page.goto('/#' + hash);
    const target = page.locator('#' + role);
    await expect(target).toHaveJSProperty('open', true);
    await expect(target.locator('summary')).toBeInViewport();
    await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#journey');
  }
});

test('the manual keeps the text portrait and uses dashed rules without downloading artwork', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const assets: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font' || /\.(webp|png|jpg)$/.test(request.url()))
      assets.push(request.url());
  });
  await page.reload();
  await expect(page.locator('pre')).toBeVisible();
  await expect(page.locator('.render-name')).toHaveText('Blocks');
  await page.getByRole('button', { name: 'Remix portrait' }).click();
  await expect(page.locator('.render-name')).toHaveText('ASCII');
  for (const chapter of await page.locator('.chapter').all()) {
    await chapter.scrollIntoViewIfNeeded();
    await expect(chapter).toHaveCSS('border-top-style', 'dashed');
  }
  await expect(page.locator('.landscape:visible')).toHaveCount(0);
  expect(assets).toEqual([]);
});

test('each chapter ends in a decorative landscape that loads as it comes into view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Remix portrait' })).toBeVisible();
  const scenes = page.locator('.chapter + .landscape[aria-hidden="true"]');
  await expect(scenes).toHaveCount(5);
  await expect(scenes.locator('img')).toHaveCount(0);
  for (const scene of await scenes.all()) {
    await scene.scrollIntoViewIfNeeded();
    const print = scene.locator('img');
    await expect(print).toBeVisible();
    await expect(scene.locator('span')).toBeHidden();
    await expect(print).toHaveAttribute('alt', '');
    expect(await print.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await selectMode(page, 'Lo-Fi');
  await expect(page.locator('.landscape:visible')).toHaveCount(0);
  await selectMode(page, 'Enhanced');
  await expect(page.locator('.landscape img:visible')).toHaveCount(5);
});

test('a slow or failed landscape cannot delay the bookmark or remove the text drawing', async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  const workstation = '**/scenes/workstation.webp';
  await page.route(workstation, async (route) => {
    await hold;
    await route.abort();
  });
  const requested = page.waitForRequest(workstation);
  await page.goto('/#about', { waitUntil: 'domcontentloaded' });
  const scene = page.locator('#about + .landscape');
  const url = (await requested).url();
  await page.waitForLoadState('load', { timeout: 5000 });
  const failed = page.waitForEvent('requestfailed', (request) => request.url() === url);
  release();
  await failed;
  await expect(scene.locator('span')).toBeVisible();
  await expect(scene.locator('img')).toHaveCount(0);
});

test('switching over the bridge keeps the next visible chapter in view', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#work');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#work + .landscape').evaluate((el) => el.scrollIntoView());
  await expect(page.locator('#journey h2')).toBeInViewport();
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#journey');
  await selectMode(page, 'Lo-Fi');
  await expect(page.locator('#journey h2')).toBeInViewport();
});

test('mode changes preserve anchors near the bottom, even where the scroll range is clamped', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height, id] of [
    [390, 844, 'contact'],
    [390, 844, 'skills'],
    [390, 844, 'streams'],
    [768, 1024, 'golden-telecom'],
    [1440, 1080, 'about'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/#' + id);
    await page.evaluate(() => document.fonts.ready);
    for (const name of ['Lo-Fi', 'Enhanced']) {
      await selectMode(page, name);
      const target = page.locator('#' + id);
      await expect(target).toBeInViewport();
      const bounds = (await target.boundingBox())!;
      const top = (await page.locator('header').boundingBox())!.height;
      expect.soft(bounds.y, id + ' should clear the header in ' + name).toBeGreaterThanOrEqual(top - 1);
      const section = ['golden-telecom', 'streams'].includes(id) ? 'journey' : id;
      expect.soft(await page.locator('nav [aria-current]').getAttribute('href')).toBe('#' + section);
    }
  }
});

test('short landscape screens show the name alongside the portrait', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.portrait')).toBeInViewport();
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
});

for (const [width, height] of [[320, 568], [568, 320]]) {
  test(`project links keep their position across edition changes at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const id of ['trade-search', 'payments']) {
      await page.goto('/#' + id);
      await page.evaluate(() => document.fonts.ready);
      for (const name of ['Lo-Fi', 'Enhanced']) {
        await selectMode(page, name);
        const article = page.locator('#' + id);
        await expect(article.locator('h3')).toBeInViewport({ ratio: 1 });
        const top = (await page.locator('header').boundingBox())!.height;
        expect((await article.boundingBox())!.y).toBeGreaterThanOrEqual(top - 1);
        await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#work');
      }
    }
  });
}

test('Back returns to the bookmarked section after the page changes height', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('/#work');
  await page.locator('nav a[href="#contact"]').press('Enter');
  await expect(page.locator('#contact')).toBeInViewport();
  await selectMode(page, 'Lo-Fi');
  await page.goBack();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#payments h3')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#work');
});

test('preserves reading position even when the compact edition reaches the footer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.all-roles').click();
  for (const id of ['payments', 'golden-telecom']) {
    const paragraph = page.locator('#' + id + ' p').last();
    await paragraph.evaluate((p) => p.scrollIntoView());
    for (const name of ['Lo-Fi', 'Enhanced']) {
      await selectMode(page, name);
      const header = (await page.locator('header').boundingBox())!;
      expect((await paragraph.boundingBox())!.y).toBeGreaterThanOrEqual(header.height - 1);
      await expect(paragraph).toBeInViewport({ ratio: 1 });
    }
  }
});

test('reload restores an old bookmark after the expanded timeline shrinks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#journey');
  await page.locator('.all-roles').click();
  await page.goto('/#streams');
  await expect(page.locator('#luxoft summary')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#luxoft summary')).toBeInViewport();
  await expect(page.locator('#luxoft p').filter({ hasText: 'price subscriptions' })).toBeInViewport();
});

test('switching before the portrait module arrives cannot break Remix', async ({ page }) => {
  let release!: () => void;
  const delayed = new Promise<void>((resolve) => (release = resolve));
  await page.route(/portrait-.*js$/, async (route) => {
    await delayed;
    await route.continue();
  });
  const loaded = page.waitForResponse(/portrait-.*js$/);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.print')).toBeHidden();
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  release();
  await loaded;
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enhanced' }).click();
  await expect(page.getByRole('button', { name: 'Remix portrait' })).toBeVisible();
  await expect(page.locator('#render')).toBeVisible();
  await expect(page.locator('.render-name')).toHaveText('Scanlines');
});

test('Lo-Fi remixes stay on the same grid when space widths change', async ({ page }) => {
  await page.setViewportSize({ width: 448, height: 794 });
  await page.addInitScript(() => localStorage.setItem('dkoder-mode', 'lofi'));
  await page.goto('/');
  const face = page.locator('.ascii');
  await expect(face).toHaveAttribute('data-style', 'Blocks');
  const bounds = await face.boundingBox();
  const prints: Buffer[] = [];
  for (const name of ['Blocks', 'ASCII', 'Binary']) {
    await page.getByRole('radio', { name, exact: true }).check();
    await expect(face).toHaveAttribute('data-style', name);
    await expect(face.locator('svg')).toHaveCSS('color', 'rgb(165, 232, 179)');
    expect(await face.boundingBox()).toEqual(bounds);
    const reference = await face.screenshot();
    expect(prints.some((print) => print.equals(reference)), name).toBe(false);
    prints.push(reference);
    // Uneven advances used to pull the lighter and darker glyphs apart.
    const spacing = await page.addStyleTag({
      content: '.ascii, .ascii text { word-spacing: 0.25ch }',
    });
    expect.soft((await face.screenshot()).equals(reference), name).toBe(true);
    await spacing.evaluate((style) => (style as HTMLStyleElement).remove());
  }
});

test('Lo-Fi can remix the portrait when canvas is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.locator('.print')).toBeVisible();
  const face = page.locator('.ascii');
  const rows = (await face.textContent())!.split('\n');
  expect(rows).toHaveLength(300);
  expect(rows.every((row) => row.length <= 360)).toBe(true);
  // Each 3 × 4 group contributes one character to the two text prints.
  const drawing = rows
    .filter((_, y) => y % 4 === 1)
    .flatMap((row) => [...row].filter((_, x) => x % 3 === 1))
    .join('')
    .replace(/\s/g, '');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const remix = page.getByRole('button', { name: 'Remix portrait' });
  await expect(page.locator('.render-name')).toHaveText('Blocks');
  await expect(face.locator('svg path').first()).toBeVisible();
  await expect(face).toHaveText('');
  await remix.click();
  await expect(page.locator('.render-name')).toHaveText('ASCII');
  await expect(face).toHaveText(drawing);
  // The two catchlights follow the tilt of the cap at cells (51, 27) and (68, 29).
  const highlights = await face.locator('text').evaluate((text) => {
    const xs = text.getAttribute('x')!.split(' ').map(Number);
    const ys = text.getAttribute('y')!.split(' ').map(Number);
    return [...text.textContent!].flatMap((glyph, i) => glyph === '*' ? [[xs[i], ys[i]]] : []);
  });
  expect(highlights).toEqual([[153, 111.75], [204, 119.75]]);
  await remix.click();
  await expect(page.locator('.render-name')).toHaveText('Binary');
  const binary = (await face.textContent())!;
  expect(binary).toMatch(/^[01]+$/);
  expect(binary).toHaveLength(drawing.length);
  const bytes = binary.slice(0, 96).match(/.{8}/g)!;
  expect(bytes.map((byte) => String.fromCharCode(parseInt(byte, 2))).join('')).toBe('Dmytro Koval');
  await remix.click();
  await expect(page.locator('.render-name')).toHaveText('Blocks');
  await expect(face).toHaveText('');
});

test('audio is generated only for intentional actions while sound is enabled', async ({ page }) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const played: number[] = [];
    Object.assign(window, { played });
    AudioBufferSourceNode.prototype.start = function (...args) {
      const samples = this.buffer?.getChannelData(0) ?? [];
      played.push(Math.max(...samples.map(Math.abs)));
      return start.apply(this, args);
    };
  });
  const samples = () => page.evaluate(() => Reflect.get(window, 'played') as number[]);
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  expect(await samples()).toEqual([]);
  await page.getByRole('button', { name: /sound/i }).click();
  await expect.poll(samples).toHaveLength(1);
  const [peak] = await samples();
  expect(peak).toBeGreaterThan(0);
  expect(peak).toBeLessThan(0.25);
  await page.getByRole('button', { name: /sound/i }).click();
  await page.getByRole('button', { name: 'Enhanced' }).click();
  expect(await samples()).toHaveLength(1);
});

test('a suspended output cannot replay a backlog of clicks', async ({ page }) => {
  await page.addInitScript(() => {
    const disconnect = AudioBufferSourceNode.prototype.disconnect;
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' });
    AudioContext.prototype.resume = () => new Promise<void>(() => {});
    AudioBufferSourceNode.prototype.disconnect = function () {
      if (this.buffer) Object.assign(window, { discarded: true });
      Reflect.apply(disconnect, this, []);
    };
  });
  await page.goto('/');
  await page.locator('#sound').click();
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'discarded'))).toBe(true);
});

test('desktop Lo-Fi keeps the portrait clear of its controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const pre = (await page.locator('pre').boundingBox())!;
  const button = (await page.getByRole('button', { name: 'Remix portrait' }).boundingBox())!;
  expect(pre.y + pre.height).toBeLessThanOrEqual(button.y);
});
