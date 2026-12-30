import { test, expect } from 'e2e';

test.describe('A visitor follows Dmytro’s work', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('the current employer link reveals the matching role', async ({ screen }) => {
    await screen.getByRole('link', 'ARQ').tap();
    await expect(screen.getByText(/payment integration for ARQ USDs/)).toBeVisible();
  });

  test('the main work link reaches the two projects without extra clicks', async ({ screen }) => {
    await screen.getByRole('link', 'Explore work').tap();
    await expect(screen.getByText('One API for treasury payouts')).toBeVisible();
    await expect(screen.getByText('Streaming search for trades and orders')).toBeVisible();
  });
});
