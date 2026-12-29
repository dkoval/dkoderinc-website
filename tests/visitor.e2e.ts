import { test, expect } from 'e2e';

test.describe('A visitor follows Dmytro’s work', () => {
  test.beforeEach(async ({ app }) => {
    await app.open('/');
  });

  test('the current employer link reveals the matching role', async ({ screen }) => {
    await screen.getByRole('link', 'ARQ').tap();

    await expect(screen.getByText(/I joined as the first engineer/)).toBeVisible();
  });

  test('funding before the last approval cannot release a payment', async ({ screen }) => {
    await screen.getByRole('link', 'Explore work').tap();
    const example = screen.getByRole('group', 'Try the balance check');
    await example.waitFor();

    await example.getByRole('checkbox', 'Funds received').tap();
    await example.getByRole('checkbox', 'Second approval').tap();

    await expect(example.getByRole('status')).toHaveText('1/2 approvals');
  });
});
