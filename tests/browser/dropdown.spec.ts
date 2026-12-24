import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf, contrast, isDarkInk, pixels } from '../fixtures/pixels.js';

const OPTIONS = '<option>Designer</option><option>Developer</option><option>Editor</option>';
const ENTRY = `<label class="rl-entry">${ICON}<span>Role</span><select>${OPTIONS}</select></label>`;
const FIELD = `<select class="rl-control" aria-label="Role">${OPTIONS}</select>`;
const COUNTRIES = `<select class="rl-control" aria-label="Country">${Array.from({ length: 40 }, (_, index) => `<option>Country ${index + 1}</option>`).join('')}</select>`;
const narrow = (html: string) => `<div style="width: 300px">${html}</div>`;

const option = (page: Page, name: string) => page.locator('option', { hasText: name });
const styleOf = (page: Page, name: string, property: string) => option(page, name).evaluate((element, key) => getComputedStyle(element).getPropertyValue(key), property);

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

test('the text of a dropdown sits where that of a text field does', async ({ page }) => {
  await mount(page, `<div style="width: 300px; display: grid; gap: 30px"><input class="rl-control" aria-label="Text" value="Hello">${FIELD.replace(OPTIONS, '<option>Hello</option>')}</div>`);
  const ink = async (selector: string) => {
    const found = (await pixels(page, { ...await boxOf(page.locator(selector)), width: 80 })).filter(isDarkInk);
    return { left: Math.min(...found.map(({ x }) => x)), top: Math.min(...found.map(({ y }) => y)) };
  };
  const [text, dropdown] = [await ink('input'), await ink('select')];
  expect(Math.abs(dropdown.left - text.left)).toBeLessThanOrEqual(1);
  expect(dropdown.top).toBe(text.top);
});

test('a long text in a dropdown does not run into the arrow', async ({ page }) => {
  await mount(page, narrow(FIELD.replace(OPTIONS, '<option>WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW</option>')));
  const box = await boxOf(page.locator('select'));
  expect(box.height).toBe(50);
  const gap = await pixels(page, { x: box.x + box.width - 38, y: box.y + 8, width: 5, height: box.height - 16 });
  expect(gap.filter(isDarkInk)).toEqual([]);
});

test('an entry with a dropdown does not show the text cursor', async ({ page }) => {
  await mount(page, ENTRY);
  await expect(page.locator('.rl-entry')).toHaveCSS('cursor', 'default');
});

test.describe('the open list', () => {
  test.skip(({ browserName }) => browserName === 'firefox', 'Firefox cannot style the list yet and shows its own.');

  for (const [name, html, field] of [['a field', FIELD, 'select'], ['an entry', ENTRY, '.rl-entry']] as const) {
    test(`is as wide as ${name}, and right below it`, async ({ page }) => {
      await mount(page, narrow(html));
      await page.locator('select').click();
      const [outer, first] = [await boxOf(page.locator(field)), await boxOf(option(page, 'Designer'))];
      expect(first.x - outer.x).toBeGreaterThan(3);
      expect(first.x - outer.x).toBeLessThan(12);
      expect(Math.abs(first.x - outer.x - (outer.x + outer.width - first.x - first.width))).toBeLessThanOrEqual(1);
      expect(first.y - outer.y - outer.height).toBeGreaterThan(8);
      expect(first.y - outer.y - outer.height).toBeLessThan(24);
    });

    test(`works with the mouse and the keyboard in ${name}`, async ({ page }) => {
      await mount(page, narrow(html));
      const select = page.locator('select');
      await select.evaluate(element => element.addEventListener('change', () => { document.title += '+'; }));
      await select.click();
      await option(page, 'Editor').click();
      await expect(select).toHaveValue('Editor');
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Enter');
      await expect(select).toHaveValue('Developer');
      await page.keyboard.press('Space');
      await page.keyboard.type('des');
      await page.keyboard.press('Escape');
      await expect(select).toHaveValue('Developer');
      await expect(select).toBeFocused();
      await expect(page).toHaveTitle('Test++');
    });

    test(`leaves ${name} marked as active`, async ({ page }) => {
      await mount(page, narrow(html));
      const colour = () => page.locator(field).evaluate(element => getComputedStyle(element).borderTopColor);
      const before = await colour();
      await page.locator('select').click();
      await expect(option(page, 'Editor')).toBeVisible();
      expect(await colour()).not.toBe(before);
    });
  }

  test('raises the row under the pointer, but only one row at a time', async ({ page }) => {
    await mount(page, narrow(FIELD));
    await page.locator('select').click();
    await option(page, 'Editor').hover();
    expect(await styleOf(page, 'Editor', 'box-shadow')).not.toBe('none');
    expect(await styleOf(page, 'Designer', 'box-shadow')).toBe('none');
    await page.keyboard.press('ArrowDown');
    expect(await styleOf(page, 'Developer', 'box-shadow')).not.toBe('none');
    expect(await styleOf(page, 'Editor', 'box-shadow')).toBe('none');
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`marks the row chosen with the keyboard clearly (${theme})`, async ({ page }) => {
      await mount(page, narrow(FIELD), { body: `data-theme="${theme}"` });
      await page.locator('select').focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowDown');
      const row = await boxOf(option(page, 'Developer'));
      const edge = await pixels(page, { x: row.x - 1, y: Math.round(row.y + row.height / 2), width: 4, height: 1 });
      const surface = (await pixels(page, { x: row.x - 4, y: Math.round(row.y + row.height / 2), width: 1, height: 1 }))[0]!;
      expect(Math.max(...edge.map(pixel => contrast(pixel, surface)))).toBeGreaterThanOrEqual(3);
    });
  }

  test('respects hidden and disabled options, groups and long texts', async ({ page }) => {
    await mount(page, narrow(`<select class="rl-control" aria-label="Food"><option value="" hidden>Choose</option>
      <optgroup label="Fruit"><option>Apple</option><option disabled>Pear</option></optgroup><hr>
      <optgroup label="Other"><option>${'Bread with a very long name '.repeat(8)}</option></optgroup></select>`));
    await page.locator('select').click();
    await expect(option(page, 'Apple')).toBeVisible();
    await expect(option(page, 'Choose')).toBeHidden();
    expect(Number(await styleOf(page, 'Pear', 'opacity'))).toBeLessThan(.6);
    await option(page, 'Pear').click({ force: true });
    await expect(page.locator('select')).toHaveValue('');
    const long = option(page, 'Bread');
    expect(await long.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    const { x, width } = await boxOf(long);
    expect(x + width).toBeLessThan(page.viewportSize()!.width);
  });

  for (const placeholder of ['<option value="" hidden>Choose</option>', '<option value="" disabled selected hidden>Choose</option>']) {
    test(`can be used with the keyboard after ${placeholder}`, async ({ page }) => {
      await mount(page, narrow(FIELD.replace(OPTIONS, `${placeholder}<optgroup label="Roles">${OPTIONS}</optgroup>`)));
      await expect(page.locator('select')).toHaveValue('');
      await page.locator('select').focus();
      await page.keyboard.press('Space');
      await expect(option(page, 'Designer')).toBeVisible();
      await expect(option(page, 'Choose')).toBeHidden();
      await expect(page.locator('optgroup')).toHaveCSS('border-top-width', '0px');
      await page.keyboard.press('ArrowDown');
      // Browsers start on the placeholder or already on the first option.
      await expect(page.locator('option:focus-visible')).toHaveText(/Designer|Developer/);
      await page.keyboard.press('Enter');
      await expect(page.locator('select')).toHaveValue(/Designer|Developer/);
    });
  }

  test('scrolls when it is long, and stays inside the window', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 500 });
    await mount(page, narrow(COUNTRIES));
    await page.locator('select').click();
    await page.keyboard.press('End');
    const last = await boxOf(option(page, 'Country 40'));
    expect(last.y + last.height).toBeLessThanOrEqual(500);
    expect(last.y).toBeGreaterThan(80);
  });

  test('opens upwards when there is no room below', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 500 });
    await mount(page, `<div style="padding-top: 380px; width: 300px">${COUNTRIES}</div>`);
    await page.locator('select').click();
    const [field, first] = [await boxOf(page.locator('select')), await boxOf(option(page, 'Country 1').first())];
    expect(first.y).toBeGreaterThanOrEqual(0);
    expect(first.y).toBeLessThan(field.y);
  });

  test('works in a dialog, also where it is larger than the dialog', async ({ page }) => {
    await mount(page, `<dialog class="rl-dialog" id="dialog" aria-label="Dialog">${FIELD}</dialog>`);
    await page.evaluate(() => (document.querySelector('#dialog') as HTMLDialogElement).showModal());
    await page.locator('select').click();
    const [dialog, last] = [await boxOf(page.locator('#dialog')), await boxOf(option(page, 'Editor'))];
    expect(last.y).toBeGreaterThan(dialog.y + dialog.height);
    await option(page, 'Editor').click();
    await expect(page.locator('select')).toHaveValue('Editor');
    await expect(page.locator('#dialog')).toBeVisible();
  });

  test('has no accessibility violations', async ({ page }) => {
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    await mount(page, `<main><h1>Test</h1>${ENTRY}</main>`);
    await page.locator('select').click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
  });

  for (const [mode, contextOptions] of [['more contrast', { contrast: 'more' }], ['forced colours', { forcedColors: 'active' }]] as const) {
    test.describe(`with ${mode}`, () => {
      test.skip(({ browserName }) => mode === 'forced colours' && browserName === 'webkit', 'Safari has no forced colours mode.');
      test.use({ contextOptions: { reducedMotion: 'reduce', ...contextOptions } });

      test('has a clear edge, and a clear current row', async ({ page }) => {
        await mount(page, narrow(FIELD));
        await page.locator('select').focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
        const [field, row] = [await boxOf(page.locator('select')), await boxOf(option(page, 'Developer'))];
        const y = Math.round(row.y + row.height / 2);
        const surface = (await pixels(page, { x: 2, y: 2, width: 1, height: 1 }))[0]!;
        const strongest = async (x: number, width: number) => Math.max(...(await pixels(page, { x, y, width, height: 1 })).map(pixel => contrast(pixel, surface)));
        expect(await strongest(field.x - 1, 4), 'edge of the list').toBeGreaterThanOrEqual(4.5);
        expect(await strongest(row.x - 1, 6), 'current row').toBeGreaterThanOrEqual(2.5);
      });

      test('clearly marks the row under the pointer', async ({ page }) => {
        await mount(page, narrow(FIELD));
        await page.locator('select').click();
        await option(page, 'Editor').hover();
        const row = await boxOf(option(page, 'Editor'));
        const surface = (await pixels(page, { x: 2, y: 2, width: 1, height: 1 }))[0]!;
        const edge = await pixels(page, { x: row.x - 1, y: Math.round(row.y + row.height / 2), width: 6, height: 1 });
        expect(Math.max(...edge.map(pixel => contrast(pixel, surface)))).toBeGreaterThanOrEqual(2.5);
        if (mode === 'forced colours') expect(await styleOf(page, 'Editor', 'box-shadow')).toBe('none');
      });
    });
  }
});

test.describe('on a phone', () => {
  test.skip(({ browserName }) => browserName === 'firefox', 'Playwright cannot imitate a phone in Firefox.');
  test.use({ hasTouch: true, isMobile: true });

  test("the list is the system's own", async ({ page }) => {
    await mount(page, FIELD);
    await expect(page.locator('select')).toHaveCSS('appearance', 'none');
  });
});
