import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';

const ROCKER = `<div class="rl-theme-rocker" role="group" aria-label="Theme">
  <button type="button" data-rl-theme="light" aria-pressed="false" aria-label="Light">${ICON}</button>
  <button type="button" data-rl-theme="dark" aria-pressed="false" aria-label="Dark">${ICON}</button></div>`;
const SWITCH = '<button type="button" class="rl-theme" data-rl-theme aria-label="Dark mode"></button>';

const sun = (page: Page) => page.getByRole('button', { name: 'Light', exact: true });
const moon = (page: Page) => page.getByRole('button', { name: 'Dark', exact: true });
const themeOf = (page: Page) => page.locator('body').getAttribute('data-theme');

/** Which half is pressed. `level` means that the device decides. */
async function position(page: Page) {
  const pressed = [await sun(page).getAttribute('aria-pressed'), await moon(page).getAttribute('aria-pressed')].join();
  return { 'true,false': 'sun', 'false,true': 'moon', 'false,false': 'level' }[pressed] ?? pressed;
}

test.describe('the theme rocker', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const device of ['light', 'dark'] as const) {
    test.describe(`on a device set to ${device}`, () => {
      test.use({ colorScheme: device });

      for (const [before, half, theme, after] of [
        [null, 'sun', 'light', 'sun'], [null, 'moon', 'dark', 'moon'],
        ['light', 'sun', 'system', 'level'], ['light', 'moon', 'dark', 'moon'],
        ['dark', 'sun', 'light', 'sun'], ['dark', 'moon', 'system', 'level'],
      ] as const) {
        test(`pressing the ${half} with the theme ${before ?? 'not set'} gives ${theme}`, async ({ page }) => {
          for (const press of ['mouse', 'keyboard']) {
            await mount(page, ROCKER, { body: before ? `data-theme="${before}"` : '' });
            expect(await position(page), 'before').toBe({ light: 'sun', dark: 'moon' }[before!] ?? 'level');
            const button = half === 'sun' ? sun(page) : moon(page);
            if (press === 'mouse') await button.click();
            else await button.press('Space');
            expect(await themeOf(page), press).toBe(theme);
            expect(await position(page), press).toBe(after);
          }
        });
      }

      test('stays level when the device changes its theme', async ({ page }) => {
        await mount(page, ROCKER);
        await page.emulateMedia({ colorScheme: device === 'light' ? 'dark' : 'light' });
        expect(await position(page)).toBe('level');
        expect(await themeOf(page)).toBeNull();
      });
    });
  }

  test('rl-themechange reports the way back to the device setting', async ({ page }) => {
    await mount(page, ROCKER);
    await page.evaluate(() => {
      const seen: string[] = [];
      document.addEventListener('rl-themechange', event => seen.push(event.detail.theme));
      Object.assign(window, { seen });
    });
    for (const half of [sun, sun, moon, sun]) await half(page).click();
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['light', 'system', 'dark', 'light']);
  });

  test('is level in a region that only takes the theme around it', async ({ page }) => {
    await mount(page, `<section class="rimlit">${ROCKER}</section>`, { body: 'data-theme="dark"' });
    expect(await position(page)).toBe('level');
  });

  test('follows when the application changes the theme', async ({ page }) => {
    await mount(page, ROCKER);
    await page.evaluate(() => window.Rimlit.setTheme(document.body, 'dark'));
    expect(await position(page)).toBe('moon');
    await page.evaluate(() => { document.body.dataset.theme = 'light'; });
    await expect.poll(() => position(page)).toBe('sun');
    await page.evaluate(() => { delete document.body.dataset.theme; });
    await expect.poll(() => position(page)).toBe('level');
  });

  test('agrees with a theme switch in the same region', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await mount(page, SWITCH + ROCKER);
    const both = async () => `${await page.getByRole('switch').getAttribute('aria-checked')} ${await position(page)}`;
    expect(await both()).toBe('false level');
    await moon(page).click();
    expect(await both()).toBe('true moon');
    await page.getByRole('switch').click();
    expect(await both()).toBe('false sun');
    await sun(page).click();
    expect(await both()).toBe('false level');
    // Its halves are buttons with two states, not switches.
    await expect(page.locator('.rl-theme-rocker :is([role], [aria-checked])')).toHaveCount(0);
  });

  test('a half that is disabled does nothing', async ({ page }) => {
    await mount(page, ROCKER.replace('data-rl-theme="light"', '$& disabled').replace('data-rl-theme="dark"', '$& aria-disabled="true"'));
    for (const half of [sun, moon]) await half(page).click({ force: true });
    expect(await themeOf(page)).toBeNull();
  });
});

/* React writes `true` for an attribute without a value. */
test('a theme switch with another value still changes between light and dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mount(page, SWITCH.replace('data-rl-theme', 'data-rl-theme="true"'));
  for (const theme of ['dark', 'light', 'dark']) {
    await page.getByRole('switch').click();
    expect(await themeOf(page)).toBe(theme);
  }
});
