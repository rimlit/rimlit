import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf, pixels } from '../fixtures/pixels.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

const styleOf = (page: Page, selector: string, property: string) =>
  page.locator(selector).evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

/** The shadow, with lengths rounded: .5 × .7 is not exactly .35 for a computer. */
const shadowOf = async (page: Page, selector: string) =>
  (await styleOf(page, selector, 'box-shadow')).replace(/-?[\d.]+px/g, length => `${Number.parseFloat(length).toFixed(2)}px`);

/** Everything that can stand next to each other in a toolbar. */
const TOOLBAR = `<div class="rl-row toolbar">
  <button class="rl-button">Button</button>
  <button class="rl-button rl-primary">Primary</button>
  <button class="rl-button rl-square" aria-label="Square">${ICON}</button>
  <button class="rl-burger" aria-label="Menu">${ICON}</button>
  <div class="rl-tabs" role="tablist" aria-label="Tabs"><button role="tab" aria-selected="true">One</button><button role="tab" aria-selected="false">Two</button></div>
  <div class="rl-segments" role="radiogroup" aria-label="Segments"><label><input type="radio" name="segments" checked> One</label><label><input type="radio" name="segments"> Two</label></div>
  ${['text', 'search', 'date', 'file', 'color'].map(type => `<input class="rl-control" type="${type}" aria-label="${type}" style="width: 14rem">`).join('')}
  <select class="rl-control" aria-label="Select" style="width: 10rem"><option>Option</option></select>
  <label class="rl-entry" style="width: 14rem">${ICON}<span>Name</span><input value="Alex"></label>
  <label class="rl-entry" style="width: 14rem"><span>Role</span><select><option>Editor</option></select></label>
  <label class="rl-entry" style="width: 18rem"><span>File</span><input type="file"></label>
  <label class="rl-entry" style="width: 14rem"><span>Colour</span><input type="color"></label>
</div>`;
/** Controls that are not part of a toolbar. */
const OTHERS = `<div class="others">
  <button class="rl-button rl-small">Small</button>
  <button class="rl-theme" role="switch" aria-checked="false" aria-label="Dark mode">${ICON}${ICON}</button>
  <div class="rl-theme-rocker" role="group" aria-label="Theme"><button aria-label="Light">${ICON}</button><button aria-label="Dark">${ICON}</button></div>
  <input type="checkbox" class="rl-check" aria-label="Check">
  <input type="radio" class="rl-radio" aria-label="Radio">
  <input type="checkbox" class="rl-switch" role="switch" aria-label="Switch">
  <input type="range" class="rl-range" aria-label="Range">
  <textarea class="rl-control" aria-label="Text"></textarea>
  <label class="rl-entry"><span>Notes</span><textarea rows="2"></textarea></label>
</div>`;
const heights = (page: Page, selector = '.toolbar > *') => page.locator(selector).evaluateAll(elements => elements.map(element =>
  [element.className + (element.getAttribute('type') ?? element.textContent!.trim()), Math.round(element.getBoundingClientRect().height * 10) / 10] as const));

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

  test('a rule of a project that is as specific and comes later wins', async ({ page }) => {
    await mount(page, `<label class="rl-entry wide" id="plain"><span>Name</span><input></label>
      <label class="rl-entry" id="area"><span>Notes</span><textarea></textarea></label><section class="rl-card rl-stack">Text</section>`,
    { compact: true, head: `<style>.rimlit .rl-entry > span { font-size: 11px; } .rimlit .rl-entry.wide { grid-template-columns: 50px 60px; }
      .rimlit .rl-entry { padding-block: 16px; } .rimlit .rl-card { border-radius: 5px; } .rimlit .rl-stack { gap: 7px; }</style>` });
    await expect(page.locator('#plain span')).toHaveCSS('font-size', '11px');
    await expect(page.locator('#plain')).toHaveCSS('grid-template-columns', '50px 60px');
    await expect(page.locator('#plain')).toHaveCSS('padding-top', '16px');
    await expect(page.locator('#area')).toHaveCSS('padding-top', '16px');
    await expect(page.locator('.rl-card')).toHaveCSS('border-top-left-radius', '5px');
    await expect(page.locator('.rl-card')).toHaveCSS('row-gap', '7px');
  });

  // Applications often set such a class on the root element. Half of it would be worse than all or nothing.
  test('a region inside an element with the class is compact as a whole', async ({ page }) => {
    const parts = `<h1 class="rl-title">Title</h1><section class="rl-card rl-stack">Text</section>${TOOLBAR}${OTHERS}`;
    await mount(page, `<div class="rl-compact"><div class="rimlit" id="around">${parts}</div></div><div class="rimlit rl-compact" id="on">${parts}</div>`, { body: null });
    expect(await heights(page, '#around :is(.toolbar, .others) > *')).toEqual(await heights(page, '#on :is(.toolbar, .others) > *'));
    for (const name of ['.rl-title', '.rl-card', '.rl-button.rl-primary', '.others textarea.rl-control']) {
      for (const property of ['font-size', 'row-gap', 'padding-top', 'border-top-left-radius', 'box-shadow']) {
        expect(await styleOf(page, `#around ${name}`, property), `${name} ${property}`).toBe(await styleOf(page, `#on ${name}`, property));
      }
    }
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
    await mount(page, `<section class="rl-card">Text</section>${TOOLBAR}${OTHERS}`);
    const look = async () => ({
      padding: await styleOf(page, '.rl-card', 'padding-top'),
      shadows: [await shadowOf(page, '.rl-card'), await shadowOf(page, '.rl-primary')],
      heights: await heights(page, ':is(.toolbar, .others) > *'),
    });
    const toggle = () => page.evaluate(() => document.body.classList.toggle('rl-compact'));
    const normal = await look();
    await toggle();
    const compact = await look();
    expect(compact.padding).toBe('18px');
    compact.shadows.forEach((shadow, index) => expect(shadow).not.toBe(normal.shadows[index]));
    compact.heights.forEach(([name, height], index) => expect(height, name).toBeLessThan(normal.heights[index]![1]));
    await toggle();
    expect(await look()).toEqual(normal);
  });

  test('a short message keeps its size', async ({ page }) => {
    const size = async (compact: boolean) => {
      await mount(page, '<p>Text loads the font before the message is measured.</p>', { compact });
      await page.evaluate(() => window.Rimlit.notify(document.body, 'Observation added'));
      const toast = page.locator('.rl-toast');
      await expect(toast).toHaveText('Observation added');
      const { width, height } = (await toast.boundingBox())!;
      return { width, height };
    };
    expect(await size(true)).toEqual(await size(false));
  });

  test('all controls in a toolbar have the same height', async ({ page }) => {
    await mount(page, TOOLBAR, { compact: true });
    for (const [name, height] of await heights(page)) expect(Math.abs(height - 36), `${name}: ${height}`).toBeLessThanOrEqual(.5);
  });

  test('controls grow with the font size of the browser', async ({ page }) => {
    await mount(page, TOOLBAR, { compact: true, head: '<style>html { font-size: 24px; }</style>' });
    for (const [name, height] of await heights(page)) expect(Math.abs(height - 54), `${name}: ${height}`).toBeLessThanOrEqual(.75);
  });

  test('a small button stays a step below the others', async ({ page }) => {
    await mount(page, `<button class="rl-button rl-small" id="small">Small</button>
      <button class="rl-button rl-small rl-square" id="square" aria-label="Square">${ICON}</button>`, { compact: true });
    await expect(page.locator('#small')).toHaveCSS('height', '30px');
    await expect(page.locator('#square')).toHaveCSS('height', '30px');
    await expect(page.locator('#square')).toHaveCSS('width', '30px');
  });

  test('the label of an entry stands in front of the value', async ({ page }) => {
    await mount(page, `<label class="rl-entry" id="icon">${ICON}<span>Name</span><input value="Alex"></label>
      <label class="rl-entry" id="plain"><span>Role</span><select><option>Editor</option></select></label>`, { compact: true });
    for (const id of ['icon', 'plain']) {
      const [label, value] = [await boxOf(page.locator(`#${id} span`)), await boxOf(page.locator(`#${id} :is(input, select)`))];
      expect(value.x, id).toBeGreaterThan(label.x + label.width);
      expect(Math.abs((value.y + value.height / 2) - (label.y + label.height / 2)), id).toBeLessThanOrEqual(1);
    }
  });

  // German labels are long, and an existing form gets the class too.
  for (const label of ['Preferred contact method', 'Benachrichtigungseinstellungen']) {
    test(`a long label leaves room for the value (${label})`, async ({ page }) => {
      await mount(page, [ICON, ''].map(icon => ['<input value="Alex">', '<select><option>Editor</option></select>'].map(value =>
        `<label class="rl-entry" style="width: 200px">${icon}<span>${label}</span>${value}</label>`).join('')).join(''), { compact: true });
      for (const entry of await page.locator('.rl-entry').all()) {
        const [outside, text, value] = [await boxOf(entry), await boxOf(entry.locator('span')), await boxOf(entry.locator('input, select'))];
        expect(value.width).toBeGreaterThanOrEqual(44);
        expect(value.x).toBeGreaterThanOrEqual(text.x + text.width);
        expect(text.height, 'the label wraps inside the entry').toBeLessThan(outside.height);
        expect(await entry.locator('span').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
      }
    });
  }

  test('the label of a text area stays above the text', async ({ page }) => {
    await mount(page, `<label class="rl-entry">${ICON}<span>Notes</span><textarea rows="2">Text</textarea></label>`, { compact: true });
    const [label, value] = [await boxOf(page.locator('.rl-entry span')), await boxOf(page.locator('textarea'))];
    expect(value.y).toBeGreaterThanOrEqual(label.y + label.height - 1);
    expect(value.x).toBe(label.x);
    expect(label.y - (await boxOf(page.locator('.rl-entry'))).y).toBeGreaterThanOrEqual(8);
  });

  test('choices are far enough apart to hit the right one', async ({ page }) => {
    await mount(page, `<div class="rl-stack">${['A', 'B', 'C'].map(name => `<label class="rl-choice"><input type="checkbox" class="rl-check"> ${name}</label>`).join('')}</div>`, { compact: true });
    const boxes = await page.locator('.rl-check').evaluateAll(elements => elements.map(element => element.getBoundingClientRect()).map(({ y, height }) => ({ y, height })));
    expect(boxes[0]!.height).toBeCloseTo(20, 0);
    expect(boxes[1]!.y - boxes[0]!.y).toBeGreaterThanOrEqual(24);
  });

  // At 9.86 pixels, Safari draws a square with soft corners on a screen of normal density.
  test('the dot of a radio button is a whole number of pixels, so that it is round', async ({ page }) => {
    await mount(page, '<input type="radio" class="rl-radio" aria-label="Radio" checked>', { compact: true });
    expect(await page.locator('.rl-radio').evaluate(element => getComputedStyle(element, '::before').width)).toBe('10px');
  });

  test('a file and a colour sit in the middle of an entry', async ({ page }) => {
    await mount(page, ['file', 'color'].map(type => `<label class="rl-entry" id="${type}"><span>Label</span><input type="${type}"></label>`).join(''), { compact: true });
    for (const type of ['file', 'color']) {
      const [entry, input] = (await Promise.all([`#${type}`, `#${type} input`].map(selector => page.locator(selector).boundingBox()))).map(box => box!.y + box!.height / 2);
      expect(Math.abs(entry! - input!), type).toBeLessThanOrEqual(.5);
    }
  });

  test('the lines of a tick keep their strength', async ({ page }) => {
    await mount(page, '<input type="checkbox" class="rl-check" aria-label="Check" checked>', { compact: true });
    expect(await page.locator('.rl-check').evaluate(element => Number.parseFloat(getComputedStyle(element, '::before').borderBottomWidth))).toBeGreaterThanOrEqual(2);
  });

  test('a long label wraps, and nothing is cut off', async ({ page }) => {
    await mount(page, '<div style="width: 120px"><button class="rl-button">Export all of the observations</button></div>', { compact: true });
    const { scroll, client, padding } = await page.locator('.rl-button').evaluate(element => (
      { scroll: element.scrollHeight, client: element.clientHeight, padding: Number.parseFloat(getComputedStyle(element).paddingTop) }));
    expect(client).toBeGreaterThan(50);
    expect(scroll).toBeLessThanOrEqual(client);
    expect(padding).toBeGreaterThanOrEqual(4);
  });

  test('a long value ends before the arrow', async ({ page }) => {
    await mount(page, '<label class="rl-entry" style="width: 180px"><span>Habitat</span><select><option>Coniferous forest with a very long name</option></select></label>', { compact: true });
    const select = await boxOf(page.locator('select'));
    const surface = (await pixels(page, { x: 2, y: 2, width: 1, height: 1 }))[0]!;
    // The strip between the text and the arrow stays empty.
    const strip = await pixels(page, { x: select.x + select.width - 18, y: select.y, width: 3, height: select.height });
    expect(strip.filter(({ r }) => surface.r - r > 60)).toEqual([]);
    const text = await pixels(page, { x: select.x, y: select.y, width: 40, height: select.height });
    expect(text.filter(({ r }) => surface.r - r > 60).length).toBeGreaterThan(20);
  });

  test.describe('on a touch screen', () => {
    test.skip(({ browserName }) => browserName === 'firefox', 'Playwright cannot imitate a phone in Firefox.');
    test.use({ hasTouch: true, isMobile: true });

    test('controls stay as they are, and only the space gets smaller', async ({ page }) => {
      await mount(page, `<div id="normal">${TOOLBAR}${OTHERS}</div><section class="rl-card rl-compact" id="compact">${TOOLBAR}${OTHERS}</section>`);
      expect(await heights(page, '#compact :is(.toolbar, .others) > *')).toEqual(await heights(page, '#normal :is(.toolbar, .others) > *'));
      for (const name of ['.rl-button.rl-primary', '.rl-entry:has(svg)', 'input.rl-control[type="text"]']) {
        expect(await shadowOf(page, `#compact ${name}`), name).toBe(await shadowOf(page, `#normal ${name}`));
        expect(await styleOf(page, `#compact ${name}`, 'font-size'), name).toBe(await styleOf(page, `#normal ${name}`, 'font-size'));
      }
      await expect(page.locator('#compact')).toHaveCSS('padding-top', '18px');
    });
  });
});
