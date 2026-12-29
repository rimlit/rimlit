import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf } from '../fixtures/pixels.js';

/** Ordinary markup and ordinary projects: things that people do without reading a guide first. */
test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

test('hidden hides every component', async ({ page }) => {
  const classes = ['stack', 'row', 'grid', 'card', 'well', 'title', 'badge', 'avatar', 'button', 'theme', 'theme-rocker', 'nav', 'brand', 'links', 'tabs', 'segments', 'panel',
    'details', 'field', 'choice', 'check', 'radio', 'switch', 'range', 'progress', 'disc', 'alert', 'entry', 'control'];
  await mount(page, `${classes.map(name => `<div class="rl-${name}" hidden>${name}</div>`).join('')}
    <div class="rl-tabs" role="tablist" aria-label="Tabs"><button role="tab">One</button><button role="tab" id="tab" hidden>Two</button></div>
    <div class="rl-segments"><label>One</label><label id="segment" hidden>Two</label></div>`);
  const visible = await page.locator('[hidden]').evaluateAll(elements => elements.filter(element => getComputedStyle(element).display !== 'none').map(({ className, id }) => className || id));
  expect(visible).toEqual([]);
});

test('disabled controls look disabled', async ({ page }) => {
  await mount(page, `<div class="rl-stack">
    <input type="range" class="rl-range" aria-label="Range" disabled>
    <input type="checkbox" class="rl-check" aria-label="Check" disabled>
    <input type="radio" class="rl-radio" aria-label="Radio" disabled>
    <input type="checkbox" class="rl-switch" role="switch" aria-label="Switch" disabled>
    <button class="rl-disc" aria-label="Disc" disabled>${ICON}</button>
    <button class="rl-button" aria-disabled="true">Button</button>
    <a class="rl-button" role="link" aria-disabled="true">Link</a></div>`);
  for (const control of await page.locator('.rl-stack > *').all()) {
    const { opacity, cursor } = await control.evaluate(element => { const { opacity, cursor } = getComputedStyle(element); return { opacity: Number(opacity), cursor }; });
    expect(opacity, await control.innerText()).toBeLessThan(.7);
    expect(cursor).toBe('not-allowed');
  }
  await page.getByRole('button', { name: 'Button' }).hover({ force: true });
  await expect(page.getByRole('button', { name: 'Button' })).toHaveCSS('transform', 'none');
});

test('a disabled choice is not faded twice', async ({ page }) => {
  await mount(page, '<label class="rl-choice"><input type="checkbox" class="rl-check" disabled> Off</label>');
  await expect(page.locator('.rl-choice')).toHaveCSS('opacity', '0.55');
  await expect(page.locator('.rl-check')).toHaveCSS('opacity', '1');
});

test('a dropdown with a disabled placeholder stays enabled', async ({ page }) => {
  await mount(page, `<label class="rl-entry">${ICON}<span>Role</span><select><option value="" disabled selected>Choose…</option><option>Editor</option></select></label>`);
  await expect(page.locator('.rl-entry')).toHaveCSS('opacity', '1');
});

test('a text area and an entry without an icon fit into the surface', async ({ page }) => {
  await mount(page, `<label class="rl-entry" id="area">${ICON}<span>Notes</span><textarea>Text</textarea></label>
    <label class="rl-entry" id="plain"><span>Name</span><input value="Alex"></label>`);
  await expect(page.locator('textarea')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('textarea')).toHaveCSS('border-top-width', '0px');
  const [entry, input] = [await boxOf(page.locator('#plain')), await boxOf(page.locator('#plain input'))];
  expect(input.x - entry.x).toBeLessThan(26);
});

test('space and corners take several values, as gap and border-radius do', async ({ page }) => {
  await mount(page, '<section class="rl-card rl-stack">A</section><div class="rl-row">B</div><div class="rl-grid">C</div>',
    { body: 'style="--rl-gap: 8px 16px; --rl-radius: 32px 32px 0 0"' });
  for (const name of ['.rl-stack', '.rl-row', '.rl-grid']) {
    await expect(page.locator(name)).toHaveCSS('row-gap', '8px');
    await expect(page.locator(name)).toHaveCSS('column-gap', '16px');
  }
  await expect(page.locator('.rl-card')).toHaveCSS('border-top-left-radius', '32px');
  await expect(page.locator('.rl-card')).toHaveCSS('border-bottom-left-radius', '0px');
});

test('a dialog stays centred after a common CSS reset', async ({ page }) => {
  await mount(page, '<dialog class="rl-dialog" id="dialog" aria-label="Dialog">Text</dialog>', { head: '<style>* { margin: 0; padding: 0; }</style>' });
  await page.evaluate(() => (document.querySelector('#dialog') as HTMLDialogElement).showModal());
  const { x, y, width, height } = await boxOf(page.locator('#dialog'));
  const viewport = page.viewportSize()!;
  expect(Math.abs(x + width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(Math.abs(y + height / 2 - viewport.height / 2)).toBeLessThan(2);
});

const NAV = `<nav class="rl-nav" aria-label="Main"><a class="rl-brand" href="#top">Fieldbook</a>
  <button type="button" class="rl-burger" data-rl-burger aria-label="Menu" aria-expanded="false">=</button>
  <div class="rl-links"><a href="#work">Work</a><a class="rl-button rl-primary" href="#join">Join</a></div></nav>`;

for (const [name, open] of [
  ['a row', '<header class="rl-row rl-between">'], ['a flex container', '<header style="display: flex; align-items: center; gap: 1rem">'],
] as const) {
  test(`a navbar in ${name} takes the free space`, async ({ page }) => {
    await mount(page, `${open}${NAV}<button class="rl-button">Sign in</button></header>`);
    await expect(page.locator('.rl-burger')).toBeHidden();
    const [nav, button] = [await boxOf(page.locator('nav')), await boxOf(page.getByRole('button', { name: 'Sign in' }))];
    expect(nav.width).toBeGreaterThan(700);
    expect(button.x).toBeGreaterThan(nav.x + nav.width);
    expect(button.height).toBeLessThan(50);
  });
}

test('a navbar in a tall column keeps its height', async ({ page }) => {
  await mount(page, `<div class="rl-stack" style="height: 600px">${NAV}<p>Page</p></div>`);
  expect((await boxOf(page.locator('nav'))).height).toBeLessThan(60);
});

test('a navbar with a margin stays inside the page', async ({ page }) => {
  await mount(page, `<div style="width: 500px">${NAV.replace('class="rl-nav"', 'class="rl-nav" style="margin: 0 20px"')}</div>`);
  expect((await boxOf(page.locator('nav'))).width).toBe(460);
});

test('a button among the navbar links looks like a button', async ({ page }) => {
  await mount(page, `${NAV}<a class="rl-button rl-primary" id="reference" href="#join">Join</a>`);
  const look = (selector: string) => page.locator(selector).evaluate(element => {
    const { color, paddingLeft, borderRadius, fontSize } = getComputedStyle(element);
    return { color, paddingLeft, borderRadius, fontSize };
  });
  expect(await look('nav .rl-primary')).toEqual(await look('#reference'));
  await page.locator('nav .rl-primary').hover();
  await expect(page.locator('nav .rl-primary')).toHaveCSS('text-decoration-line', 'none');
});

test('tabs stay inside their track on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await mount(page, `<div class="rl-tabs" role="tablist" aria-label="Account">
    ${['Profile', 'Notifications', 'Security', 'Billing'].map(name => `<button role="tab">${name}</button>`).join('')}</div>`);
  const track = await boxOf(page.locator('.rl-tabs'));
  for (const tab of await page.getByRole('tab').all()) {
    const { x, y, width, height } = await boxOf(tab);
    expect(x).toBeGreaterThanOrEqual(track.x);
    expect(x + width).toBeLessThanOrEqual(track.x + track.width);
    expect(y + height).toBeLessThanOrEqual(track.y + track.height);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('a closed accordion inside an open one shows that it is closed', async ({ page }) => {
  await mount(page, `<details class="rl-details" id="outer" open><summary>Outer</summary>
    <details class="rl-details" id="inner"><summary>Inner</summary>Text</details></details>
    <details class="rl-details" id="closed"><summary>Closed</summary>Text</details>`);
  const arrow = (id: string) => page.locator(`#${id} > summary`).evaluate(element => getComputedStyle(element, '::after').transform);
  expect(await arrow('inner')).toBe(await arrow('closed'));
  expect(await arrow('outer')).not.toBe(await arrow('closed'));
});

test('with reduced motion nothing in a progress bar moves', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox does not report styles of this part.');
  await mount(page, '<progress class="rl-progress" aria-label="Progress" value="1" max="4"></progress>');
  const rules = await page.evaluate(() => [...document.styleSheets].flatMap(({ cssRules }) => [...cssRules])
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && rule.selectorText.includes('-webkit-progress-value'))
    .map(({ style }) => style.transition).filter(Boolean));
  expect(rules).toEqual([]);
});

test('pages print on white with visible marks', async ({ page }) => {
  await mount(page, '<input type="checkbox" class="rl-check" aria-label="Check" checked><progress class="rl-progress" value="1"></progress>', { body: 'data-theme="dark"' });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('body')).toHaveCSS('color-scheme', 'light');
  for (const part of ['.rl-check', '.rl-progress']) {
    expect(await page.locator(part).evaluate(element => { const style = getComputedStyle(element); return style.getPropertyValue('print-color-adjust') || style.getPropertyValue('-webkit-print-color-adjust'); })).toBe('exact');
  }
});

/** A small application that owns its state, as React or Vue would. */
const pressed = (page: Page, name: string) => page.getByRole('button', { name }).getAttribute('aria-pressed');

test('a toggle works when the application replaces its label', async ({ page }) => {
  await mount(page, `<button type="button" class="rl-button" data-rl-toggle aria-pressed="false"><span>Follow</span></button>
    <script>document.querySelector('button').addEventListener('click', event => { event.currentTarget.innerHTML = '<span>Following</span>'; });</script>`);
  await page.getByText('Follow').click();
  expect(await pressed(page, 'Following')).toBe('true');
});

test('a handler on the control sees the new state, and cannot block it by stopping the event', async ({ page }) => {
  await mount(page, `<button type="button" class="rl-button" data-rl-toggle aria-pressed="false">Like</button>
    <script>document.querySelector('button').addEventListener('click', event => { event.stopPropagation(); event.currentTarget.title = event.currentTarget.getAttribute('aria-pressed'); });</script>`);
  await page.getByRole('button').click();
  await expect(page.getByRole('button')).toHaveAttribute('title', 'true');
  expect(await pressed(page, 'Like')).toBe('true');
});

test('arrow keys in tabs send a click, so that the application can follow', async ({ page }) => {
  await mount(page, `<div class="rl-tabs" role="tablist" aria-label="Tabs"><button role="tab" aria-selected="true">One</button><button role="tab" aria-selected="false">Two</button></div><p></p>
    <script>document.querySelector('.rl-tabs').addEventListener('click', event => { document.querySelector('p').textContent += event.target.textContent; });</script>`);
  await page.getByRole('tab', { name: 'One' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('p')).toHaveText('Two');
  await expect(page.getByRole('tab', { name: 'Two' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
});

test('a menu owned by the application opens through aria-expanded alone', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 600 });
  await mount(page, NAV.replace('data-rl-burger', 'id="own"'));
  await expect(page.getByRole('link', { name: 'Work' })).toBeHidden();
  await page.locator('#own').evaluate(button => button.setAttribute('aria-expanded', 'true'));
  await expect(page.getByRole('link', { name: 'Work' })).toBeVisible();
});

test('an element that becomes a region later works', async ({ page }) => {
  await mount(page, '<main><button type="button" class="rl-button" data-rl-toggle>Like</button></main>', { body: null });
  await page.evaluate(() => document.querySelector('main')!.classList.add('rimlit'));
  await expect(page.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button').click();
  expect(await pressed(page, 'Like')).toBe('true');
});

test.describe('Escape in a region that is only part of the page', () => {
  test.use({ viewport: { width: 400, height: 600 } });
  const PAGE = `<main class="rimlit">${NAV}<p>Text</p><button type="button" class="rl-button" data-rl-open="dialog">Open</button>
    <dialog class="rl-dialog" id="dialog" aria-label="Dialog"><button type="button" class="rl-button" data-rl-close>Close</button></dialog></main>`;

  test('closes a menu that was opened with the mouse', async ({ page }) => {
    await mount(page, PAGE, { body: null });
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('closes only the dialog when both are open', async ({ page }) => {
    await mount(page, PAGE, { body: null });
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.evaluate(() => (document.querySelector('#dialog') as HTMLDialogElement).showModal());
    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('returns focus to the button that opened a dialog with the mouse', async ({ page }) => {
    await mount(page, PAGE, { body: null });
    await page.getByRole('button', { name: 'Open' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Open' })).toBeFocused();
  });
});
