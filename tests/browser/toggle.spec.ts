import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

test('a toggle without aria-pressed starts unpressed and switches on each click', async ({ page }) => {
  await mount(page, '<button class="rl-button" data-rl-toggle>Like</button>');
  const button = page.getByRole('button', { name: 'Like' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('a toggle with aria-disabled does not switch', async ({ page }) => {
  await mount(page, '<button class="rl-button" data-rl-toggle aria-pressed="false" aria-disabled="true">Like</button>');
  await page.getByRole('button', { name: 'Like' }).dispatchEvent('click');
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'false');
});

test('calling init again does not make one click count twice', async ({ page }) => {
  await mount(page, '<button class="rl-button" data-rl-toggle>Like</button>');
  await page.evaluate(() => { window.Rimlit.init(); window.Rimlit.init(document.body); });
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
});

test('a control in a nested region switches once', async ({ page }) => {
  await mount(page, '<section class="rimlit"><button class="rl-button" data-rl-toggle>Inner</button></section>');
  await page.getByRole('button', { name: 'Inner' }).click();
  await expect(page.getByRole('button', { name: 'Inner' })).toHaveAttribute('aria-pressed', 'true');
});
