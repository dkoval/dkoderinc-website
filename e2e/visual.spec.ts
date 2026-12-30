import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce', timezoneId: 'Europe/Warsaw' });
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
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
        animations: 'disabled',
        maxDiffPixelRatio: 0.001,
      });
    }
  });
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`portrait remixes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const remix = page.getByRole('button', { name: 'Remix portrait' });
    await expect(remix).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const [mode, selector, [opening, ...next]] of [
      ['Enhanced', '.portrait', ['ASCII', 'Scanlines', 'Matrix']],
      ['Lo-Fi', '.ascii', ['Binary', 'Blocks', 'ASCII']],
    ] as const) {
      await page.getByRole('button', { name: mode }).click();
      await page.mouse.move(0, 0);
      await expect(page.locator('.render-name')).toHaveText(opening);
      // Capture every print with the same keyboard focus, including wraparound.
      for (const name of [...next, opening]) {
        await remix.press('Enter');
        await expect(page.locator('.render-name')).toHaveText(name);
        const artwork = mode === 'Lo-Fi' && name === 'ASCII' ? 'Lo-Fi-ASCII' : name;
        await expect(page.locator(selector)).toHaveScreenshot(`${artwork}-${width}.png`);
      }
    }
  });
}

test('recruiter reading path', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#about');
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot('about.png');
  await page.goto('/#skills');
  await expect(page).toHaveScreenshot('skills.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#journey');
  await page.locator('.all-roles').press('Enter');
  await expect(page).toHaveScreenshot('roles.png');
});

test('featured work in both editions', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#work');
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot('work.png');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#trade-search');
  await expect(page).toHaveScreenshot('trade-search.png');
  await page.getByRole('button', { name: 'Lo-Fi' }).click();
  await page.goto('/#work');
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('work-lofi.png');
});
