import { expect, test, type Locator, type Page } from '@playwright/test';
import { finish, freeze } from '../fixtures/fade.js';
import { mount } from '../fixtures/mount.js';
import { boxOf, contrast, pixels, type Pixel } from '../fixtures/pixels.js';

// A small window, because WebKit on GitHub has no graphics card and draws all of it after every click.
test.use({ viewport: { width: 720, height: 400 } });

interface Setup { chosen?: number | null; name?: string; style?: string; option?: (index: number) => string }
/** A segmented control. `option` gives an option attributes of its own, for example `disabled`. */
const segments = (labels: string[], { chosen = 0, name = 'choice', style = '', option = () => '' }: Setup = {}) =>
  `<div class="rl-segments" role="radiogroup" aria-label="Choice" style="${style}">${labels.map((label, index) =>
    `<label><input type="radio" name="${name}" value="${index}" ${index === chosen ? 'checked' : ''} ${option(index)}> ${label}</label>`).join('')}</div>`;
const THREE = ['Day', 'Week', 'Month'];

const track = (page: Page) => page.locator('.rl-segments').first();
const segment = (page: Page, index: number) => track(page).locator('label').nth(index);
const middleOf = ({ x, width }: { x: number; width: number }) => x + width / 2;
const middle = async (page: Page, index: number) => middleOf((await segment(page, index).boundingBox())!);

/** A colour for the plate that nothing else on the page has, so that it can be found on the screen. */
const BLUE = '<style>.rimlit { --rl-high: rgb(0, 90, 200); }</style>';
const isBlue = ({ r, g, b }: Pixel) => r < 20 && Math.abs(g - 90) < 20 && b > 180;
/** Where the plate is on the screen, also if it is outside the control. */
async function plate(page: Page): Promise<{ middle: number; width: number } | null> {
  const box = await boxOf(track(page));
  const blue = (await pixels(page, { ...box, x: 0, width: page.viewportSize()!.width })).filter(isBlue).map(({ x }) => x);
  if (!blue.length) return null;
  const [left, right] = [blue.reduce((a, b) => Math.min(a, b)), blue.reduce((a, b) => Math.max(a, b)) + 1];
  return { middle: (left + right) / 2, width: right - left };
}
/** The plate lies under the option with this index. */
async function expectPlateAt(page: Page, index: number, message = '') {
  const [found, expected] = [await plate(page), (await segment(page, index).boundingBox())!];
  expect(found, `${message} there is a plate`).not.toBeNull();
  expect(Math.abs(found!.middle - middleOf(expected)), `${message} the plate is at option ${index}`).toBeLessThanOrEqual(1.5); // Measured in whole pixels.
  // The outline of the focus can cover two pixels at each end.
  expect(expected.width - found!.width, `${message} the plate is as wide as the option`).toBeLessThan(6);
  expect(expected.width - found!.width).toBeGreaterThanOrEqual(-1.5);
}

/**
 * How many pixels of two pictures differ. The shadow of the plate reaches the option beside it, and changes it by up
 * to 3 of 255 shades. A comparison of the lists themselves would take minutes to describe what is wrong.
 */
const differences = (one: Pixel[], other: Pixel[]) => Math.abs(one.length - other.length)
  + one.filter((pixel, index) => (['r', 'g', 'b'] as const).some(name => Math.abs(pixel[name] - (other[index]?.[name] ?? 0)) > 3)).length;

test.describe('a segmented control', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

  test('takes a click anywhere in a segment, and the application hears one change', async ({ page }) => {
    await mount(page, segments(THREE), { head: BLUE });
    await page.evaluate(() => {
      const heard: string[] = [];
      document.addEventListener('change', event => heard.push((event.target as HTMLInputElement).value));
      Object.assign(window, { heard });
    });
    await expectPlateAt(page, 0);
    const { width, height } = (await segment(page, 2).boundingBox())!;
    for (const [index, position] of [[2, { x: 3, y: height / 2 }], [1, { x: width / 2, y: 2 }], [0, { x: width - 3, y: height / 2 }]] as const) {
      await segment(page, index).click({ position });
      await expect(page.getByRole('radio', { name: THREE[index], exact: true })).toBeChecked();
      await expectPlateAt(page, index);
    }
    expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(['2', '1', '0']);
  });

  test('works with the arrow keys, and without the script', async ({ page }) => {
    await mount(page, segments(THREE), { head: BLUE, load: 'none' });
    await page.getByRole('radio', { name: 'Day' }).focus();
    for (const [key, index] of [['ArrowDown', 1], ['ArrowDown', 2], ['ArrowUp', 1]] as const) {
      await page.keyboard.press(key);
      await expect(page.getByRole('radio', { name: THREE[index] })).toBeFocused();
      await expect(page.getByRole('radio', { name: THREE[index] })).toBeChecked();
      await expectPlateAt(page, index);
    }
  });

  test('shows the focus on its segment after a key, and not after a click', async ({ page, browserName }) => {
    /** The strongest contrast just inside the upper edge of a segment. */
    const ring = async (index: number) => {
      const box = (await segment(page, index).boundingBox())!;
      const edge = await pixels(page, { x: Math.round(middleOf(box)), y: Math.round(box.y) - 1, width: 1, height: 6 });
      return Math.max(...edge.map(pixel => contrast(pixel, { r: 231, g: 229, b: 225 })));
    };
    await mount(page, segments(THREE));
    await segment(page, 1).click();
    expect(await ring(1), 'after a click').toBeLessThan(1.5);

    await mount(page, segments(THREE, { chosen: 1 }));
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Week' })).toBeFocused();
    expect(await ring(1), 'after Tab').toBeGreaterThan(7);
    // WebKit takes an arrow key in a group of radio buttons for a click, also with rl-radio. The plate shows the place.
    if (browserName === 'webkit') return;
    await page.keyboard.press('ArrowDown');
    expect(await ring(2), 'after an arrow key').toBeGreaterThan(7);
    expect(await ring(1), 'only on one segment').toBeLessThan(1.5);
  });

  test('shows with the pointer what can be chosen', async ({ page }) => {
    await mount(page, segments(THREE, { option: index => index === 2 ? 'disabled' : '' }));
    const cursors = await track(page).locator('label').evaluateAll(labels => labels.map(label => {
      const { x, y, width, height } = label.getBoundingClientRect();
      return getComputedStyle(document.elementFromPoint(x + width / 2, y + height / 2)!).cursor;
    }));
    expect(cursors).toEqual(['pointer', 'pointer', 'not-allowed']);
  });

  test('looks the same whichever option is chosen', async ({ page }) => {
    // Whole pixels, so that both plates are drawn alike.
    const picture = async (chosen: number) => {
      await mount(page, segments(['Same', 'Same'], { chosen, style: 'width: calc(240px + .56rem)' }));
      const look = async (index: number) => {
        const { x, y, width, height } = (await segment(page, index).boundingBox())!;
        expect(width).toBeCloseTo(120, 1);
        return pixels(page, { x: Math.round(x) + 22, y: Math.round(y), width: Math.round(width) - 44, height: Math.round(height) });
      };
      return { on: await look(chosen), off: await look(1 - chosen) };
    };
    const [first, second] = [await picture(0), await picture(1)];
    expect(differences(first.on, second.on), 'both are chosen').toBe(0);
    expect(differences(first.off, second.off), 'neither is chosen').toBe(0);
    expect(differences(first.on, first.off), 'one is chosen').toBeGreaterThan(500);
  });

  test('a disabled option is pale and cannot be chosen', async ({ page }) => {
    await mount(page, segments(THREE, { option: index => index === 1 ? 'disabled' : '' }), { head: BLUE });
    await expect(segment(page, 1)).toHaveCSS('opacity', '0.48');
    await expect(segment(page, 0)).toHaveCSS('opacity', '1');
    await segment(page, 1).click({ force: true });
    await expectPlateAt(page, 0);
    await page.getByRole('radio', { name: 'Day' }).focus();
    await page.keyboard.press('ArrowDown');
    await expectPlateAt(page, 2);
  });

  test('a disabled fieldset switches all of it off, and what is chosen can still be seen', async ({ page }) => {
    await mount(page, `<fieldset disabled style="border: 0">${segments(THREE, { chosen: 1 })}</fieldset>`);
    for (const index of [0, 1, 2]) await expect(segment(page, index)).toHaveCSS('opacity', '0.48');
    await segment(page, 0).click({ force: true });
    await expect(page.getByRole('radio', { name: 'Week' })).toBeChecked();
    // The plate is as pale as the text on it, but its edges and shadows still show.
    expect(await track(page).evaluate(element => getComputedStyle(element, '::before').opacity)).toBe('0.48');
    const edges = async (index: number) => {
      const box = (await segment(page, index).boundingBox())!;
      return pixels(page, { x: Math.round(box.x), y: Math.round(box.y) - 2, width: Math.floor(box.width), height: 12 }); // Above the text.
    };
    const without = await edges(1);
    await page.getByRole('radio', { name: 'Week' }).evaluate((input: HTMLInputElement) => { input.checked = false; });
    expect(differences(without, await edges(1))).toBeGreaterThan(200);
  });

  test('sends its value with a form, and follows when the form is reset', async ({ page }) => {
    await mount(page, `<form>${segments(THREE, { chosen: 1 })}</form>`, { head: BLUE });
    const value = () => page.locator('form').evaluate((form: HTMLFormElement) => new FormData(form).get('choice'));
    await segment(page, 2).click();
    expect(await value()).toBe('2');
    await page.locator('form').evaluate((form: HTMLFormElement) => form.reset());
    expect(await value()).toBe('1');
    await expectPlateAt(page, 1);
  });

  test('follows when the application chooses, without an event', async ({ page }) => {
    await mount(page, segments(THREE), { head: BLUE });
    await page.getByRole('radio', { name: 'Month' }).evaluate((input: HTMLInputElement) => { input.checked = true; });
    await expectPlateAt(page, 2);
  });

  test('has no plate until something is chosen', async ({ page }) => {
    await mount(page, `<form>${segments(THREE, { chosen: null, option: () => 'required' })}</form>`, { head: BLUE });
    expect(await plate(page)).toBeNull();
    const valid = () => page.locator('form').evaluate((form: HTMLFormElement) => form.checkValidity());
    expect(await valid()).toBe(false);
    await segment(page, 1).click();
    expect(await valid()).toBe(true);
    await expectPlateAt(page, 1);
  });

  test('the plate finds its option when others are hidden, added or removed', async ({ page }) => {
    await mount(page, segments(THREE, { chosen: 2 }), { head: BLUE });
    const hide = (index: number, hidden: boolean) => segment(page, index).evaluate((label: HTMLElement, value) => { label.hidden = value; }, hidden);
    await hide(0, true);
    await expect(segment(page, 0)).toBeHidden();
    await expectPlateAt(page, 2, 'the first one is hidden:');
    await hide(0, false);
    await track(page).evaluate(element => element.insertAdjacentHTML('afterbegin', '<label><input type="radio" name="choice"> Hour</label>'));
    await expectPlateAt(page, 3, 'one is added in front:');
    await segment(page, 1).evaluate(label => label.remove());
    await expectPlateAt(page, 2, 'one is removed:');
    await hide(2, true);
    expect(await plate(page), 'what is chosen is hidden').toBeNull();
  });

  test('has room for up to six options, and no plate is better than one in the wrong place', async ({ page }) => {
    const labels = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
    await mount(page, segments(labels), { head: BLUE });
    for (const index of labels.keys()) {
      await segment(page, index).click();
      await expectPlateAt(page, index);
    }
    for (const chosen of [0, 6]) {
      await mount(page, segments([...labels, 'Seven'], { chosen }), { head: BLUE });
      expect(await plate(page), `option ${chosen} of seven`).toBeNull();
    }
  });

  for (const compact of [false, true]) {
    test(`is as tall as tabs, and its options are equally wide (${compact ? 'compact' : 'normal'} size)`, async ({ page }) => {
      await mount(page, `${segments(['Original', 'Mix'], { chosen: 1 })}<div class="rl-tabs"><button aria-selected="true">Original</button><button>Mix</button></div>`, { compact, head: BLUE });
      const [control, tabs] = [(await track(page).boundingBox())!, (await page.locator('.rl-tabs').boundingBox())!];
      expect(control.height).toBeCloseTo(tabs.height, 1);
      expect(control.height).toBeCloseTo(compact ? 36 : 48.96, 1);
      expect((await segment(page, 0).boundingBox())!.width).toBeCloseTo((await segment(page, 1).boundingBox())!.width, 1);
      await expectPlateAt(page, 1);
      const text = (selector: string) => page.locator(selector).first().evaluate(element => {
        const { fontSize, fontWeight, letterSpacing, lineHeight, color } = getComputedStyle(element);
        return { fontSize, fontWeight, letterSpacing, lineHeight, color };
      });
      expect(await text('.rl-segments > :last-child')).toEqual(await text('.rl-tabs > :first-child'));
      expect(await text('.rl-segments > :first-child')).toEqual(await text('.rl-tabs > :last-child'));
    });
  }

  test('grows with its container if it is told to', async ({ page }) => {
    await mount(page, `<div style="width: 500px">${segments(['A', 'Longer'], { chosen: 1, style: 'width: 100%' })}</div>`, { head: BLUE });
    expect((await boxOf(track(page))).width).toBe(500);
    await expectPlateAt(page, 1);
  });

  test('keeps its size in a flexible container', async ({ page }) => {
    await mount(page, `${segments(THREE)}<div style="display: flex; flex-direction: column; height: 300px">${segments(THREE, { name: 'column' })}</div>
      <div class="rl-row">${segments(THREE, { name: 'row' })}<button class="rl-button">Save</button></div>`);
    const [alone, column, row] = await Promise.all([0, 1, 2].map(async index => (await page.locator('.rl-segments').nth(index).boundingBox())!));
    expect(alone!.width).toBeLessThan(300);
    for (const other of [column, row]) {
      expect(other!.width).toBeCloseTo(alone!.width, 1);
      expect(other!.height).toBeCloseTo(alone!.height, 1);
    }
  });

  test('looks the same after a common CSS reset', async ({ page }) => {
    const picture = async (head: string) => {
      await mount(page, segments(THREE, { chosen: 1 }), { head });
      return pixels(page, await boxOf(track(page)));
    };
    const plain = await picture('');
    const reset = await picture(`<style>*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
      label { display: block; font-weight: bold; } input { font: inherit; width: 100%; border: 1px solid red; background: white; }</style>`);
    expect(differences(reset, plain)).toBe(0);
  });

  /** For each option, how many lines each of its words takes, and whether its text stays inside. */
  const texts = (control: Locator) => control.locator('label').evaluateAll(labels => labels.map(label => {
    const text = [...label.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!;
    const range = document.createRange();
    const [outside, inside] = [label.getBoundingClientRect(), (range.selectNodeContents(text), range.getBoundingClientRect())];
    const lines = [...text.textContent!.matchAll(/\S+/g)].map(({ 0: word, index }) => {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    });
    return { broken: lines.some(count => count > 1), fits: inside.left >= outside.left && inside.right <= outside.right && inside.top >= outside.top && inside.bottom <= outside.bottom };
  }));

  for (const [name, labels, whole] of [
    ['short words stay whole', ['Heute', 'Diese Woche', 'Dieser Monat', 'Ganzes Jahr'], true],
    ['very long words are broken', ['Übersicht', 'Benachrichtigungen', 'Zusammenfassung'], false],
  ] as const) {
    test(`fits into 340 px: ${name}`, async ({ page }) => {
      await page.setViewportSize({ width: 340, height: 600 });
      await mount(page, segments([...labels], { chosen: 1 }), { head: BLUE });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(340);
      const found = await texts(track(page));
      expect(found.map(({ fits }) => fits)).toEqual(labels.map(() => true));
      expect(found.every(({ broken }) => !broken)).toBe(whole);
      await expectPlateAt(page, 1);
      // Every segment is as tall as the tallest one, so the whole of it can be pressed.
      const heights = await track(page).locator('label').evaluateAll(all => all.map(label => Math.round(label.getBoundingClientRect().height)));
      expect(new Set(heights).size).toBe(1);
      expect(heights[0]).toBeGreaterThan(44);
    });
  }

  // Chrome lays paper out in the same way.
  test('the plate stays with its option in a text with columns', async ({ page }) => {
    await mount(page, `<div style="columns: 2; width: 640px"><p>Text</p>${segments(THREE, { chosen: 1 })}<p>Text</p><p>Text</p></div>`, { head: BLUE });
    await expectPlateAt(page, 1);
    const { top, bottom } = await page.evaluate(() => document.querySelector('.rl-segments')!.getBoundingClientRect());
    const outside = [...await pixels(page, { x: 0, y: 0, width: 700, height: Math.floor(top) }), ...await pixels(page, { x: 0, y: Math.ceil(bottom), width: 700, height: 60 })];
    expect(outside.filter(isBlue)).toHaveLength(0);
  });

  test('on paper, a line shows what is chosen', async ({ page }) => {
    await mount(page, segments(['One', 'Two'], { style: 'width: 240px' }), { body: 'data-theme="dark"' });
    await page.emulateMedia({ media: 'print' });
    const edge = async (index: number) => {
      const box = (await segment(page, index).boundingBox())!;
      const column = await pixels(page, { x: Math.round(middleOf(box)), y: Math.round(box.y) - 1, width: 1, height: 4 });
      return Math.max(...column.map(pixel => contrast(pixel, { r: 255, g: 255, b: 255 })));
    };
    expect(await edge(0)).toBeGreaterThan(4.5);
    expect(await edge(1)).toBeLessThan(2);
  });
});

test.describe('the plate of a segmented control', () => {
  test.use({ colorScheme: 'light' });
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'no-preference' }));

  /** The movements of a plate that are under way, in milliseconds. */
  const slides = (page: Page) => page.evaluate(() => document.getAnimations()
    .filter(animation => (animation as CSSTransition).transitionProperty === 'transform').map(animation => animation.effect!.getTiming().duration as number));

  for (const [direction, side] of [['ltr', 1], ['rtl', -1]] as const) {
    test(`slides to the new option (${direction})`, async ({ page }) => {
      await mount(page, segments(THREE), { head: BLUE, body: `dir="${direction}"` });
      const [from, to] = [await middle(page, 0), await middle(page, 2)];
      expect(Math.sign(to - from)).toBe(side);
      await expectPlateAt(page, 0);
      await segment(page, 2).click();
      const [duration] = await slides(page);
      expect(duration).toBeGreaterThanOrEqual(50);
      expect(duration).toBeLessThanOrEqual(400);
      await freeze(page, duration! / 3);
      const between = (await plate(page))!.middle;
      expect((between - from) / (to - from)).toBeGreaterThan(.05);
      expect((between - from) / (to - from)).toBeLessThan(.95);
      await finish(page);
      await expectPlateAt(page, 2);
    });
  }

  test('is there at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mount(page, segments(THREE), { head: BLUE });
    await segment(page, 2).click();
    expect(await slides(page)).toEqual([]);
    await expectPlateAt(page, 2);
  });

  test('stands in its place on loading, without a movement', async ({ page }) => {
    await mount(page, segments(THREE, { chosen: 2 }), { head: `${BLUE}<script>
      window.moved = []; document.addEventListener('transitionrun', event => window.moved.push(event.propertyName), true);</script>` });
    await expectPlateAt(page, 2);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved)).toEqual([]);
  });

  test('appears at the first choice, and does not slide there from the first option', async ({ page }) => {
    await mount(page, segments(THREE, { chosen: null }), { head: BLUE });
    await segment(page, 2).click();
    expect(await slides(page)).toEqual([]);
    await expectPlateAt(page, 2);
  });

  test('stays with its option while the page changes its width', async ({ page }) => {
    await mount(page, segments(THREE, { chosen: 2, style: 'width: 100%' }), { head: BLUE });
    await page.setViewportSize({ width: 500, height: 600 });
    expect(await slides(page)).toEqual([]);
    await expectPlateAt(page, 2);
  });
});
