import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const mode = (page: Page, name: 'Enhanced' | 'Lo-Fi') => page.getByRole('button', { name });
const contact = (page: Page) => page.locator('#contact').getByRole('link', { name: 'Email', exact: true });

test('presents the site identity, metadata and working links immediately', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Dmytro Koval/i })).toBeInViewport();
  const headline = 'Software engineer · Tinkerer';
  await expect(page.locator('.role')).toHaveText(headline);
  await expect(page).toHaveTitle(`Dmytro Koval — ${headline}`);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /^https:\/\/dkoderinc\.com\/?$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', headline);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /Dmytro Koval/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary');
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', headline);
  await expect(page.locator('meta[property^="og:image"], meta[name^="twitter:image"]')).toHaveCount(0);
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent())!,
  );
  expect(JSON.stringify(schema)).toContain('"Person"');
  const portrait = await page.request.get(new URL(schema.image).pathname);
  expect(portrait.headers()['content-type']).toMatch(/^image\//);
  const profile = page.getByRole('link', { name: 'X', exact: true });
  await expect(profile).toHaveAttribute('href', 'https://x.com/dkovalbuzz');
  expect(schema.sameAs).toContain(await profile.getAttribute('href'));
  const channels = ['GitHub', 'LinkedIn', 'Email'];
  await expect(page.locator('.social a')).toHaveText(channels);
  const contactLinks = page.locator('#contact a');
  await expect(contactLinks).toHaveText([...channels, 'X']);
  const colors = await contactLinks.evaluateAll((links) => links.map((link) => getComputedStyle(link).color));
  expect(new Set(colors).size).toBe(1);
  await expect(contact(page)).toBeVisible();
  await expect(contact(page)).toHaveAttribute('href', 'mailto:dkoderinc@gmail.com');
  await expect(page.locator('a[href^="https://github.com/"]').first()).toBeVisible();
  const broken = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute('href')!)
        .filter((hash) => !document.getElementById(hash.slice(1))),
    );
  expect(broken).toEqual([]);
  expect(errors).toEqual([]);
});

test('opens with a profile that links to the two featured projects', async ({ page }) => {
  await page.goto('/#about');
  const ids = ['home', 'about', 'work', 'journey', 'skills', 'contact'];
  expect(await page.locator('main > section').evaluateAll((items) => items.map((el) => el.id))).toEqual(ids);
  expect(await page.locator('nav a').evaluateAll((items) => items.map((el) => el.getAttribute('href'))))
    .toEqual(ids.map((id) => '#' + id));
  await expect(page.locator('#about').getByRole('link', { name: 'ARQ USDs' }))
    .toHaveAttribute('href', 'https://reserves.bridge.xyz/usds_arq');
  expect((await page.locator('main').textContent())!.match(/Glia/g)).toHaveLength(1);
  await expect(page.locator('#glia summary')).toContainText('Glia');
  const projectIds = await page.locator('#work article').evaluateAll((items) => items.map((el) => el.id));
  const aboutLinks = page.locator('#about a[href^="#"]');
  expect(await aboutLinks.evaluateAll((items) => items.map((el) => el.getAttribute('href'))))
    .toEqual(projectIds.map((id) => '#' + id));
  for (const id of projectIds) {
    await page.locator(`#about a[href="#${id}"]`).click();
    await expect(page.locator('#' + id + ' h3')).toBeInViewport();
    await page.goBack();
    await expect(page.locator('#about')).toBeInViewport();
  }
});

test('opens every role, preserves that choice across modes and reflects individual changes', async ({ page }) => {
  await page.goto('/#journey');
  const all = page.locator('.all-roles');
  const open = page.locator('#roles details[open]');
  await all.press('Enter');
  await expect(open).toHaveCount(7);
  await expect(all).toHaveAttribute('aria-expanded', 'true');
  await mode(page, 'Lo-Fi').click();
  await expect(open).toHaveCount(7);
  await page.locator('#glia summary').click();
  await expect(all).toHaveText('Expand all roles');
  await expect(open).toHaveCount(6);
  await all.click();
  await expect(open).toHaveCount(7);
  await all.click();
  await expect(open).toHaveCount(0);
  await expect(all).toBeInViewport();
});

test('switches modes without losing the expanded role or its location', async ({ page }) => {
  await page.goto('/#arq');
  await expect(mode(page, 'Enhanced')).toHaveAttribute('aria-pressed', 'true');
  const story = page.locator('#arq');
  await expect(story).toHaveJSProperty('open', true);
  await mode(page, 'Lo-Fi').click();
  await expect(page).toHaveURL(/#arq$/);
  await expect(story).toHaveJSProperty('open', true);
  await expect(story).toBeInViewport();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'lofi');
  await expect(mode(page, 'Lo-Fi')).toHaveAttribute('aria-pressed', 'true');
  await mode(page, 'Enhanced').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'enhanced');
});

test('keeps sound off until selected and remembers both settings', async ({ page }) => {
  const sound = page.getByRole('button', { name: /sound/i });
  const media: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'media') media.push(r.url());
  });
  await page.goto('/');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  expect(media).toEqual([]);
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await mode(page, 'Lo-Fi').click();
  await sound.click();
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('keeps section labels and positions stable as the current glyph changes', async ({ page }) => {
  await page.setViewportSize({ width: 961, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const nav = page.getByRole('navigation', { name: 'Primary' });
  const links = nav.getByRole('link');
  const names = ['Home', 'About', 'Work', 'Experience', 'Skills', 'Contact'];
  const positions = () => links.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().x));
  const initial = await positions();
  for (const [i, name] of names.entries()) {
    const link = links.nth(i);
    await expect(link).toHaveAccessibleName(name);
    await expect(link).toBeInViewport({ ratio: 1 });
    await link.press('Enter');
    await expect(nav.locator('[aria-current="location"]')).toHaveAccessibleName(name);
    expect(await positions()).toEqual(initial);
  }
  await mode(page, 'Lo-Fi').click();
  await expect(nav.locator('svg:visible')).toHaveCount(0);
  await expect(links).toHaveText(names);
});

test('hero links land in the same place after a fast wheel return to the top', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const id of ['work', 'contact']) {
    const action = page.locator(`.actions a[href="#${id}"]`);
    await action.click();
    await expect(page).toHaveURL('/#' + id);
    await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#' + id);
    const destination = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, -7000);
    await page.waitForFunction(() => scrollY < 1);
    await action.click();
    // A bounce can pull the page back *after* it first reaches the destination.
    await expect
      .poll(() => page.evaluate(async () => {
        const start = scrollY;
        for (let frame = 0; frame < 8; frame++) await new Promise(requestAnimationFrame);
        return [start, scrollY];
      }))
      .toEqual([destination, destination]);
    await page.locator('nav a[href="#home"]').click();
  }
});

test('continuing wheel input can move away from a hero destination without snapping back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const action = page.getByRole('link', { name: 'Explore work' });
  await action.hover();
  await page.mouse.down();
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
  await page.mouse.up();
  await expect(page).toHaveURL('/#work');
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#work');

  // Model scrolling already applied by the browser before a non-cancelable tick arrives.
  const positions = await page.evaluate(() => {
    const start = scrollY;
    scrollBy({ top: -100, behavior: 'instant' });
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: false }));
    return { start, after: scrollY };
  });
  expect(positions.after).toBeLessThan(positions.start);
  await page.mouse.wheel(0, -300);
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#about');
});

test('a fresh wheel gesture works as soon as Work is displayed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore work' }).click();
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#work');
  // Let the browser paint the fragment before simulating a new gesture.
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.mouse.wheel(0, -300);
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#about');
});

test('one return key stays in the margin across sections and restores keyboard focus', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 961, height: 740 });
  await page.goto('/');
  const back = page.getByRole('link', { name: 'Back to top' });
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  for (const name of ['Enhanced', 'Lo-Fi'] as const) {
    await mode(page, name).click();
    await expect(back).not.toBeInViewport();
    await page.getByRole('link', { name: 'Explore work' }).press('Enter');
    await expect(page).toHaveURL(/#work$/);
    await expect(back).toBeInViewport({ ratio: 1 });
    const position = (await back.boundingBox())!;
    for (const section of ['about', 'journey', 'skills', 'contact', 'work']) {
      await page.locator(`nav a[href="#${section}"]`).click();
      await expect(page).toHaveURL('/#' + section);
      const bounds = (await page.locator('#' + section).boundingBox())!;
      expect(position.x).toBeGreaterThan(bounds.x + bounds.width);
      expect(await back.boundingBox()).toEqual(position);
    }
    await back.press('Enter');
    await expect(page).toHaveURL(/#home$/);
    await expect(page.locator('#home')).toBeFocused();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(back).not.toBeInViewport();
    await page.keyboard.press(tab);
    await expect(page.locator('.intro a').first()).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/#work$/);
    await expect(back).toBeInViewport({ ratio: 1 });
    await back.click();
  }
});

test('keeps a focused return key on screen when the layout changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#work');
  const key = page.getByRole('link', { name: 'Back to top' });
  await expect(key).toBeInViewport({ ratio: 1 });
  await key.focus();
  await page.setViewportSize({ width: 768, height: 900 });
  const headerKey = page.locator('header').getByRole('link', { name: 'Back to top' });
  await expect(headerKey).toBeFocused();
  await expect(headerKey).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.locator('#home')).toBeFocused();
});

test('keeps the short landscape menu in view and returns focus on Escape', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu' });
  const nav = page.getByRole('navigation', { name: 'Primary' });
  for (const name of ['Enhanced', 'Lo-Fi'] as const) {
    await mode(page, name).click();
    await menu.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('link', { name: 'Contact' })).toBeInViewport({ ratio: 1 });
    // macOS WebKit uses Option-Tab to include links in keyboard traversal.
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    await expect(nav.getByRole('link', { name: 'Home' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(nav).toBeHidden();
  }
});

test('honors direct links, keyboard disclosure and browser history', async ({ page }) => {
  await page.goto('/#journey');
  await expect(page.locator('#journey')).toBeInViewport();
  const detail = page.locator('#journey details').first();
  const wasOpen = await detail.evaluate((el) => el.hasAttribute('open'));
  await detail.locator('summary').press('Enter');
  await expect(detail).toHaveJSProperty('open', !wasOpen);
  const about = page.locator('nav a[href="#about"]').first();
  await about.press('Enter');
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/#journey$/);
  await expect(page.locator('#journey')).toBeInViewport();
  await page.goForward();
  await expect(page.locator('#about')).toBeInViewport();
});

test('keeps preferences usable when storage is denied', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage unavailable', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await mode(page, 'Lo-Fi').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'lofi');
  await mode(page, 'Enhanced').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'enhanced');
  expect(errors).toEqual([]);
});

test('offers static content with reduced motion and unavailable graphics', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.route(/\.(webp|avif|png|jpe?g)$/, (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(contact(page)).toBeVisible();
  for (const name of ['Lo-Fi', 'Enhanced'] as const) {
    await mode(page, name).click();
    await expect(mode(page, name)).toHaveAttribute('aria-pressed', 'true');
    expect(
      await page.evaluate(() =>
        document
          .getAnimations()
          .some(
            (animation) =>
              animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity,
          ),
      ),
    ).toBe(false);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('reads and expands stories and finds contact information', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Get in touch' }).click();
    await page.getByRole('link', { name: 'Back to top' }).click();
    await expect(page.locator('header')).toBeInViewport({ ratio: 1 });
    for (const id of ['trade-search', 'payments']) {
      await expect(page.locator('#' + id + ' p').first()).toBeVisible();
    }
    for (const id of ['ubs', 'glia']) {
      const detail = page.locator('#' + id);
      await expect(detail.locator('p').first()).toBeHidden();
      await detail.locator('summary').click();
      await expect(detail.locator('p').first()).toBeVisible();
    }
    await expect(contact(page)).toBeVisible();
  });
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } });
  test('the header offers a return until the full footer link is in view', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const name of ['Enhanced', 'Lo-Fi'] as const) {
      await mode(page, name).tap();
      const controls = await page.locator('.controls').boundingBox();
      for (const label of ['About', 'Work', 'Experience', 'Contact']) {
        await expect(page.locator('.brand')).toHaveAccessibleName('dkoderinc home');
        await page.getByRole('button', { name: 'Menu' }).tap();
        await page.getByRole('navigation').getByRole('link', { name: label }).tap();
        const footer = label === 'Contact';
        const back = page.locator(footer ? 'footer' : 'header').getByRole('link', { name: 'Back to top' });
        await expect(back).toBeInViewport({ ratio: 1 });
        await expect(page.locator('header .top-key')).toBeVisible({ visible: !footer });
        expect(await page.locator('.controls').boundingBox()).toEqual(controls);
        const box = (await back.boundingBox())!;
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
        await back.tap();
        await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#home');
      }
    }
  });

  test('the timeline keeps every role and the bulk control separately tappable', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#journey');
    const all = page.locator('.all-roles');
    const roles = page.locator('#roles details');
    for (const edition of ['Enhanced', 'Lo-Fi'] as const) {
      await mode(page, edition).tap();
      await page.evaluate(() => document.fonts.ready);
      const overlap = await roles.evaluateAll((items) =>
        items.some((row) => {
          const date = row.querySelector('.meta')!.getBoundingClientRect();
          const name = row.querySelector('.record-name')!.getBoundingClientRect();
          const mark = row.querySelector('.company-mark')!.getBoundingClientRect();
          return date.bottom > name.top || mark.right > Math.min(date.left, name.left);
        }),
      );
      expect(overlap, edition).toBe(false);

      // The first row used to cover the bottom edge of the bulk control.
      const box = (await all.boundingBox())!;
      await all.tap({ position: { x: box.width / 2, y: box.height - 2 } });
      await expect(all).toHaveAttribute('aria-expanded', 'true');
      await all.tap();
      for (const role of await roles.all()) {
        const mark = role.locator('.company-mark');
        await expect(mark).toHaveAttribute('aria-hidden', 'true');
        await mark.tap();
        await expect(role).toHaveJSProperty('open', true);
        await role.locator('summary').tap();
        await expect(role).toHaveJSProperty('open', false);
      }
      await page.setViewportSize({ width: 568, height: 320 });
      await page.locator('#journey').evaluate((section) => section.scrollIntoView());
      await expect(roles.first().locator('summary')).toBeInViewport({ ratio: 1 });
      await page.setViewportSize({ width: 320, height: 568 });
    }
  });

  test('each portrait bar is a separate touch target in both modes', async ({ page }) => {
    await page.goto('/');
    const styles = page.getByRole('radiogroup', { name: 'Portrait style' });
    for (const [edition, names] of [
      ['Enhanced', ['ASCII', 'Scanlines', 'Matrix']],
      ['Lo-Fi', ['Binary', 'Blocks', 'ASCII']],
    ] as const) {
      await mode(page, edition).tap();
      for (const index of [2, 1, 0]) {
        const radio = styles.getByRole('radio').nth(index);
        await expect(radio).toBeVisible();
        await expect(radio).toHaveAccessibleName(names[index]);
        const box = (await radio.boundingBox())!;
        expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
        expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
        await radio.tap();
        await expect(radio).toBeChecked();
        await expect(page.locator('.render-name')).toHaveText(names[index]);
      }
    }
  });

  test('dismisses the menu on an outside tap or a switch to desktop navigation', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.tap();
    const work = (await page.getByRole('link', { name: 'Explore work' }).boundingBox())!;
    await page.touchscreen.tap(work.x + work.width / 2, work.y + work.height / 2);
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(/\/$/);
    await menu.tap();
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator('#menu')).toHaveAttribute('aria-expanded', 'false');
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('nav')).toBeHidden();
  });

  test('reaches contact via the mobile menu and fits portrait and landscape screens', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /menu/i }).tap();
    await page.locator('nav a[href="#contact"] svg').tap();
    await expect(page.locator('nav')).toBeHidden();
    await expect(contact(page)).toBeInViewport();
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [768, 1024],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      for (const name of ['Lo-Fi', 'Enhanced'] as const) {
        await mode(page, name).tap();
        await expect(mode(page, name)).toHaveAttribute('aria-pressed', 'true');
        await expect(page).toHaveURL(/#contact$/);
        const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(contentWidth, `${name} at ${width}×${height}`).toBeLessThanOrEqual(width);
      }
    }
  });
});

test('checks WCAG A and AA rules in both modes and open stories', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const detail of await page.locator('details').all()) {
    if (!(await detail.evaluate((el) => el.hasAttribute('open')))) await detail.locator('summary').click();
  }
  for (const name of ['Enhanced', 'Lo-Fi'] as const) {
    await mode(page, name).click();
    await expect(mode(page, name)).toHaveAttribute('aria-pressed', 'true');
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const violations = result.violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => [node.target, node.failureSummary]),
    ]);
    expect.soft(violations, name).toEqual([]);
  }
});
