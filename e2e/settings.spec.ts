import { expect, test } from '@playwright/test';

test('test connection shows parsed rows in fixture mode', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Test connection' }).click();

  await expect(page.getByText('Connection test')).toBeVisible();
  await expect(page.getByText('Success')).toBeVisible();
  await expect(page.getByText('Meal Log rows parsed:')).toBeVisible();
  await expect(page.getByText('Meal Plan rows parsed:')).toBeVisible();
});
