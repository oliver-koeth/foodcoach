import { expect, test } from '@playwright/test';

test('dashboard renders top bar, daily overview, and meal cards', async ({ page }) => {
  await page.goto('/dashboard');

  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(page.getByTestId('daily-overview')).toBeVisible();
  await expect(page.getByTestId('meals-overview')).toBeVisible();

  await expect(page.getByText('Breakfast')).toBeVisible();
  await expect(page.getByText('Training')).toBeVisible();
});

test('settings changes persist after reload', async ({ page }) => {
  await page.goto('/settings');

  await page.getByLabel('Meal Log tab').fill('Meal Log');
  await page.getByLabel('Meal Plan tab').fill('Meal Plan');
  await page.getByLabel('Carbs max scale (g)').fill('180');
  await page.getByRole('combobox').selectOption('dark');

  await page.getByRole('button', { name: 'Save settings' }).click();
  await page.reload();

  await expect(page.getByLabel('Carbs max scale (g)')).toHaveValue('180');
  await expect(page.getByRole('combobox')).toHaveValue('dark');
});

test('theme toggle persists across reloads', async ({ page }) => {
  await page.goto('/dashboard');
  const html = page.locator('html');

  const hadDark = await html.evaluate((node) => node.classList.contains('dark'));
  await page.getByTestId('theme-toggle').click();
  await expect
    .poll(async () => html.evaluate((node) => node.classList.contains('dark')))
    .toBe(!hadDark);
  await page.reload();
  await expect
    .poll(async () => html.evaluate((node) => node.classList.contains('dark')))
    .toBe(!hadDark);
});

test('entries toggle expands and collapses meal details', async ({ page }) => {
  await page.goto('/dashboard');

  const breakfastCard = page.getByTestId('meal-card-breakfast');
  await breakfastCard.getByRole('button', { name: /Entries:/ }).click();
  await expect(breakfastCard.getByRole('columnheader', { name: 'Fat' })).toBeVisible();

  await breakfastCard.getByRole('button', { name: /Entries:/ }).click();
  await expect(breakfastCard.getByRole('columnheader', { name: 'Fat' })).toBeHidden();
});

test('zero-entry meal shows meal plan suggestion when expanded', async ({ page }) => {
  await page.goto('/dashboard');

  const eveningSnackCard = page.getByTestId('meal-card-evening-snack');
  await eveningSnackCard.getByRole('button', { name: /Entries:/ }).click();
  await expect(eveningSnackCard.getByText('Skyr with chia seeds')).toBeVisible();
});

test('day navigation changes date and shows no data for empty day', async ({ page }) => {
  await page.goto('/dashboard');

  const dayLabel = page.getByTestId('selected-day');
  const before = await dayLabel.textContent();
  await page.getByTestId('next-day-btn').click();

  await expect(dayLabel).not.toHaveText(before ?? '');
  await expect(page.getByTestId('no-data')).toBeVisible();
});
