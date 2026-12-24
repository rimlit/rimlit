import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { transform } from 'lightningcss';
import { mount } from '../fixtures/mount.js';
import { STATES } from '../fixtures/states.js';

/*
 * Vite and Next.js rewrite a stylesheet for older browsers. They replace light-dark(), for example.
 * Rimlit has to look the same afterwards, so these tests share their images with appearance.spec.ts.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' }, launchOptions: { args: ['--disable-gpu', '--force-color-profile=srgb'] } });

test.beforeEach(async ({ page }) => {
  const version = (major: number, minor = 0) => major << 16 | minor << 8;
  const { code } = transform({
    filename: 'rimlit.css',
    code: await readFile(new URL('../../dist/rimlit.css', import.meta.url)),
    minify: true,
    // The browsers that Vite 8 and Next.js 16 build for by default, taken together.
    targets: { chrome: version(111), edge: version(111), firefox: version(111), safari: version(16, 4), ios_saf: version(16, 4) },
  });
  await page.route('**/dist/rimlit.css', route => route.fulfill({ contentType: 'text/css', body: Buffer.from(code) }));
  await page.setViewportSize({ width: 960, height: 1380 });
});

for (const [name, body] of [
  ['light', 'data-theme="light"'],
  ['dark', 'data-theme="dark"'],
  ['rtl', 'dir="rtl" data-theme="light"'],
  ['compact-light', 'data-theme="light"'],
  ['compact-dark', 'data-theme="dark"'],
] as const) {
  test(`all component states look the same after bundling (${name})`, async ({ page }) => {
    await mount(page, STATES, { body, compact: name.startsWith('compact') });
    await expect(page).toHaveScreenshot(`states-${name}.png`);
  });
}
