import { expect, test, type Page } from '@playwright/test';
import { mount } from '../fixtures/mount.js';
import { painted } from '../fixtures/pixels.js';

const LIGHT = 'rgb(231, 229, 225)';
const DARK = 'rgb(27, 28, 33)';
const SWITCH = '<button type="button" class="rl-theme" data-rl-theme aria-label="Dark mode"></button>';

/** Compares the colour and not how the browser writes it. */
const expectSurface = (page: Page, selector: string, colour: string) =>
  expect.poll(async () => `rgb(${Object.values(await painted(page, selector, 'background-color')).join(', ')})`).toBe(colour);

/** Records every theme event that reaches the document. */
const recordEvents = (page: Page) => page.evaluate(() => {
  const seen: string[] = [];
  document.addEventListener('rl-themechange', event => seen.push(event.detail.theme));
  Object.assign(window, { seen });
});
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen);

for (const [device, colour, other, otherColour] of [['light', LIGHT, 'dark', DARK], ['dark', DARK, 'light', LIGHT]] as const) {
  test.describe(`on a device set to ${device}`, () => {
    test.use({ colorScheme: device });

    test('a region without data-theme follows the device, with styles alone', async ({ page }) => {
      await mount(page, '', { load: 'none' });
      await expectSurface(page, 'body', colour);
      await page.emulateMedia({ colorScheme: other });
      await expectSurface(page, 'body', otherColour);
    });

    test('data-theme wins over the device', async ({ page }) => {
      await mount(page, '', { body: `data-theme="${other}"`, load: 'none' });
      await expectSurface(page, 'body', otherColour);
    });

    test('data-theme="system" follows the device inside a region with a fixed theme', async ({ page }) => {
      await mount(page, '<section class="rimlit" data-theme="system">Inner</section>', { body: `data-theme="${other}"` });
      await expectSurface(page, 'section', colour);
    });

    test('a nested region without data-theme takes the theme around it', async ({ page }) => {
      await mount(page, `<section class="rimlit">${SWITCH}</section>`, { body: `data-theme="${other}"` });
      await expectSurface(page, 'section', otherColour);
      await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', String(other === 'dark'));
    });

    test('loading Rimlit does not write data-theme', async ({ page }) => {
      await mount(page, SWITCH);
      await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', String(device === 'dark'));
      expect(await page.locator('body').getAttribute('data-theme')).toBeNull();
    });

    test('the switch shows a change of the device setting', async ({ page }) => {
      await mount(page, SWITCH);
      await page.emulateMedia({ colorScheme: other });
      await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', String(other === 'dark'));
    });

    test('the switch changes to the opposite of what is visible', async ({ page }) => {
      await mount(page, SWITCH);
      await page.getByRole('switch').click();
      await expect(page.locator('body')).toHaveAttribute('data-theme', other);
      await expectSurface(page, 'body', otherColour);
      await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', String(other === 'dark'));
    });

    test('setTheme can return to the device setting', async ({ page }) => {
      await mount(page, SWITCH, { body: `data-theme="${other}"` });
      await page.evaluate(() => window.Rimlit.setTheme(document.body, 'system'));
      await expectSurface(page, 'body', colour);
      await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', String(device === 'dark'));
    });

    test('one light-dark() rule customises both themes', async ({ page }) => {
      await mount(page, '', { head: '<style>.rimlit { --rl-surface: light-dark(rgb(250, 250, 250), rgb(10, 10, 10)); }</style>' });
      await expectSurface(page, 'body', device === 'light' ? 'rgb(250, 250, 250)' : 'rgb(10, 10, 10)');
    });
  });
}

test('the switch is in its place at once when a dark page loads, and only slides when it is used', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await mount(page, SWITCH, { load: 'none' });
  const travelled = () => page.locator('.rl-theme').evaluate(button => new DOMMatrix(getComputedStyle(button, '::before').transform).e);
  expect(await travelled(), 'the page is already visible, but the script has not started').toBe(0);
  const start = await page.evaluate(() => new Promise<number>(resolve => {
    const script = document.createElement('script');
    script.src = '/dist/rimlit.global.js';
    script.onload = () => resolve(new DOMMatrix(getComputedStyle(document.querySelector('.rl-theme')!, '::before').transform).e);
    document.body.append(script);
  }));
  expect(start).toBe(36);

  await page.getByRole('switch').click();
  expect(await travelled(), 'on its way').toBeGreaterThan(0);
  await expect.poll(travelled).toBe(0);
});

test('changing the outer theme updates switches in nested regions that follow it', async ({ page }) => {
  await mount(page, `<section class="rimlit">${SWITCH}</section>`, { body: 'data-theme="light"' });
  await page.evaluate(() => window.Rimlit.setTheme(document.body, 'dark'));
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
});

test('the switch follows when the application changes data-theme itself', async ({ page }) => {
  await mount(page, SWITCH, { body: 'data-theme="light"' });
  await page.evaluate(() => { document.body.dataset.theme = 'dark'; });
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
});

test('an unknown theme is ignored', async ({ page }) => {
  await mount(page, '', { body: 'data-theme="dark"' });
  await page.evaluate(() => window.Rimlit.setTheme(document.body, 'blue' as 'dark'));
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
});

test('rl-themechange reports each change once, and only changes', async ({ page }) => {
  await mount(page, SWITCH, { body: 'data-theme="light"' });
  await recordEvents(page);
  await page.getByRole('switch').click();
  await page.evaluate(() => {
    window.Rimlit.setTheme(document.body, 'dark');
    window.Rimlit.setTheme(document.body, 'system');
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  expect(await recorded(page)).toEqual(['dark', 'system']);
});
