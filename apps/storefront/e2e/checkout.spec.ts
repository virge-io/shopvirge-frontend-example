import { expect, type Page, test } from '@playwright/test';

const PRODUCT = '/en/p/AP-SHELL/storm-shell-jacket';

async function addToCart(page: Page, quantity = 1) {
  await page.goto(PRODUCT);
  for (let i = 1; i < quantity; i++) await page.getByRole('button', { name: '+' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByText('Added to your cart')).toBeVisible();
}

test('empty cart', async ({ page }) => {
  await page.goto('/en/cart');
  await expect(page.getByText('Your cart is empty')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('cart persists, changes quantity and removes lines', async ({ page }) => {
  await addToCart(page, 2);
  await page.goto('/en/cart');
  const line = page.getByRole('listitem').filter({ hasText: /storm shell jacket/i });
  await expect(line.getByLabel('Quantity')).toHaveText('2');

  await page.reload();
  await expect(line.getByLabel('Quantity')).toHaveText('2');

  await line.getByRole('button', { name: '−' }).click();
  await expect(line.getByLabel('Quantity')).toHaveText('1');

  await line.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('order form validates, then creates the order and opens payment', async ({ page }) => {
  await addToCart(page);
  await page.goto('/en/cart');
  const submit = page.getByRole('button', { name: 'Continue to payment' });
  await expect(submit).toBeEnabled();

  await submit.click();
  await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Email address').fill('e2e@example.com');
  await page.getByRole('checkbox', { name: /terms and conditions/i }).click();
  await submit.click();

  await expect(page).toHaveURL(/\/en\/checkout\/[0-9a-f-]{36}/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
  // Without Stripe keys the shop says so; with keys the Stripe form loads.
  await expect(
    page
      .getByText('Online payments are not configured for this shop yet.')
      .or(page.getByRole('button', { name: /^Pay / })),
  ).toBeVisible({ timeout: 20_000 });
});
