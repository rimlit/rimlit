import { expect, test } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

const TOGGLE = '<button type="button" class="rl-button" data-rl-toggle>Like</button>';

test('a region added later works without calling init', async ({ page }) => {
  await mount(page, '<div id="app"></div>', { body: null });
  await page.evaluate(html => { document.querySelector('#app')!.innerHTML = html; }, `<main class="rimlit" data-theme="dark">
    ${TOGGLE}<button type="button" class="rl-theme" data-rl-theme aria-label="Dark mode"></button></main>`);
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
});

test('controls added to an existing region are set up', async ({ page }) => {
  await mount(page, '<div id="app"></div>');
  await page.evaluate(() => {
    document.querySelector('#app')!.innerHTML = `
      <div class="rl-tabs" role="tablist" aria-label="Account">
        <button type="button" role="tab" id="one" aria-controls="p1">One</button>
        <button type="button" role="tab" id="two" aria-controls="p2">Two</button>
      </div>
      <div role="tabpanel" id="p1" aria-labelledby="one">First</div>
      <div role="tabpanel" id="p2" aria-labelledby="two">Second</div>`;
  });
  await expect(page.getByRole('tab', { selected: true })).toHaveText('One');
  await expect(page.locator('#p2')).toBeHidden();
});

test('a tab added to an existing list joins it', async ({ page }) => {
  await mount(page, `<div class="rl-tabs" role="tablist" aria-label="Account"><button type="button" role="tab" aria-selected="true">One</button></div>`);
  await page.evaluate(() => document.querySelector('.rl-tabs')!.insertAdjacentHTML('beforeend', '<button type="button" role="tab">Two</button>'));
  await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '-1');
});

test('a panel added after its tabs is hidden unless its tab is selected', async ({ page }) => {
  await mount(page, `<div class="rl-tabs" role="tablist" aria-label="Account">
    <button type="button" role="tab" id="one" aria-controls="p1" aria-selected="true">One</button>
    <button type="button" role="tab" id="two" aria-controls="p2" aria-selected="false">Two</button></div>`);
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
    '<div><div role="tabpanel" id="p1" aria-labelledby="one">First</div><div role="tabpanel" id="p2" aria-labelledby="two">Second</div></div>'));
  await expect(page.locator('#p2')).toBeHidden();
  await expect(page.locator('#p1')).toBeVisible();
});

test('a region that is removed and added again still acts once per click', async ({ page }) => {
  await mount(page, `<main class="rimlit">${TOGGLE}</main>`, { body: null });
  await page.evaluate(async () => {
    const region = document.querySelector('main')!;
    region.remove();
    await new Promise(requestAnimationFrame);
    document.body.append(region);
    await new Promise(requestAnimationFrame);
  });
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
});

test('controls work when the application stops clicks outside the region', async ({ page }) => {
  await mount(page, `<div id="app"><main class="rimlit">${TOGGLE}</main></div>`, { body: null });
  await page.evaluate(() => document.querySelector('#app')!.addEventListener('click', event => event.stopPropagation()));
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
});

for (const load of ['global twice', 'global and module'] as const) {
  test(`loading Rimlit more than once acts once (${load})`, async ({ page }) => {
    await mount(page, `${TOGGLE}<button type="button" class="rl-theme" data-rl-theme aria-label="Dark mode"></button>`, { load, body: 'data-theme="light"' });
    await page.waitForLoadState();
    await page.getByRole('button', { name: 'Like' }).click();
    await expect(page.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('switch').click();
    await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
    await page.evaluate(() => window.Rimlit.notify(document.body, 'Saved'));
    await expect(page.getByRole('status')).toHaveText(['Saved']);
  });
}

test('toasts from the script tag and the module share one status element', async ({ page }) => {
  await mount(page, '', { load: 'global and module' });
  await page.evaluate(async () => {
    const module = await import('/dist/rimlit.js' as string) as typeof window.Rimlit;
    window.Rimlit.notify(document.body, 'From the script tag');
    module.notify(document.body, 'From the module');
  });
  await expect(page.getByRole('status')).toHaveText(['From the module']);
});

test('controls outside a region are left alone until they belong to one', async ({ page }) => {
  await mount(page, `<main><div class="rl-tabs" role="tablist" aria-label="Host"><button role="tab">One</button><button role="tab">Two</button></div>
    <nav class="rl-nav"><button data-rl-burger>Menu</button></nav></main>`, { body: null });
  const touched = page.locator('[aria-selected], [tabindex], [aria-expanded]');
  await expect(touched).toHaveCount(0);
  await page.evaluate(async () => {
    window.Rimlit.init();
    document.querySelector('.rl-tabs')!.insertAdjacentHTML('beforeend', '<button role="tab">Three</button>');
    await new Promise(requestAnimationFrame);
  });
  await expect(touched).toHaveCount(0);

  await page.evaluate(() => document.querySelector('main')!.classList.add('rimlit'));
  await expect(page.getByRole('tab', { selected: true })).toHaveText(['One']);
  await expect(page.locator('[data-rl-burger]')).toHaveAttribute('aria-expanded', 'false');
});
