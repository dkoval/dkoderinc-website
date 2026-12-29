import { chromium } from '@playwright/test';

// Run against a production preview. Each sample has an empty HTTP cache.
const url = process.argv[2] ?? 'http://127.0.0.1:4173/';
const mobile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const conditions = { cpuSlowdown: 4, latencyMs: 150, downKbps: 1600, upKbps: 750 };

function observeLoad() {
  const metrics = (window.lab = { lcpMs: null, cls: 0, firstInputToPaintMs: null });
  function watch(type, record) {
    new PerformanceObserver((list) => list.getEntries().forEach(record)).observe({ type, buffered: true });
  }
  watch('largest-contentful-paint', (entry) => {
    metrics.lcpMs = Math.round(entry.startTime);
  });
  watch('first-input', (entry) => {
    metrics.firstInputToPaintMs = entry.duration;
  });
  let start = 0,
    previous = 0,
    score = 0;
  watch('layout-shift', ({ startTime, hadRecentInput, value }) => {
    if (hadRecentInput) return;
    if (!score || startTime - previous >= 1000 || startTime - start >= 5000) {
      start = startTime;
      score = 0;
    }
    previous = startTime;
    score += value;
    metrics.cls = Math.max(metrics.cls, score);
  });
}

async function sample(browser, mode, storageState) {
  const context = await browser.newContext({ ...mobile, storageState });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: conditions.cpuSlowdown });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: conditions.latencyMs,
    downloadThroughput: conditions.downKbps * 125,
    uploadThroughput: conditions.upKbps * 125,
  });
  await page.addInitScript(observeLoad);
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  if ((await page.locator('html').getAttribute('data-mode')) !== mode) throw Error(`Expected ${mode}`);
  const load = await page.evaluate(() => {
    const responses = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ];
    return {
      requests: responses.length,
      encodedBytes: responses.reduce((sum, item) => sum + item.encodedBodySize, 0),
      fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime),
    };
  });
  await page.getByRole('button', { name: /menu/i }).tap();
  await page.waitForFunction(() => window.lab.firstInputToPaintMs !== null);
  const vitals = await page.evaluate(() => window.lab);
  await context.close();
  return { mode, ...load, ...vitals };
}

const browser = await chromium.launch();
try {
  // Capture the visitor's real persisted preference without warming measured contexts.
  const setup = await browser.newPage(mobile);
  await setup.goto(url);
  await setup.getByRole('button', { name: 'Lo-Fi' }).tap();
  await setup.locator('html[data-mode=lofi]').waitFor();
  const saved = await setup.context().storageState();
  await setup.close();
  const runs = [];
  for (let i = 0; i < 3; i++) {
    runs.push(await sample(browser, 'enhanced'), await sample(browser, 'lofi', saved));
  }
  console.log(JSON.stringify({ url, chromium: browser.version(), mobile, conditions, runs }, null, 2));
} finally {
  await browser.close();
}
