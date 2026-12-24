import { expect, test, type Locator, type Page } from '@playwright/test';

/** Opens the example with entries that an earlier visit would have saved. */
async function open(page: Page, count: number): Promise<void> {
  await page.addInitScript(entries => localStorage.setItem('fieldbook.entries.v1', entries), JSON.stringify(
    Array.from({ length: count }, (_, index) => ({ species: `Species ${index + 1}`, day: '2026-10-03', habitat: 'Mixed forest', notes: '' }))));
  await page.goto('/examples/fieldbook/index.html');
}

/** Presses Tab until the element has the focus. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 20; presses++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate(element => element === document.activeElement)) return;
  }
  throw new Error(`Tab does not reach ${target}`);
}

test('Fieldbook shows 500 entries in the compact size', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, 500);
  await expect(page.locator('#count')).toHaveText('500');
  expect((await page.getByRole('button', { name: 'Save entry' }).boundingBox())!.height).toBeCloseTo(36, 0);
  const visible = await page.locator('.entry').evaluateAll(rows => rows.filter(row => row.getBoundingClientRect().bottom <= innerHeight).length);
  expect(visible).toBeGreaterThanOrEqual(10);
});

test('Fieldbook works with the keyboard alone', async ({ page }) => {
  await open(page, 500);
  await tabTo(page, page.getByLabel('Species'));
  await page.keyboard.type('Boletus edulis');
  await tabTo(page, page.getByLabel('Habitat'));
  await page.keyboard.type('Mea');
  await tabTo(page, page.getByLabel('Field notes'));
  await page.keyboard.type('Under a spruce');
  await tabTo(page, page.getByRole('button', { name: 'Save entry' }));
  await page.keyboard.press('Enter');

  await expect(page.locator('#count')).toHaveText('501');
  const first = page.locator('.entry').first();
  await expect(first).toContainText('Boletus edulis');
  await expect(first).toContainText('Meadow');

  await tabTo(page, first);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Boletus edulis' });
  await expect(dialog).toContainText('Under a spruce');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(first).toBeFocused();
});

test.describe('on a phone', () => {
  test.skip(({ browserName }) => browserName === 'firefox', 'Playwright cannot emulate a phone in Firefox.');
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('Fieldbook fits, and its controls have their normal size', async ({ page }) => {
    await open(page, 500);
    await expect(page.locator('#count')).toHaveText('500');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    expect((await page.getByRole('button', { name: 'Save entry' }).boundingBox())!.height).toBeCloseTo(46, 0);
  });
});
