import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';
import { boxOf, isOrange, ORANGE, pixels } from '../fixtures/pixels.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

const LINK = '<a class="rl-link" href="#terms">terms of use</a>';

for (const theme of ['light', 'dark'] as const) {
  test(`a link has the colour of the text around it (${theme})`, async ({ page }) => {
    await mount(page, `<p id="plain">Read the ${LINK}.</p><p class="rl-muted">Read the ${LINK}.</p>
      <div class="rl-alert"><span>Read the ${LINK}.</span></div><p class="rl-error">Read the ${LINK}.</p>`, { body: `data-theme="${theme}"` });
    const links = page.locator('.rl-link');
    await expect(links).toHaveCount(4);
    for (const link of await links.all()) {
      const [own, around] = await link.evaluate(element => [element, element.parentElement!].map(part => getComputedStyle(part).color));
      expect(own).toBe(around);
    }
  });
}

test('a link is underlined in the accent colour', async ({ page }) => {
  await mount(page, `<p>Read the ${LINK}.</p>`, { head: ORANGE });
  const box = await boxOf(page.locator('.rl-link'));
  const line = (await pixels(page, { ...box, height: box.height + 4 })).filter(isOrange);
  // Descenders interrupt the line, but it runs along most of the text.
  expect(new Set(line.map(({ x }) => x)).size).toBeGreaterThan(box.width * .7);
});

test('the line of a link grows under the pointer', async ({ page }) => {
  await mount(page, `<p>Read the ${LINK}.</p>`, { head: ORANGE });
  const box = await boxOf(page.locator('.rl-link'));
  const marked = async () => (await pixels(page, { ...box, height: box.height + 4 })).filter(isOrange).length;
  const before = await marked();
  await page.locator('.rl-link').hover();
  expect(await marked()).toBeGreaterThan(before * 1.4);
});

test('a link without a destination looks switched off', async ({ page }) => {
  await mount(page, '<p>Read the <a class="rl-link" role="link" aria-disabled="true">terms of use</a>.</p>');
  await expect(page.locator('.rl-link')).toHaveCSS('cursor', 'not-allowed');
  expect(Number(await page.locator('.rl-link').evaluate(element => getComputedStyle(element).opacity))).toBeLessThan(.7);
});
