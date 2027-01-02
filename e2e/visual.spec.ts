import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', timezoneId: 'Europe/Warsaw' });

// Keep review captures separate from the references used for local comparisons.
async function review(target: Page | Locator, file: string, maxDiffPixelRatio = 0) {
  if (process.env.FULL_VISUAL === '1') {
    await expect(target).toHaveScreenshot(file, { animations: 'disabled', maxDiffPixelRatio });
  } else {
    await target.screenshot({ path: test.info().outputPath(file), animations: 'disabled' });
  }
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [568, 320],
  [768, 1024],
  [1440, 900],
]) {
  test(`landing at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Remix portrait' })).toBeVisible();
    for (const name of ['Enhanced', 'Lo-Fi'] as const) {
      const control = page.getByRole('button', { name });
      await control.click();
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await review(page, `${name}-${width}.png`, 0.001);
    }
  });
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`experience timeline with one open role at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#ubs');
    await expect(page.locator('#ubs')).toHaveJSProperty('open', true);
    for (const mode of ['Enhanced', 'Lo-Fi']) {
      await page.getByRole('button', { name: mode }).click();
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await review(page.locator('#roles'), `timeline-${mode}-${width}.png`);
    }
  });

  test(`portrait remixes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const remix = page.getByRole('button', { name: 'Remix portrait' });
    await expect(remix).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const [mode, selector, [opening, ...next]] of [
      ['Enhanced', '.portrait', ['Scanlines', 'ASCII', 'Matrix']],
      ['Lo-Fi', '.ascii', ['Blocks', 'ASCII', 'Binary']],
    ] as const) {
      await page.getByRole('button', { name: mode }).click();
      await page.mouse.move(0, 0);
      await expect(page.locator('.render-name')).toHaveText(opening);
      // Capture every print with the same keyboard focus, including wraparound.
      for (const name of [...next, opening]) {
        await remix.press('Enter');
        await expect(page.locator('.render-name')).toHaveText(name);
        const artwork = mode === 'Lo-Fi' && name === 'ASCII' ? 'Lo-Fi-ASCII' : name;
        await expect(page.locator(selector)).toBeVisible();
        await review(page.locator(selector), `${artwork}-${width}.png`);
      }
    }
  });
}

test('recruiter reading path', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#about');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#about h2')).toBeInViewport();
  await expect(page.locator('#about + .landscape img')).toBeVisible();
  await review(page, 'about.png');
  await page.goto('/#skills');
  await expect(page.locator('#skills h2')).toBeInViewport();
  await expect(page.locator('#skills + .landscape img')).toBeVisible();
  await review(page, 'skills.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#journey');
  await page.locator('.all-roles').press('Enter');
  await expect(page.locator('#roles details[open]')).toHaveCount(7);
  await review(page, 'roles.png');
});

test('featured work in both editions', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#work');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#work h2')).toBeInViewport();
  await expect(page.locator('#work + .landscape img')).toBeVisible();
  await review(page, 'work.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#work');
  await expect(page.locator('header').getByRole('link', { name: 'Back to top' })).toBeInViewport({ ratio: 1 });
  await review(page, 'work-mobile.png');
  await page.goto('/#trade-search');
  await expect(page.locator('#trade-search h3')).toBeInViewport();
  await expect(page.locator('#work + .landscape img')).toBeVisible();
  await review(page, 'trade-search.png');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await page.goto('/#work');
  await page.mouse.move(0, 0);
  await expect(page.locator('#payments h3')).toBeInViewport();
  await review(page, 'work-lofi.png');
});

test('phone illustrations in Enhanced and the compact Lo-Fi ending', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  for (const id of ['about', 'work', 'journey', 'skills', 'contact']) {
    const scene = page.locator(`#${id} + .landscape`);
    await scene.scrollIntoViewIfNeeded();
    await expect(scene.locator('img')).toBeVisible();
    await review(scene, `landscape-${id}-Enhanced.png`);
  }
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await page.goto('/#contact');
  await expect(page.locator('footer')).toBeInViewport();
  await review(page, 'contact-lofi.png');
});
