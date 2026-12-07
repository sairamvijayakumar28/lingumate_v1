import { test, expect } from '@playwright/test';

test('onboarding to dashboard, then a lesson', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Start learning' }).click();
  await page.getByLabel('Nickname').fill('Ravi');
  await page.getByRole('button', { name: 'Create profile' }).click();
  await expect(page.getByRole('heading', { name: /welcome back, ravi/i })).toBeVisible();
  await page.goto('/lessons/present-simple');
  await page.getByRole('button', { name: 'goes', exact: true }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Correct!')).toBeVisible();
});

test('navigation and unsupported-state pages render', async ({ page }) => {
  for (const [path, name] of [['/lessons', /lesson library/i], ['/grammar', /grammar practice/i], ['/vocabulary', /vocabulary/i], ['/roleplay', /conversation roleplay/i], ['/settings/api', /api configuration/i]] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
});

test('data deletion', async ({ page }) => {
  await page.goto('/settings/privacy');
  await page.getByRole('button', { name: /delete all my data/i }).click();
  await page.getByRole('button', { name: /yes, delete everything/i }).click();
  await expect(page.getByText(/all data deleted/i)).toBeVisible();
});
