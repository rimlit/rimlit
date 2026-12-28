import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf, contrast, isDarkInk, pixels, type Pixel } from '../fixtures/pixels.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

const FILE = '<input type="file" class="rl-control" aria-label="File">';
const COLOUR = '<input type="color" class="rl-control" aria-label="Colour" value="#0050ff">';
const TEXT = '<input class="rl-control" aria-label="Text" value="Text">';
const column = (html: string) => `<div style="width: 300px; display: grid; gap: 40px">${html}</div>`;

const isBlue = ({ r, g, b }: Pixel) => r < 40 && g > 50 && g < 110 && b > 215;
const surfaceOf = async (page: Page) => (await pixels(page, { x: 2, y: 2, width: 1, height: 1 }))[0]!;

/** The first and last coloured line in each direction. */
function extent(found: Pixel[]) {
  const [xs, ys] = [found.map(({ x }) => x), found.map(({ y }) => y)];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/** The test version of WebKit for Windows has no colour field and shows a text field instead. */
async function skipWithoutColourField(page: Page) {
  const type = await page.evaluate(() => Object.assign(document.createElement('input'), { type: 'color' }).type);
  test.skip(type !== 'color', 'This browser has no colour field.');
}

for (const theme of ['light', 'dark'] as const) {
  test(`the button of a file field looks like other buttons (${theme})`, async ({ page }) => {
    await mount(page, column(`${FILE}<button class="rl-button">Button</button>`), { body: `data-theme="${theme}"` });
    const look = (selector: string, part?: string) => page.locator(selector).evaluate((element, name) => {
      const { backgroundColor, color, fontFamily, fontWeight, borderTopWidth, boxShadow } = getComputedStyle(element, name);
      return { backgroundColor, color, fontFamily, fontWeight, borderTopWidth, raised: boxShadow !== 'none' };
    }, part);
    expect(await look('input', '::file-selector-button')).toEqual(await look('button'));
  });
}

test('file and colour fields are as tall as a text field', async ({ page }) => {
  await mount(page, column(TEXT + FILE + COLOUR));
  const { height } = await boxOf(page.getByLabel('Text'));
  expect((await boxOf(page.getByLabel('File'))).height).toBe(height);
  expect((await boxOf(page.getByLabel('Colour'))).height).toBe(height);
});

for (const direction of ['ltr', 'rtl'] as const) {
  test(`the button of a file field sits at the start of the line (${direction})`, async ({ page }) => {
    await mount(page, column(FILE), { body: `dir="${direction}"` });
    const box = await boxOf(page.getByLabel('File'));
    const ink = extent((await pixels(page, box)).filter(isDarkInk));
    const start = direction === 'ltr' ? ink.left : box.width - 1 - ink.right;
    expect(start).toBeGreaterThan(18);
    expect(start).toBeLessThan(32);
  });
}

test('a disabled file field does not offer its button', async ({ page }) => {
  await mount(page, column(FILE.replace('<input', '<input disabled')));
  const cursor = await page.getByLabel('File').evaluate(field => getComputedStyle(field, '::file-selector-button').cursor);
  expect(cursor).toBe('not-allowed');
});

test('a file field in an entry lines up with other entries', async ({ page }) => {
  await mount(page, column(`<label class="rl-entry" id="file">${ICON}<span>File</span><input type="file"></label>
    <label class="rl-entry" id="text">${ICON}<span>Name</span><input></label>`));
  const [file, text] = [await boxOf(page.locator('#file')), await boxOf(page.locator('#text'))];
  expect(file.height - text.height).toBeLessThanOrEqual(12);
  const start = (selector: string) => page.locator(selector).evaluate(field => field.getBoundingClientRect().left + parseFloat(getComputedStyle(field).paddingLeft));
  expect(await start('#file input')).toBeCloseTo(await start('#text input'), 0);
});

for (const direction of ['ltr', 'rtl'] as const) {
  test(`the shadow of the button in an entry is not cut off (${direction})`, async ({ page }) => {
    await mount(page, column(`<label class="rl-entry">${ICON}<span>File</span><input type="file"></label>`), { body: `dir="${direction}"` });
    // Browsers cut the button's shadow off at the edge of the field, so the field needs some room around it.
    const room = await page.locator('input').evaluate(field => {
      const { paddingInlineStart, paddingBottom } = getComputedStyle(field);
      return Math.min(parseFloat(paddingInlineStart), parseFloat(paddingBottom));
    });
    expect(room).toBeGreaterThanOrEqual(8);
    const [entry, field] = [await boxOf(page.locator('.rl-entry')), await boxOf(page.locator('input'))];
    expect(field.x).toBeGreaterThanOrEqual(entry.x);
    expect(field.x + field.width).toBeLessThanOrEqual(entry.x + entry.width);
  });
}

test('the colour in a colour field is round and has the same space on every side', async ({ page }) => {
  await mount(page, column(COLOUR));
  await skipWithoutColourField(page);
  const box = await boxOf(page.getByLabel('Colour'));
  const blue = (await pixels(page, box)).filter(isBlue);
  const { left, right, top, bottom } = extent(blue);
  const spaces = [left, box.width - 1 - right, top, box.height - 1 - bottom];
  expect(Math.max(...spaces) - Math.min(...spaces), spaces.join(' ')).toBeLessThanOrEqual(2);
  expect(Math.min(...spaces)).toBeGreaterThan(4);
  // A rounded corner leaves the corner of its box empty.
  expect(blue.filter(({ x, y }) => x < left + 3 && y < top + 3)).toEqual([]);
});

test('the colour in a colour field has no bright edge in the dark theme', async ({ page }) => {
  await mount(page, column(COLOUR), { body: 'data-theme="dark"' });
  await skipWithoutColourField(page);
  const box = await boxOf(page.getByLabel('Colour'));
  // Between the colour and the edge of the field, which catches light on purpose.
  const around = (await pixels(page, box)).filter(({ x, y }) => x > 30 && x < 270 && ((y > 2 && y < 8) || (y > box.height - 9 && y < box.height - 3)));
  expect(Math.max(...around.map(({ r }) => r))).toBeLessThan(45);
});

/** The colour from top to bottom, in the middle of a colour field, without the space around it. */
async function colourLine(page: Page, value: string, body: string, html = COLOUR) {
  await mount(page, column(html.replace('#0050ff', value)), { body });
  await skipWithoutColourField(page);
  const box = await boxOf(page.locator('input'));
  const [height, space] = await page.locator('input').evaluate(input => [input.clientHeight, parseFloat(getComputedStyle(input).paddingTop)]) as [number, number];
  const line = await pixels(page, { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + space), width: 1, height: Math.round(height - 2 * space) });
  const chosen = { r: parseInt(value.slice(1, 3), 16), g: parseInt(value.slice(3, 5), 16), b: parseInt(value.slice(5), 16) };
  const light = ({ r, g, b }: { r: number; g: number; b: number }) => r + g + b;
  const same = (pixel: Pixel) => Math.max(...(['r', 'g', 'b'] as const).map(part => Math.abs(pixel[part] - chosen[part]))) <= 2;
  return { line, chosen, light, exact: line.filter(same).length / line.length };
}
const IN_ENTRY = '<label class="rl-entry"><span>Colour</span><input type="color" value="#0050ff"></label>';

for (const [name, html] of [['colour field', COLOUR], ['colour field in an entry', IN_ENTRY]] as const) {
  // Black cannot get darker and white cannot get lighter, so each of them only shows one of the two edges.
  for (const value of ['#c98a1b', '#7043c3', '#111214', '#ffffff']) {
    test(`in the dark theme, a ${name} is rounded and shows the chosen colour in the middle (${value})`, async ({ page }) => {
      const { line, chosen, light, exact } = await colourLine(page, value, 'data-theme="dark"', html);
      if (value !== '#ffffff') expect(light(line[2]!)).toBeGreaterThan(light(chosen) + 24);
      if (value !== '#111214') expect(light(line.at(-3)!)).toBeLessThan(light(chosen) - 24);
      expect(exact, 'share of the height in exactly the chosen colour').toBeGreaterThan(.4);
    });
  }

  test(`in the light theme, a ${name} has an even face with a darker lower edge`, async ({ page }) => {
    const { line, chosen, light, exact } = await colourLine(page, '#c98a1b', 'data-theme="light"', html);
    expect(light(line.at(-1)!)).toBeLessThan(light(chosen) - 24);
    expect(exact).toBeGreaterThan(.7);
  });
}

test('the shading of a colour field follows --rl-depth', async ({ page }) => {
  const strength = async (depth: number) => {
    const { line, light } = await colourLine(page, '#c98a1b', `data-theme="dark" style="--rl-depth: ${depth}"`);
    return light(line[2]!) - light(line.at(-3)!);
  };
  const [low, normal, high] = [await strength(.35), await strength(1), await strength(1.45)];
  expect(low).toBeLessThan(normal);
  expect(normal).toBeLessThan(high);
});

test.describe('when the device asks for more contrast', () => {
  test.use({ contextOptions: { contrast: 'more', reducedMotion: 'reduce' } });

  test('a colour field is flat', async ({ page }) => {
    expect((await colourLine(page, '#c98a1b', 'data-theme="dark"')).exact).toBeGreaterThan(.95);
  });

  test('the button of a file field has a clear edge', async ({ page }) => {
    await mount(page, column(FILE));
    const box = await boxOf(page.getByLabel('File'));
    const start = await pixels(page, { x: box.x + 3, y: box.y + Math.round(box.height / 2), width: 14, height: 1 });
    const surface = await surfaceOf(page);
    expect(Math.max(...start.map(pixel => contrast(pixel, surface)))).toBeGreaterThanOrEqual(3);
  });
});

test.describe('in forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'Safari has no forced colours mode.');
  test.use({ contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' } });

  test('the button of a file field has an edge, and a colour field keeps its colour', async ({ page }) => {
    await mount(page, column(FILE + COLOUR));
    const box = await boxOf(page.getByLabel('File'));
    const start = await pixels(page, { x: box.x + 3, y: box.y + Math.round(box.height / 2), width: 14, height: 1 });
    const canvas = await surfaceOf(page);
    expect(Math.max(...start.map(pixel => contrast(pixel, canvas)))).toBeGreaterThanOrEqual(3);
    const colour = await boxOf(page.getByLabel('Colour'));
    expect((await pixels(page, colour)).filter(isBlue).length).toBeGreaterThan(1000);
    // Between the edge of the field and the colour there is only the background that the person chose.
    const [gap] = await pixels(page, { x: colour.x + Math.round(colour.width / 2), y: colour.y + 4, width: 1, height: 1 });
    expect(contrast(gap!, canvas)).toBeLessThan(1.05);
  });
});
