import { expect, test } from '@playwright/test';

const REPO = '/repos/6f1c2a3e-0b7d-4c55-9a51-3f2e8d1b7c10';

test('home shows the product and the connect form', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('pull request costs');
  await expect(page.getByLabel('GitHub repository')).toBeVisible();
  await page.getByRole('button', { name: 'Connect repository' }).click();
  await expect(page.getByText(/Paste a repository URL/)).toBeVisible();
});

test('overview totals debt and links to a pull request', async ({ page }) => {
  await page.goto(REPO);
  await expect(page.getByText('Open debt in pull requests')).toBeVisible();
  await page.getByRole('link', { name: /Retry failed webhook deliveries/ }).click();
  await expect(page).toHaveURL(/pulls\/482$/);
  await expect(page.getByRole('heading', { name: /4 findings/ })).toBeVisible();
});

test('asking a question streams an answer with sources', async ({ page }) => {
  await page.goto(`${REPO}/ask`);
  await page.getByLabel('Question', { exact: true }).fill('Are refunds idempotent?');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(page.getByText('Sources')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('link', { name: /idempotency\.ts/ })).toBeVisible();
});

test('no horizontal scroll on any page', async ({ page }) => {
  for (const path of ['/', REPO, `${REPO}/pulls/482`, `${REPO}/ask/c-1`]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
