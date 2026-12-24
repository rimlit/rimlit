import { expect, test, type Page } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

const styleOf = (page: Page, selector: string, property: string) =>
  page.locator(selector).evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

/** The shadow, with lengths rounded: .5 × .7 is not exactly .35 for a computer. */
const shadowOf = async (page: Page, selector: string) =>
  (await styleOf(page, selector, 'box-shadow')).replace(/-?[\d.]+px/g, length => `${Number.parseFloat(length).toFixed(2)}px`);

test.describe('the compact size', () => {
  test('a compact card in a normal page gets weaker shadows', async ({ page }) => {
    await mount(page, `<button class="rl-button" id="normal">A</button>
      <section class="rl-card rl-compact" id="card"><button class="rl-button" id="compact">B</button></section>
      <div class="rimlit" style="--rl-depth: .7"><section class="rl-card" id="card-70"></section><button class="rl-button" id="button-70">C</button></div>`);
    expect(await shadowOf(page, '#compact')).toBe(await shadowOf(page, '#button-70'));
    expect(await shadowOf(page, '#card')).toBe(await shadowOf(page, '#card-70'));
    expect(await shadowOf(page, '#compact')).not.toBe(await shadowOf(page, '#normal'));
  });

  test('the settings of a project still count', async ({ page }) => {
    await mount(page, `<section class="rl-card rl-stack rl-compact" id="card">Text</section>
      <section class="rl-card rl-compact" id="padded" style="--rl-padding: 3rem">Text</section>
      <div class="rimlit" style="--rl-depth: .35"><section class="rl-card" id="card-35"></section></div>`,
    { body: 'style="--rl-depth: .5; --rl-gap: 3rem; --rl-radius: 1rem"' });
    expect(await shadowOf(page, '#card')).toBe(await shadowOf(page, '#card-35'));
    await expect(page.locator('#card')).toHaveCSS('row-gap', '32px');
    await expect(page.locator('#card')).toHaveCSS('border-top-left-radius', '11px');
    await expect(page.locator('#padded')).toHaveCSS('padding-top', '48px');
  });

  test('a compact part or a region inside a compact page is as compact as the page', async ({ page }) => {
    const card = (id: string) => `<section class="rl-card rl-stack" id="${id}">Text</section>`;
    await mount(page, `${card('page')}<div class="rl-compact">${card('part')}</div><div class="rimlit">${card('region')}</div>`, { compact: true });
    for (const id of ['part', 'region']) {
      expect(await shadowOf(page, `#${id}`), id).toBe(await shadowOf(page, '#page'));
      for (const property of ['font-size', 'row-gap', 'padding-top', 'border-top-left-radius']) {
        expect(await styleOf(page, `#${id}`, property), `${id} ${property}`).toBe(await styleOf(page, '#page', property));
      }
    }
    await expect(page.locator('#region')).toHaveCSS('font-size', '14px');
  });

  test('text, headings and surfaces get smaller', async ({ page }) => {
    await mount(page, `<h1 class="rl-title">Title</h1><h2 class="rl-heading">Heading</h2><p id="text">Text</p><p class="rl-muted">Muted</p>
      <span class="rl-badge">Badge</span><section class="rl-card rl-stack">Card</section>`, { compact: true });
    await expect(page.locator('#text')).toHaveCSS('font-size', '14px');
    await expect(page.locator('.rl-title')).toHaveCSS('font-size', '26px');
    await expect(page.locator('.rl-heading')).toHaveCSS('font-size', '17.6px');
    await expect(page.locator('.rl-muted')).toHaveCSS('font-size', '13px');
    await expect(page.locator('.rl-badge')).toHaveCSS('font-size', '12px');
    await expect(page.locator('.rl-card')).toHaveCSS('padding-top', '18px');
    await expect(page.locator('.rl-card')).toHaveCSS('row-gap', '12px');
    await expect(page.locator('.rl-card')).toHaveCSS('border-top-left-radius', '22px');
  });

  test('a dialog is as compact as the part it is written in', async ({ page }) => {
    await mount(page, `<div class="rl-compact"><dialog class="rl-dialog" id="inside" aria-label="Inside">A</dialog></div>
      <dialog class="rl-dialog" id="outside" aria-label="Outside">B</dialog>`);
    await page.locator('dialog').evaluateAll((dialogs: HTMLDialogElement[]) => dialogs.forEach(dialog => dialog.showModal()));
    await expect(page.locator('#inside')).toHaveCSS('padding-top', '18px');
    await expect(page.locator('#outside')).toHaveCSS('padding-top', '32px');
  });

  test('an application can switch it on and off', async ({ page }) => {
    await mount(page, '<section class="rl-card">Text</section>');
    const toggle = () => page.evaluate(() => document.body.classList.toggle('rl-compact'));
    await expect(page.locator('.rl-card')).toHaveCSS('padding-top', '32px');
    await toggle();
    await expect(page.locator('.rl-card')).toHaveCSS('padding-top', '18px');
    await toggle();
    await expect(page.locator('.rl-card')).toHaveCSS('padding-top', '32px');
  });
});
