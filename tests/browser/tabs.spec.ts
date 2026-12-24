import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

const TABS = `
  <div class="rl-tabs" role="tablist" aria-label="Account">
    <button type="button" role="tab" id="one" aria-controls="p1" aria-selected="true">One</button>
    <button type="button" role="tab" id="two" aria-controls="p2" aria-selected="false" disabled>Two</button>
    <button type="button" role="tab" id="three" aria-controls="p3" aria-selected="false">Three</button>
  </div>
  <div class="rl-panel" role="tabpanel" id="p1" aria-labelledby="one">First</div>
  <div class="rl-panel" role="tabpanel" id="p2" aria-labelledby="two">Second</div>
  <div class="rl-panel" role="tabpanel" id="p3" aria-labelledby="three">Third</div>`;

test('only the panel of the selected tab is visible', async ({ page }) => {
  await mount(page, TABS);
  await expect(page.locator('.rl-panel:visible')).toHaveText(['First']);
  await page.getByRole('tab', { name: 'Three' }).click();
  await expect(page.locator('.rl-panel:visible')).toHaveText(['Third']);
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Three');
});

test('only the selected tab is in the tab order', async ({ page }) => {
  await mount(page, TABS);
  expect(await page.getByRole('tab').evaluateAll(tabs => tabs.map(tab => (tab as HTMLElement).tabIndex))).toEqual([0, -1, -1]);
});

test('the first enabled tab is selected when none is', async ({ page }) => {
  await mount(page, TABS.replace('aria-selected="true"', 'aria-selected="false" disabled'));
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Three');
});

for (const [direction, forward, back] of [['ltr', 'ArrowRight', 'ArrowLeft'], ['rtl', 'ArrowLeft', 'ArrowRight']] as const) {
  test(`arrow keys skip disabled tabs and wrap around (${direction})`, async ({ page }) => {
    await mount(page, TABS, { body: `dir="${direction}"` });
    await page.locator('#one').focus();
    await page.keyboard.press(forward);
    await expect(page.locator('#three')).toBeFocused();
    await expect(page.locator('#three')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press(forward);
    await expect(page.locator('#one')).toBeFocused();
    await page.keyboard.press(back);
    await expect(page.locator('#three')).toBeFocused();
  });
}

test('Home and End go to the first and last tab', async ({ page }) => {
  await mount(page, TABS);
  await page.locator('#one').focus();
  await page.keyboard.press('End');
  await expect(page.locator('#three')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator('#one')).toBeFocused();
});

for (const attribute of ['disabled', 'hidden', 'aria-disabled']) {
  test(`the next tab takes over when the selected one gets ${attribute}`, async ({ page }) => {
    await mount(page, `<button id="before">Before</button>${TABS}`);
    await page.locator('#before').focus();
    await page.locator('#one').evaluate((tab, name) => tab.setAttribute(name, 'true'), attribute);
    await expect(page.getByRole('tab', { selected: true, includeHidden: true })).toHaveText(['Three']);
    await expect(page.locator('.rl-panel:visible')).toHaveText(['Third']);
    await expect(page.locator('#before'), 'focus stays where it is').toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#three')).toBeFocused();
  });
}

test('the next tab takes over when the selected one is removed', async ({ page }) => {
  await mount(page, TABS);
  await page.locator('#one').evaluate(tab => tab.remove());
  await expect(page.getByRole('tab', { selected: true })).toHaveText(['Three']);
});

test('the selection stays when another tab gets disabled', async ({ page }) => {
  await mount(page, TABS);
  await page.locator('#three').evaluate((tab: HTMLButtonElement) => { tab.disabled = true; });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await expect(page.getByRole('tab', { selected: true })).toHaveText(['One']);
});

test('a list whose tabs were all disabled can be reached again when one returns', async ({ page }) => {
  await mount(page, TABS);
  await page.getByRole('tab').evaluateAll(tabs => tabs.forEach(tab => { (tab as HTMLButtonElement).disabled = true; }));
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.locator('#two').evaluate((tab: HTMLButtonElement) => { tab.disabled = false; });
  await expect(page.getByRole('tab', { selected: true })).toHaveText(['Two']);
  await page.keyboard.press('Tab');
  await expect(page.locator('#two')).toBeFocused();
});
