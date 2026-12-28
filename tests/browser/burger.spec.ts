import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

const NAV = `
  <nav class="rl-nav" aria-label="Main">
    <a class="rl-brand" href="#top">Fieldbook</a>
    <button type="button" class="rl-burger" data-rl-burger aria-label="Menu" aria-controls="links" aria-expanded="false">=</button>
    <div class="rl-links" id="links"><a href="#work">Work</a></div>
  </nav>
  <p>Outside</p>`;

test.describe('narrow navigation', () => {
  test.use({ viewport: { width: 400, height: 600 } });

  test.beforeEach(async ({ page }) => {
    await mount(page, NAV);
    await expect(page.getByRole('link', { name: 'Work' })).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('link', { name: 'Work' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('Escape closes the menu and returns focus to its button', async ({ page }) => {
    await page.getByRole('link', { name: 'Work' }).focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: 'Work' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('a click outside closes the menu, even if the application stops the event', async ({ page }) => {
    await page.evaluate(() => document.querySelector('p')!.addEventListener('click', event => event.stopPropagation()));
    await page.getByText('Outside').click();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('following a link closes the menu', async ({ page }) => {
    await page.getByRole('link', { name: 'Work' }).click();
    await expect(page.getByRole('link', { name: 'Work' })).toBeHidden();
  });
});

test('wide navigation shows the links without a menu button', async ({ page }) => {
  await mount(page, NAV);
  await expect(page.getByRole('link', { name: 'Work' })).toBeVisible();
  await expect(page.locator('.rl-burger')).toBeHidden();
});
