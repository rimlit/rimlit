import { expect, test, type Locator, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf, contrast, isolate, isOrange, ORANGE, pixels, type Pixel } from '../fixtures/pixels.js';
import { rocker, STATES } from '../fixtures/states.js';

/** The six of the gallery, and extremes that a project might choose. */
const ACCENTS = { yellow: '#ffd21f', navy: '#3b3fb6', lime: '#00ff00', white: '#ffffff', black: '#000000', coral: 'light-dark(#d93b14, #f15d38)', amber: 'light-dark(#fba307, #fbb136)', fern: 'light-dark(#1d7f3b, #2daf55)', lake: 'light-dark(#226fb3, #489ce9)', iris: 'light-dark(#7043c3, #9f80eb)', rose: 'light-dark(#c2336f, #ea6294)' };
const MARKS = `<div class="rl-row" style="gap: 30px">
  <input type="checkbox" class="rl-check" aria-label="Check" checked>
  <input type="radio" class="rl-radio" aria-label="Radio" checked>
  <input type="checkbox" class="rl-switch" role="switch" aria-label="Switch" checked>
  <input type="range" class="rl-range" aria-label="Range" value="50" style="width: 100px">
  <progress class="rl-progress" aria-label="Progress" value="50" max="100" style="width: 100px"></progress></div>`;

/** The colour in the middle of each mark that shows a state. */
async function markColours(page: Page): Promise<Record<string, Pixel>> {
  const spots = { Check: [.15, .5], Radio: [.5, .5], Switch: [.72, .5], Range: [.5, .5], Progress: [.25, .5] } as const;
  const row = await boxOf(page.locator('.rl-row').first());
  const picture = await pixels(page, row);
  const found: Record<string, Pixel> = {};
  for (const [name, [x, y]] of Object.entries(spots)) {
    const box = await boxOf(page.getByLabel(name, { exact: true }));
    found[name] = picture[Math.round(box.y - row.y + box.height * y) * row.width + Math.round(box.x - row.x + box.width * x)]!;
  }
  return found;
}

const background = async (page: Page) => (await pixels(page, { x: 2, y: 2, width: 1, height: 1 }))[0]!;

test('marks use an accent that is set on a single element', async ({ page }) => {
  await mount(page, `<div style="--rl-accent: rgb(0, 90, 200)">${MARKS}</div>`);
  for (const [name, { r, g, b }] of Object.entries(await markColours(page))) expect(`${name} ${r} ${g} ${b}`).toBe(`${name} 0 90 200`);
});

test('--rl-mark changes the marks but not the primary button', async ({ page }) => {
  await mount(page, `${MARKS}<button class="rl-button rl-primary">Save</button>`, { head: '<style>.rimlit { --rl-mark: rgb(0, 90, 200); }</style>' });
  for (const [name, { r, g, b }] of Object.entries(await markColours(page))) expect(`${name} ${r} ${g} ${b}`).toBe(`${name} 0 90 200`);
  await expect(page.locator('.rl-primary')).toHaveCSS('background-color', 'rgb(29, 127, 59)');
});

/** The strongest contrast across the left edge of a field, from 4px outside to 2px inside. */
async function edgeOf(page: Page, field: Locator) {
  const box = await boxOf(field);
  const surface = await background(page);
  const edge = await pixels(page, { x: box.x - 6, y: Math.round(box.y + box.height / 2), width: 8, height: 1 });
  return Math.max(...edge.map(pixel => contrast(pixel, surface)));
}
const FIELDS = `<div style="width: 300px; display: grid; gap: 40px"><input class="rl-control" aria-label="Field">
  <label class="rl-entry">${ICON}<span>Entry</span><input></label></div>`;

test.describe('the active field', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const theme of ['light', 'dark'] as const) {
    test(`has a clear line in any accent, but no outline in the text colour (${theme})`, async ({ page }) => {
      await mount(page, FIELDS, { body: `data-theme="${theme}"` });
      for (const [name, accent] of Object.entries(ACCENTS)) {
        await page.evaluate(value => document.body.style.setProperty('--rl-accent', value), accent);
        for (const [label, field] of [['Field', page.getByLabel('Field')], ['Entry', page.locator('.rl-entry')]] as const) {
          await page.getByLabel(label).focus();
          expect(await edgeOf(page, field), `${label} with ${name}`).toBeGreaterThanOrEqual(3);
        }
      }
      await page.evaluate(() => document.body.style.removeProperty('--rl-accent'));
      expect(await edgeOf(page, page.locator('.rl-entry'))).toBeLessThan(8);
    });
  }

  test('stays red while it has an error', async ({ page }) => {
    await mount(page, FIELDS.replaceAll('<input', '<input aria-invalid="true"'));
    for (const [label, field] of [['Field', '.rl-control'], ['Entry', '.rl-entry']] as const) {
      const before = await page.locator(field).evaluate(element => getComputedStyle(element).boxShadow);
      await page.getByLabel(label).focus();
      await expect(page.locator(field)).toHaveCSS('border-top-color', 'rgb(190, 36, 31)');
      expect(await page.locator(field).evaluate(element => getComputedStyle(element).boxShadow), 'it glows').not.toBe(before);
    }
  });
});

test('in the dark theme, the lower edge of small sunk controls catches light, without an outline all around', async ({ page }) => {
  await mount(page, `<input type="checkbox" class="rl-check"><input type="radio" class="rl-radio"><input type="checkbox" class="rl-switch"><button type="button" class="rl-theme" role="switch" aria-checked="true" aria-label="Dark theme"></button>
    <input type="color" class="rl-control" style="width: 90px" aria-label="Colour">`, { body: 'data-theme="dark"' });
  // The test version of WebKit for Windows shows a text field instead of a colour field.
  const hasColourField = await page.getByLabel('Colour').evaluate((input: HTMLInputElement) => input.type === 'color');
  for (const name of ['check', 'radio', 'switch', 'theme', ...hasColourField ? ['control'] : []]) {
    const box = await isolate(page.locator(`.rl-${name}`));
    const surface = await background(page);
    const column = await pixels(page, { x: box.x + Math.round(box.width / 2), y: box.y, width: 1, height: box.height });
    const strongest = (part: Pixel[]) => Math.max(...part.filter(({ r }) => r > surface.r).map(pixel => contrast(pixel, surface)), 1);
    expect(strongest(column.slice(-3)), `${name}, lower edge`).toBeGreaterThan(1.35);
    expect(strongest(column.slice(0, 3)), `${name}, upper edge`).toBeLessThan(1.05);
  }
});

/** How many pixels of each half stand out from the surface, without its icon, and those of the crease between them. */
async function edgesOfRocker(page: Page, pressed: 'light' | 'dark' | null, least: number) {
  await mount(page, rocker(pressed), { head: '<style>.rl-icon { visibility: hidden; }</style>' });
  const surface = await background(page);
  const box = await boxOf(page.locator('.rl-theme-rocker'));
  const strong = (await pixels(page, box)).filter(pixel => contrast(pixel, surface) >= least);
  const inside = strong.filter(({ x, y }) => x > 1 && x < box.width - 2 && y > 1 && y < box.height - 2);
  return {
    left: inside.filter(({ x }) => x < 40).length,
    right: inside.filter(({ x }) => x > 47).length,
    crease: new Set(inside.filter(({ x, y }) => x >= 40 && x <= 47 && y > 8 && y < 32).map(({ y }) => y)).size,
  };
}
/** The pressed half has a line all around it. Of the other one, only the crease shows. */
async function expectEdgesOfRocker(page: Page, least: number) {
  const [sun, level, moon] = [await edgesOfRocker(page, 'light', least), await edgesOfRocker(page, null, least), await edgesOfRocker(page, 'dark', least)];
  for (const { crease } of [sun, level, moon]) expect(crease, 'the crease is one line').toBe(23);
  expect(sun.left).toBeGreaterThan(sun.right + 100);
  expect(moon.right).toBeGreaterThan(moon.left + 100);
  expect(Math.abs(level.left - level.right)).toBeLessThan(20);

  // The focus shows on the pressed half as well, which has a line of its own.
  await mount(page, rocker('light'));
  const area = await boxOf(page.locator('.rl-theme-rocker'));
  const plain = await pixels(page, area);
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Light')).toBeFocused();
  const changed = (await pixels(page, area)).filter((pixel, index) => contrast(pixel, plain[index]!) >= least);
  expect(changed.length, 'focus').toBeGreaterThan(100);
}

/** Two options that are alike, one of them chosen. A clear mark shows which one, and another one where the focus is. */
async function expectChosenSegment(page: Page, least: number) {
  await mount(page, `<div class="rl-segments" role="radiogroup" aria-label="Choice" style="width: 240px">
    <label><input type="radio" name="a" checked> Same</label><label><input type="radio" name="a"> Same</label></div>`);
  const surface = await background(page);
  const [on, off] = [await boxOf(page.locator('label').first()), await boxOf(page.locator('label').last())];
  const strong = async (box: typeof on) => (await pixels(page, box)).filter(pixel => contrast(pixel, surface) >= least).length;
  expect(await strong(on), 'chosen').toBeGreaterThan(await strong(off) + 300);
  // The text can be read, on the plate too.
  for (const box of [on, off]) {
    const inner = await pixels(page, { x: box.x + 35, y: box.y + 8, width: box.width - 70, height: box.height - 16 });
    expect(Math.max(...inner.map(pixel => contrast(pixel, inner[0]!)))).toBeGreaterThanOrEqual(least);
  }
  const plain = await pixels(page, on);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio').first()).toBeFocused();
  const changed = (await pixels(page, on)).filter((pixel, index) => contrast(pixel, plain[index]!) >= least);
  expect(changed.length, 'focus').toBeGreaterThan(200);
}

test.describe('when the device asks for more contrast', () => {
  test.use({ contextOptions: { contrast: 'more', reducedMotion: 'reduce' } });

  for (const theme of ['light', 'dark'] as const) {
    test(`every control and surface has a clear edge (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 1000 });
      await mount(page, `<div class="rl-card" style="margin-bottom: 20px">Card</div>${STATES}
        <nav class="rl-nav" style="width: 300px"><button class="rl-burger" aria-label="Menu" data-rl-burger>=</button></nav>`, { body: `data-theme="${theme}"` });
      const surface = await background(page);
      for (const name of ['card', 'button:not(.rl-quiet):not(.rl-primary)', 'primary', 'quiet', 'square', 'theme', 'theme-rocker', 'burger', 'tabs', 'segments', 'check', 'radio',
        'switch', 'control', 'entry', 'progress', 'disc', 'badge', 'avatar', 'alert', 'well']) {
        const box = await isolate(page.locator(`.rl-${name}`).first());
        const edge = await pixels(page, { x: box.x - 1, y: Math.round(box.y + box.height / 2), width: 4, height: 1 });
        expect(Math.max(...edge.map(pixel => contrast(pixel, surface))), name).toBeGreaterThanOrEqual(3);
      }
      const range = await isolate(page.locator('.rl-range').first());
      const track = await pixels(page, { x: range.x + 20, y: range.y, width: 1, height: range.height });
      expect(Math.max(...track.map(pixel => contrast(pixel, surface))), 'range track').toBeGreaterThanOrEqual(3);
    });

    test(`the thumb of a switch has a clear, centred edge (${theme})`, async ({ page }) => {
      await mount(page, `<div class="rl-row"><input type="checkbox" class="rl-switch" role="switch" aria-label="Switch">
        <button class="rl-theme" data-rl-theme aria-label="Theme"></button></div>`, { body: `data-theme="${theme}"` });
      const surface = await background(page);
      for (const [name, start, dark] of [['Switch', 16, 16], ['Theme', 20, 56]] as const) {
        const box = await isolate(page.getByLabel(name));
        const column = await pixels(page, { x: box.x + (theme === 'dark' ? dark : start), y: box.y + 2, width: 1, height: box.height - 4 });
        const edges = column.filter(pixel => contrast(pixel, surface) >= 3).map(({ y }) => y);
        expect(edges.length, name).toBeGreaterThanOrEqual(2);
        expect(Math.abs(edges[0]! + edges.at(-1)! - (box.height - 5)), `${name} is centred`).toBeLessThanOrEqual(1);
      }
    });

    for (const [name, accent] of Object.entries(ACCENTS)) {
      test(`marks stand out with the ${name} accent (${theme})`, async ({ page }) => {
        await mount(page, MARKS, { body: `data-theme="${theme}" style="--rl-accent: ${accent}"` });
        const surface = await background(page);
        const marks = await markColours(page);
        for (const [mark, pixel] of Object.entries(marks)) expect(contrast(pixel, surface), mark).toBeGreaterThanOrEqual(3);
        const tick = await pixels(page, await boxOf(page.getByLabel('Check', { exact: true })));
        const inner = tick.filter(({ x, y }) => x > 6 && x < 19 && y > 6 && y < 19);
        expect(Math.max(...inner.map(pixel => contrast(pixel, marks.Check!))), 'tick').toBeGreaterThanOrEqual(3);
      });
    }
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`a theme rocker shows its two halves and which one is pressed (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await expectEdgesOfRocker(page, 3);
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`a segmented control shows clearly what is chosen (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await expectChosenSegment(page, 3);
    });
  }

  test('the active field has a strong outline', async ({ page }) => {
    await mount(page, FIELDS, { body: 'data-theme="light"' });
    for (const [label, field] of [['Field', page.getByLabel('Field')], ['Entry', page.locator('.rl-entry')]] as const) {
      await page.getByLabel(label).focus();
      await expect(field).toHaveCSS('outline-width', '2px');
      const box = await boxOf(field);
      const outside = await pixels(page, { x: box.x - 6, y: Math.round(box.y + box.height / 2), width: 6, height: 1 });
      const surface = await background(page);
      expect(Math.max(...outside.map(pixel => contrast(pixel, surface))), label).toBeGreaterThan(9);
    }
  });

  test('a colour that the project chose for marks is used', async ({ page }) => {
    await mount(page, MARKS, { body: 'data-theme="light"', head: '<style>.rimlit { --rl-accent: #ffd21f; --rl-mark: #0a3d91; }</style>' });
    const { r, b } = (await markColours(page)).Check!;
    expect(b).toBeGreaterThan(r + 40);
  });

  test('the primary button keeps its accent', async ({ page }) => {
    await mount(page, '<button class="rl-button rl-primary">Save</button>', { head: ORANGE });
    expect((await pixels(page, await boxOf(page.locator('button')))).filter(isOrange).length).toBeGreaterThan(500);
  });
});

/** The colours are the person's own. Firefox's test palette has a highlight of 2.9:1, so 3:1 would test the palette. */
const VISIBLE = 2.5;

for (const [setting, contrastSetting, palette] of [['alone', 'no-preference', 'light'], ['together with more contrast, on black', 'more', 'dark']] as const)
test.describe(`in forced colours (${setting})`, () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'Safari has no forced colours mode.');
  test.use({ contextOptions: { forcedColors: 'active', contrast: contrastSetting, reducedMotion: 'reduce' }, colorScheme: palette });

  const pair = (type: string, name: string, role = '') => `<div class="rl-row" style="gap: 30px">
    <input type="${type}" class="rl-${name}" ${role} aria-label="Off" name="a"><input type="${type}" class="rl-${name}" ${role} aria-label="On" name="a" checked></div>`;

  for (const [name, html] of [['check', pair('checkbox', 'check')], ['radio', pair('radio', 'radio')], ['switch', pair('checkbox', 'switch', 'role="switch"')]] as const) {
    test(`a ${name} is visible and shows its state`, async ({ page }) => {
      await mount(page, html);
      const canvas = await background(page);
      const marks = async (label: string) => (await pixels(page, await boxOf(page.getByLabel(label))))
        .filter(pixel => contrast(pixel, canvas) >= VISIBLE);
      const [off, on] = [await marks('Off'), await marks('On')];
      expect(off.length).toBeGreaterThan(30);
      expect(on.length).toBeGreaterThan(30);
      const spots = (found: Pixel[]) => new Set(found.map(({ x, y, r, g, b }) => `${x} ${y} ${r > 128} ${g > 128} ${b > 128}`));
      const difference = [...spots(on)].filter(spot => !spots(off).has(spot));
      expect(difference.length).toBeGreaterThan(20);
    });
  }

  test('a theme rocker shows its two halves and which one is pressed', async ({ page }) => {
    await expectEdgesOfRocker(page, VISIBLE);
  });

  test('a segmented control shows clearly what is chosen', async ({ page }) => {
    await expectChosenSegment(page, VISIBLE);
  });

  test('a partly selected checkbox is visible', async ({ page }) => {
    await mount(page, '<input type="checkbox" class="rl-check" aria-label="Mixed"><script>document.querySelector("input").indeterminate = true;</script>');
    const canvas = await background(page);
    const inner = (await pixels(page, await boxOf(page.getByLabel('Mixed')))).filter(({ x, y }) => x > 4 && x < 21 && y > 4 && y < 21);
    expect(inner.filter(pixel => contrast(pixel, canvas) >= VISIBLE).length).toBeGreaterThan(8);
    expect(inner.filter(pixel => contrast(pixel, inner[0]!) >= VISIBLE).length).toBeGreaterThan(8);
  });

  test('a range shows its track and thumb', async ({ page }) => {
    await mount(page, '<input type="range" class="rl-range" aria-label="Range" value="50" style="width: 200px">');
    const canvas = await background(page);
    const box = await boxOf(page.getByLabel('Range'));
    const rows = async (x: number) => (await pixels(page, { x: box.x + x, y: box.y, width: 1, height: box.height })).filter(pixel => contrast(pixel, canvas) >= VISIBLE).length;
    expect(await rows(20)).toBeGreaterThan(0);
    expect(await rows(180)).toBeGreaterThan(0);
    expect(await rows(100)).toBeGreaterThan(await rows(20));
  });

  test('progress shows its extent and value', async ({ page }) => {
    await mount(page, '<progress class="rl-progress" aria-label="Progress" value="50" max="100" style="width: 200px"></progress>');
    const canvas = await background(page);
    const box = await boxOf(page.getByLabel('Progress'));
    const rows = async (x: number) => (await pixels(page, { x: box.x + x, y: box.y, width: 1, height: box.height })).filter(pixel => contrast(pixel, canvas) >= VISIBLE).length;
    expect(await rows(50)).toBeGreaterThan(6);
    expect(await rows(150)).toBeGreaterThan(0);
    expect(await rows(150)).toBeLessThan(5);
  });

  test('surfaces that only have a shadow get an edge', async ({ page }) => {
    await mount(page, `<div class="rl-stack" style="width: 300px"><div class="rl-card">Card</div><div class="rl-well">Well</div><div class="rl-alert">${ICON}Alert</div></div>`);
    const canvas = await background(page);
    for (const name of ['card', 'well', 'alert']) {
      const box = await boxOf(page.locator(`.rl-${name}`));
      const edge = await pixels(page, { x: box.x - 1, y: Math.round(box.y + box.height / 2), width: 4, height: 1 });
      expect(Math.max(...edge.map(pixel => contrast(pixel, canvas))), name).toBeGreaterThanOrEqual(3);
    }
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`a dropdown keeps its arrow (${direction})`, async ({ page }) => {
      await mount(page, `<select class="rl-control" aria-label="Field" style="width: 240px"><option>One</option></select>
        <label class="rl-entry" style="width: 240px">${ICON}<span>Entry</span><select><option>One</option></select></label>`, { body: `data-theme="light" dir="${direction}"` });
      const canvas = await background(page);
      for (const select of await page.locator('select').all()) {
        await expect(select).toHaveCSS('box-shadow', 'none');
        const box = await boxOf(select);
        const x = direction === 'ltr' ? box.x + box.width - 36 : box.x + 4;
        const end = await pixels(page, { x, y: box.y + 4, width: 32, height: box.height - 8 });
        expect(end.filter(pixel => contrast(pixel, canvas) >= VISIBLE).length).toBeGreaterThan(6);
      }
    });
  }

  test('progress without a value shows activity', async ({ page }) => {
    await mount(page, '<progress class="rl-progress" aria-label="Progress" style="width: 200px"></progress>');
    const canvas = await background(page);
    const box = await boxOf(page.getByLabel('Progress'));
    const row = await pixels(page, { x: box.x + 10, y: Math.round(box.y + box.height / 2), width: 180, height: 1 });
    const marked = row.filter(pixel => contrast(pixel, canvas) >= VISIBLE).length;
    expect(marked).toBeGreaterThan(50);
    expect(marked).toBeLessThan(130);
  });

  test('the edge of a dropdown and the icon of an entry are visible', async ({ page }) => {
    await mount(page, `<select class="rl-control" aria-label="Field" aria-invalid="true" style="width: 240px"><option>One</option></select>
      <label class="rl-entry" style="width: 240px">${ICON}<span>Entry</span><input></label>`, { body: 'data-theme="light"' });
    const canvas = await background(page);
    const box = await boxOf(page.getByLabel('Field'));
    const edge = await pixels(page, { x: box.x - 1, y: Math.round(box.y + box.height / 2), width: 4, height: 1 });
    expect(Math.max(...edge.map(pixel => contrast(pixel, canvas)))).toBeGreaterThanOrEqual(4.5);
    const icon = await pixels(page, await boxOf(page.locator('.rl-entry svg')));
    expect(Math.max(...icon.map(pixel => contrast(pixel, canvas)))).toBeGreaterThanOrEqual(4.5);
  });

  test('the active field has a strong outline', async ({ page }) => {
    await mount(page, FIELDS + '<br><select class="rl-control" aria-label="Dropdown"><option>One</option></select>');
    const canvas = await background(page);
    for (const [label, field] of [['Field', page.getByLabel('Field')], ['Entry', page.locator('.rl-entry')], ['Dropdown', page.getByLabel('Dropdown')]] as const) {
      await page.getByLabel(label).focus();
      const box = await boxOf(field);
      const outside = await pixels(page, { x: box.x - 6, y: Math.round(box.y + box.height / 2), width: 6, height: 1 });
      expect(Math.max(...outside.map(pixel => contrast(pixel, canvas))), label).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('an invalid field has a stronger edge', async ({ page }) => {
    await mount(page, `<input class="rl-control" aria-label="Field" aria-invalid="true">
      <label class="rl-entry">${ICON}<span>Entry</span><input aria-invalid="true"></label>`);
    await expect(page.getByLabel('Field')).toHaveCSS('border-top-width', '2px');
    await expect(page.locator('.rl-entry')).toHaveCSS('border-top-width', '2px');
  });
});
