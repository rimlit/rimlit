import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from '../fixtures/react-app.js';

test.use({ colorScheme: 'dark' });

test('server-rendered React markup hydrates without warnings and works', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', message => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()); });
  page.on('pageerror', error => problems.push(error.message));

  const { outputFiles } = await build({
    stdin: {
      contents: `
        import '../../dist/rimlit.js';
        import { createElement } from 'react';
        import { hydrateRoot } from 'react-dom/client';
        import { App } from './react-app.ts';
        // Hydrate late, so that Rimlit has certainly run before React compares the markup.
        setTimeout(() => {
          hydrateRoot(document.getElementById('app'), createElement(App));
          setTimeout(() => document.body.setAttribute('data-hydrated', ''), 100);
        }, 100);`,
      resolveDir: 'tests/fixtures',
    },
    bundle: true, write: false, format: 'iife', define: { 'process.env.NODE_ENV': '"development"' },
  });
  await page.route('**/react.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en"><head><title>React</title><link rel="stylesheet" href="/dist/rimlit.css"><link rel="icon" href="data:,"></head>
      <body><div id="app">${renderToString(createElement(App))}</div><script>document.querySelector('main').dataset.theme = 'dark';</script><script src="/react.js"></script></body></html>`,
  }));
  await page.route('**/react.js', route => route.fulfill({ contentType: 'text/javascript', body: outputFiles[0]!.text }));
  await page.goto('/react.html');
  await page.locator('body[data-hydrated]').waitFor();

  expect(problems).toEqual([]);
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  const dark = page.getByRole('button', { name: 'Dark', exact: true });
  await expect(dark, 'a remembered theme').toHaveAttribute('aria-pressed', 'true');
  await dark.click();
  await expect(dark).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('main')).toHaveAttribute('data-theme', 'system');
  await page.getByRole('tab', { name: 'Two' }).click();
  await expect(page.locator('#p2')).toBeVisible();
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Added' }).click();
  await expect(page.getByRole('button', { name: 'Added' })).toHaveAttribute('aria-pressed', 'true');
});
