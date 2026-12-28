import { expect, test } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { rocker, STATES } from '../fixtures/states.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, launchOptions: { args: ['--disable-gpu', '--force-color-profile=srgb'] } });

/**
 * Tall enough for all states. A full-page screenshot would resize the window instead, and Chromium
 * then forgets a part of the forced colours it was told to imitate.
 */
const SHEET = { width: 960, height: 1380 };

for (const theme of ['light', 'dark'] as const) {
  for (const [name, compact] of [['', false], ['compact-', true]] as const) {
    test(`all component states (${name}${theme})`, async ({ page }) => {
      await page.setViewportSize(SHEET);
      await mount(page, STATES, { compact, body: `data-theme="${theme}"` });
      await expect(page).toHaveScreenshot(`states-${name}${theme}.png`);
    });

    test(`an open dropdown (${name}${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 380, height: 640 });
      await mount(page, `<label class="rl-entry">${ICON}<span>Role</span><select><option>Designer</option><option>Developer</option>
        <optgroup label="Guests"><option>Reader</option><option disabled>Visitor</option></optgroup></select></label>`, { compact, body: `data-theme="${theme}"` });
      await page.locator('select').focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowDown');
      await expect(page).toHaveScreenshot(`dropdown-${name}${theme}.png`);
    });
  }

  test(`the theme rocker with little and much depth, in both sizes (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 660, height: 260 });
    const row = (depth: number) => ['', 'rl-compact'].map(size => `<div class="rimlit ${size}" style="--rl-depth: ${depth}; display: flex; gap: 20px; align-items: center">
      ${rocker('light')}${rocker(null)}${rocker('dark')}</div>`).join('');
    await mount(page, `<div style="display: grid; grid-template-columns: 330px auto; gap: 40px 20px">${[.35, 1, 1.45].map(row).join('')}</div>`, { body: `data-theme="${theme}"` });
    await expect(page).toHaveScreenshot(`theme-rocker-${theme}.png`);
  });

  for (const name of ['Primary', 'Neutral']) {
    test(`${name} button while pressed (${theme})`, async ({ page }) => {
      await mount(page, `<div style="padding: 16px" id="frame">
        <button class="rl-button rl-primary">Primary</button> <button class="rl-button">Neutral</button></div>`, { body: `data-theme="${theme}"` });
      await page.getByRole('button', { name }).hover();
      await page.mouse.down();
      await expect(page.locator('#frame')).toHaveScreenshot(`pressed-${name.toLowerCase()}-${theme}.png`);
    });
  }

  test(`the brand of the gallery while pressed (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 900 });
    await page.goto('/gallery/index.html');
    await page.evaluate(value => window.Rimlit.setTheme(document.body, value), theme);
    await page.locator('.mast .rl-brand').hover();
    await page.mouse.down();
    // The brand with room for the shadows of its badge.
    const { x, y, width, height } = (await page.locator('.mast .rl-brand').boundingBox())!;
    const clip = { x: Math.round(x) - 24, y: Math.round(y) - 24, width: Math.round(width) + 48, height: Math.round(height) + 48 };
    await expect(page).toHaveScreenshot(`brand-pressed-${theme}.png`, { clip });
    await page.mouse.up();
  });

  for (const width of [340, 1300]) {
    test(`gallery at ${width} px (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/gallery/index.html');
      await page.evaluate(value => window.Rimlit.setTheme(document.body, value), theme);
      for (const tab of ['library', 'theme', 'start']) {
        await page.click(`#tab-${tab}`);
        await page.mouse.move(0, 0);
        await expect(page).toHaveScreenshot(`gallery-${tab}-${width}-${theme}.png`, { fullPage: true });
      }
    });
  }
}

for (const [name, contextOptions] of [
  ['more-contrast-light', { contrast: 'more', colorScheme: 'light' }],
  ['more-contrast-dark', { contrast: 'more', colorScheme: 'dark' }],
  ['forced-colours', { forcedColors: 'active' }],
] as const) {
  test.describe(name, () => {
    test.use({ contextOptions: { reducedMotion: 'reduce', ...contextOptions } });

    test('all component states', async ({ page }) => {
      await page.setViewportSize(SHEET);
      await page.emulateMedia({ colorScheme: 'colorScheme' in contextOptions ? contextOptions.colorScheme : 'light' });
      await mount(page, STATES);
      await expect(page).toHaveScreenshot(`states-${name}.png`);
    });
  });
}

test('all component states, right to left', async ({ page }) => {
  await page.setViewportSize(SHEET);
  await mount(page, STATES, { body: 'dir="rtl" data-theme="light"' });
  await expect(page).toHaveScreenshot('states-rtl.png');
});
