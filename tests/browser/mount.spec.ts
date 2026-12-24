import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

test('a test page without the styles or the script of the library is an error', async ({ page }) => {
  for (const file of ['rimlit.css', 'rimlit.global.js']) {
    await page.route(`**/dist/${file}`, route => route.fulfill({ status: 404 }));
    await expect(mount(page, ''), file).rejects.toThrow(`/dist/${file}`);
    await page.unroute(`**/dist/${file}`);
  }
  await mount(page, '');
});
