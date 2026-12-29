import { expect, test } from '@playwright/test';

test('a payment with both approvals still needs funds, in either mode', async ({ page }) => {
  await page.goto('/#payments');
  const story = page.locator('#payments');
  await expect(story).toHaveJSProperty('open', true);
  const state = story.getByRole('status');
  const gate = story.getByRole('img', { name: 'Three conditions control payout' });
  await expect(gate).toBeVisible();
  await expect(state).toContainText('0/2');
  await story.getByLabel('First approval').check();
  await expect(state).toContainText('1/2');
  await story.getByLabel('Second approval').check();
  await expect(state).toContainText('Waiting for funds');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await story.getByLabel('Funds received').check();
  await expect(state).toContainText('Ready');
  await story.getByLabel('First approval').uncheck();
  await expect(state).toContainText('1/2');
});

test('the portrait can be re-rendered with a keyboard and restored', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Remix portrait' });
  await button.focus({ timeout: 2000 });
  const image = page.locator('.portrait');
  const original = await image.screenshot({ animations: 'disabled' });
  await page.keyboard.press('Enter');
  await expect(page.getByText('ASCII', { exact: true })).toBeVisible();
  expect(await image.screenshot({ animations: 'disabled' })).not.toEqual(original);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Scanlines', { exact: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Matrix', { exact: true })).toBeVisible();
});

test('a record can be bookmarked and reopened from the URL', async ({ page }) => {
  await page.goto('/#rates');
  await expect(page.locator('#rates')).toHaveJSProperty('open', true);
  await page.locator('#rates summary').click();
  await expect(page.locator('#rates')).toHaveJSProperty('open', false);
  await page.reload();
  await expect(page.locator('#rates')).toHaveJSProperty('open', true);
});

test('the first case is readable immediately and other cases take priority on direct links', async ({
  page,
}) => {
  await page.goto('/#work');
  await expect(page.locator('#payments output')).toBeVisible();
  await page.goto('/#rates');
  await expect(page.locator('#rates')).toHaveJSProperty('open', true);
  await expect(page.locator('#payments')).toHaveJSProperty('open', false);
});

test('manual shows a text portrait and readable narrow records without font or image downloads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const assets: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font' || /\.(webp|png|jpg)$/.test(request.url()))
      assets.push(request.url());
  });
  await page.reload();
  const overlap = await page.locator('summary').evaluateAll((rows) =>
    rows.some((row) => {
      const [meta, name] = Array.from(row.children).map((child) => child.getBoundingClientRect());
      return meta.bottom > name.top && meta.right > name.left;
    }),
  );
  expect(overlap).toBe(false);
  await expect(page.locator('pre')).toBeVisible();
  expect(assets).toEqual([]);
});

test('mode changes preserve anchors near the bottom, even where the scroll range is clamped', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height, id] of [
    [390, 844, 'contact'],
    [768, 1024, 'golden-telecom'],
    [1440, 1080, 'about'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/#' + id);
    await page.evaluate(() => document.fonts.ready);
    for (const name of ['Lo-Fi', 'Enhanced']) {
      const button = page.getByRole('button', { name });
      const box = (await button.boundingBox())!;
      await page.mouse.click(box.x + 10, box.y + 10);
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      const target = page.locator('#' + id);
      await expect(target).toBeInViewport();
      const bounds = (await target.boundingBox())!;
      const top = (await page.locator('header').boundingBox())!.height;
      expect.soft(bounds.y, id + ' should clear the header in ' + name).toBeGreaterThanOrEqual(top - 1);
      const section = id === 'golden-telecom' ? 'journey' : id;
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

test('the FX comparison shows which source is serving before and after the switch', async ({ page }) => {
  await page.goto('/#rates');
  const example = page.locator('#rates');
  await expect(example.getByRole('status')).toContainText('Original feed');
  await example.getByRole('button', { name: 'After switch' }).click();
  await expect(example.getByRole('status')).toContainText('New feed');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await expect(example.getByRole('status')).toContainText('New feed');
  await example.getByRole('button', { name: 'Before switch' }).click();
  await expect(example.getByRole('status')).toContainText('Original feed');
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
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  release();
  await loaded;
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enhanced' }).click();
  await expect(page.getByRole('button', { name: 'Remix portrait' })).toBeVisible();
});

test('Lo-Fi can remix the portrait with text alone when canvas is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const face = page.locator('pre');
  const original = await face.textContent();
  const remix = page.getByRole('button', { name: 'Remix portrait' });
  await remix.click();
  await expect(face).not.toHaveText(original!);
  await remix.click();
  await remix.click();
  await expect(face).toHaveText(original!);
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

test('desktop Lo-Fi keeps the portrait clear of its controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  const pre = (await page.locator('pre').boundingBox())!;
  const button = (await page.getByRole('button', { name: 'Remix portrait' }).boundingBox())!;
  expect(pre.y + pre.height).toBeLessThanOrEqual(button.y);
});
