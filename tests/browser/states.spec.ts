import { expect, test } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { average, boxOf, isOrange, isDarkInk, ORANGE, pixels, type Pixel } from '../fixtures/pixels.js';

test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

test('a disabled quiet button does not react to the pointer', async ({ page }) => {
  await mount(page, '<button class="rl-button rl-quiet" disabled>Quiet</button>');
  await page.locator('button').hover({ force: true });
  await expect(page.locator('button')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('dropdown text lines up with input text in an entry', async ({ page }) => {
  await mount(page, `<div style="width: 300px">
    <label class="rl-entry">${ICON}<span>Name</span><input value="Hello"></label>
    <label class="rl-entry">${ICON}<span>Name</span><select><option>Hello</option></select></label></div>`);
  const start = async (selector: string) => {
    const box = await boxOf(page.locator(selector));
    return Math.min(...(await pixels(page, { ...box, width: 60 })).filter(isDarkInk).map(({ x }) => x));
  };
  expect(Math.abs(await start('select') - await start('input'))).toBeLessThanOrEqual(1);
});

for (const direction of ['ltr', 'rtl'] as const) {
  test(`both edges of a dropdown look like those of a text field (${direction})`, async ({ page }) => {
    await mount(page, `<div style="width: 300px; display: grid; gap: 40px"><input class="rl-control" aria-label="Text">
      <select class="rl-control" aria-label="Dropdown"><option></option></select></div>`, { body: `dir="${direction}"` });
    const [text, dropdown] = [await boxOf(page.locator('input')), await boxOf(page.locator('select'))];
    expect(dropdown.height).toBe(text.height);
    for (const offset of [0, 300 - 14]) {
      const edge = (box: typeof text) => pixels(page, { ...box, x: box.x + offset, width: 14 });
      expect(await edge(dropdown)).toEqual(await edge(text));
    }
  });

  test(`the arrow of a dropdown sits at the end of the line (${direction})`, async ({ page }) => {
    await mount(page, '<div style="width: 300px"><select class="rl-control" aria-label="Dropdown"><option></option></select></div>', { body: `dir="${direction}"` });
    const arrow = (await pixels(page, await boxOf(page.locator('select')))).filter(isDarkInk);
    expect(arrow.length).toBeGreaterThan(5);
    const centre = average(arrow.map(({ x }) => x));
    if (direction === 'ltr') expect(centre).toBeGreaterThan(250);
    else expect(centre).toBeLessThan(50);
  });

  test(`a switch that is on has its thumb at the end of the line (${direction})`, async ({ page }) => {
    await mount(page, `<input type="checkbox" class="rl-switch" role="switch" aria-label="On" checked>
      <button class="rl-theme" data-rl-theme aria-label="Dark mode">${ICON}${ICON}</button>`, { body: `dir="${direction}" data-theme="dark"`, head: ORANGE });
    const box = await boxOf(page.locator('input'));
    const thumb = average((await pixels(page, box)).filter(isOrange).map(({ x }) => x)) / box.width;
    const theme = await page.locator('.rl-theme').evaluate(button => {
      const [outer, moon] = [button, button.lastElementChild!].map(element => element.getBoundingClientRect());
      return (moon!.left + moon!.width / 2 - outer!.left) / outer!.width;
    });
    if (direction === 'ltr') { expect(thumb).toBeGreaterThan(.6); expect(theme).toBeGreaterThan(.6); }
    else { expect(thumb).toBeLessThan(.4); expect(theme).toBeLessThan(.4); }
  });
}

test('a partly selected checkbox shows a dash instead of a tick', async ({ page }) => {
  await mount(page, `<input type="checkbox" class="rl-check" aria-label="Mixed"> <input type="checkbox" class="rl-check" aria-label="On" checked>`, { head: ORANGE });
  await page.getByLabel('Mixed').evaluate(box => { (box as HTMLInputElement).indeterminate = true; });
  const markHeight = async (name: string) => {
    const box = await pixels(page, await boxOf(page.getByLabel(name)));
    expect(box.filter(isOrange).length).toBeGreaterThan(200);
    return new Set(box.filter(isDarkInk).map(({ y }) => y)).size;
  };
  expect(await markHeight('Mixed')).toBeGreaterThan(0);
  expect(await markHeight('Mixed')).toBeLessThan(5);
  expect(await markHeight('On')).toBeGreaterThan(7);
});

test('a radio group without a choice stays empty', async ({ page }) => {
  await mount(page, '<input type="radio" name="a" class="rl-radio" aria-label="A">', { head: ORANGE });
  expect((await pixels(page, await boxOf(page.getByLabel('A')))).filter(isOrange)).toHaveLength(0);
});

test('a progress bar without a value shows activity across its full width', async ({ page }) => {
  await mount(page, '<div style="width: 300px"><progress class="rl-progress" aria-label="Working"></progress></div>', { head: ORANGE });
  const marks = (await pixels(page, await boxOf(page.getByLabel('Working')))).filter(isOrange).map(({ x }) => x);
  expect(Math.min(...marks)).toBeLessThan(40);
  expect(Math.max(...marks)).toBeGreaterThan(260);
  expect(new Set(marks).size).toBeLessThan(260);
});

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('a progress bar without a value moves', async ({ page }) => {
    await mount(page, '<div style="width: 300px"><progress class="rl-progress" aria-label="Working"></progress></div>');
    const first = await page.getByLabel('Working').screenshot();
    await expect(async () => {
      expect((await page.getByLabel('Working').screenshot()).equals(first)).toBe(false);
    }).toPass({ timeout: 2000 });
  });
});

const HEART = '<path d="M20.3 5.2c-2.3-2.1-6.4-1.7-8.3 1.2-2-2.9-6.2-3.3-8.3-1.1C-1 10 4.8 16.4 12 21c7.1-4.6 13-11.1 8.3-15.8Z"/>';

test('a pressed icon changes colour and keeps its shape', async ({ page }) => {
  await mount(page, `<div class="rl-row"><button class="rl-button rl-square" aria-label="Off" aria-pressed="false">${ICON}</button>
    <button class="rl-button rl-square" aria-label="On" aria-pressed="true">${ICON}</button></div>`, { head: ORANGE });
  const drawn = async (label: string, matches: (pixel: Pixel) => boolean) =>
    (await pixels(page, await boxOf(page.getByLabel(label).locator('svg')))).filter(matches).length;
  const off = await drawn('Off', ({ r }) => r < 170);
  const on = await drawn('On', ({ r, b }) => r - b > 70);
  expect(off).toBeGreaterThan(10);
  expect(on).toBeGreaterThan(10);
  expect(on).toBeLessThan(off * 1.4);
});

test('an icon marked rl-fill is filled only while its button is pressed', async ({ page }) => {
  const heart = `<svg class="rl-icon rl-fill" viewBox="0 0 24 24" aria-hidden="true">${HEART}</svg>`;
  await mount(page, `<div class="rl-row"><button class="rl-button rl-square" aria-label="Off" aria-pressed="false">${heart}</button>
    <button class="rl-button rl-square" aria-label="On" aria-pressed="true">${heart}</button></div>`, { head: ORANGE });
  await expect(page.getByLabel('Off').locator('svg')).toHaveCSS('fill', 'none');
  const box = await boxOf(page.getByLabel('On').locator('svg'));
  const [middle] = await pixels(page, { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), width: 1, height: 1 });
  expect(isOrange(middle!)).toBe(true);
});

test('the labels and messages of fields start at the same place', async ({ page }) => {
  await mount(page, `<label class="rl-field"><span>Name</span><input class="rl-control"></label>
    <div class="rl-field"><label for="code">Name</label><input class="rl-control" id="code" aria-invalid="true"><span class="rl-error">Name</span></div>`);
  const starts = await page.locator('.rl-field span, .rl-field label').evaluateAll(texts => texts.map(text => {
    const range = document.createRange();
    range.selectNodeContents(text);
    return Math.round(range.getBoundingClientRect().left);
  }));
  expect(starts).toHaveLength(3);
  expect(new Set(starts).size).toBe(1);
});

test('a field keeps its height when its neighbour shows an error', async ({ page }) => {
  await mount(page, `<div class="rl-grid" style="width: 600px"><label class="rl-field"><span>Name</span><input class="rl-control"></label>
    <label class="rl-field"><span>Code</span><input class="rl-control" aria-invalid="true"><span class="rl-error">Enter a code.</span></label></div>`);
  const [name, code] = [await boxOf(page.getByLabel('Name')), await boxOf(page.getByLabel('Code'))];
  expect(name.height).toBe(code.height);
  expect(name.y).toBe(code.y);
});

test('a progress bar lines up with a range beside it', async ({ page }) => {
  await mount(page, `<div class="rl-grid" style="width: 600px"><label class="rl-field"><span>Range</span><input type="range" class="rl-range"></label>
    <label class="rl-field"><span>Progress</span><progress class="rl-progress" value="1"></progress></label></div>`);
  const [range, progress] = [await boxOf(page.getByLabel('Range')), await boxOf(page.getByLabel('Progress'))];
  expect(Math.abs(range.y + range.height / 2 - (progress.y + progress.height / 2))).toBeLessThanOrEqual(1);
});
