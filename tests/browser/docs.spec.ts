import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mount } from '../fixtures/mount.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

function examples(path: string, language: string): string[] {
  return [...readFileSync(path, 'utf8').matchAll(new RegExp(`\`\`\`${language}\\r?\\n([\\s\\S]*?)\`\`\``, 'g'))].map(([, code]) => code!);
}

test('the examples in components.md work together and are accessible', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  const html = examples('docs/components.md', 'html');
  expect(html.length).toBeGreaterThan(12);
  await mount(page, `<main><h1>Examples</h1>${html.join('\n')}</main>`);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html: node }) => node).join(' ')}`)).toEqual([]);
  const ids = await page.locator('[id]').evaluateAll(elements => elements.map(({ id }) => id));
  expect(ids).toEqual([...new Set(ids)]);

  for (const opener of await page.locator('[data-rl-open]').all()) {
    await opener.click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await dialog.locator('[data-rl-close]').first().click();
    await expect(dialog).toHaveCount(0);
  }
  for (const tab of await page.getByRole('tab').all()) {
    await tab.click();
    await expect(page.locator(`#${await tab.getAttribute('aria-controls')}`)).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test('the documented script remembers the theme', async ({ page }) => {
  const [snippet] = examples('docs/theming.md', 'html').filter(code => code.includes('localStorage'));
  await page.route('**/remember.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en"><head><title>Theme</title><link rel="stylesheet" href="/dist/rimlit.css">
      <script src="/dist/rimlit.global.js" defer></script></head>${snippet}</html>`,
  }));
  await page.goto('/remember.html');
  const themeSwitch = page.getByRole('switch');
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'false');
  await themeSwitch.click();
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
});

test('the documented script also remembers the way back to the device setting', async ({ page }) => {
  const [snippet] = examples('docs/theming.md', 'html').filter(code => code.includes('localStorage'));
  const [rocker] = examples('docs/components.md', 'html').filter(code => code.includes('class="rl-theme-rocker"'));
  await page.route('**/remember.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en"><head><title>Theme</title><link rel="stylesheet" href="/dist/rimlit.css">
      <script src="/dist/rimlit.global.js" defer></script></head>${snippet!.replace('</body>', `${rocker}</body>`)}</html>`,
  }));
  await page.goto('/remember.html');
  const dark = page.getByRole('button', { name: 'Dark', exact: true });
  for (const [pressed, theme] of [['true', 'dark'], ['false', 'system']] as const) {
    await dark.click();
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-theme', theme);
    await expect(dark).toHaveAttribute('aria-pressed', pressed);
  }
});
