import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  ['gallery components', '/gallery/index.html', '#tab-library'],
  ['gallery theme', '/gallery/index.html', '#tab-theme'],
  ['gallery start', '/gallery/index.html', '#tab-start'],
  ['fieldbook', '/examples/fieldbook/index.html', null],
  ['plain html', '/examples/plain-html/index.html', null],
] as const;

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark'] as const) {
  for (const [name, url, tab] of PAGES) {
    test(`${name} has no accessibility violations (${theme})`, async ({ page }) => {
      await page.goto(url);
      await page.evaluate(value => window.Rimlit.setTheme(document.body, value), theme);
      if (tab) await page.click(tab);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(', ')}`)).toEqual([]);
    });
  }
}
