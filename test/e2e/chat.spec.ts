import { test, expect } from '@playwright/test';

test.describe('Chat Flow', () => {
  test('should allow user to enter a repository URL', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    const input = page.locator('input[placeholder="https://github.com/owner/repo"]');
    await input.fill('https://github.com/vercel/next.js');
    
    const button = page.locator('button:has-text("Ingest Repository")');
    await expect(button).toBeEnabled();
  });

  test('should navigate to pending page after starting ingestion', async ({ page }) => {
    // We mock the API response for ingestion
    await page.route('**/api/repo/ingest', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ jobId: 'mock-job-123' }),
      });
    });

    await page.goto('http://localhost:3000');
    await page.fill('input[placeholder="https://github.com/owner/repo"]', 'https://github.com/test/repo');
    await page.click('button:has-text("Ingest Repository")');
    
    await expect(page).toHaveURL(/.*chat\/pending\?jobId=mock-job-123/);
    await expect(page.locator('h1')).toContainText('Checking status...');
  });
});
