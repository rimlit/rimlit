import { expect, test, type Page } from '@playwright/test';
import { finish, freeze, picturesWhileBusy } from '../fixtures/fade.js';
import { mount } from '../fixtures/mount.js';
import { boxOf, pixels, raster } from '../fixtures/pixels.js';
import { STATES } from '../fixtures/states.js';

/** Empty parts, so that no text is measured. */
const PARTS = {
  card: '<div class="rl-card" style="width: 90px; height: 60px; padding: 0"></div>',
  'card with a colour of its own': '<div class="rl-card" style="width: 90px; height: 60px; padding: 0; background: #7f7f7f"></div>',
  well: '<div class="rl-well" style="width: 90px; height: 60px; padding: 0"></div>',
  button: '<button class="rl-button" style="width: 90px" aria-label="Button"></button>',
  'pressed button': '<button class="rl-button" style="width: 90px" aria-pressed="true" aria-label="Pressed"></button>',
  'menu button': '<button class="rl-burger" aria-label="Menu"></button>',
  tabs: '<div class="rl-tabs" style="width: 120px"><button aria-selected="true" aria-label="One"></button><button aria-label="Two"></button></div>',
  'segmented control': `<div class="rl-segments" style="width: 120px">${['One', 'Two', 'Three'].map(name => `<label><input type="radio" name="a" aria-label="${name}" ${name === 'Two' ? 'checked' : ''}></label>`).join('')}</div>`,
  'segmented control without a choice': '<div class="rl-segments" style="width: 90px"><label><input type="radio" name="b" aria-label="Four"></label></div>',
  field: '<input class="rl-control" style="width: 90px" aria-label="Field">',
  checkbox: '<input type="checkbox" class="rl-check" aria-label="Checkbox">',
  'radio button': '<input type="radio" class="rl-radio" aria-label="Radio">',
  switch: '<input type="checkbox" class="rl-switch" aria-label="Switch">',
  'theme switch': '<button class="rl-theme" aria-label="Theme"></button>',
  'round button': '<button class="rl-disc" style="--rl-size: 80px" aria-label="Round"></button>',
  avatar: '<span class="rl-avatar"></span>',
  alert: '<div class="rl-alert" style="width: 90px; height: 40px"></div>',
};
/** Browsers do not let a page stop movements inside these. */
const NATIVE = {
  slider: '<input type="range" class="rl-range" value="0" style="width: 90px" aria-label="Slider">',
  'progress bar': '<progress class="rl-progress" value="50" max="100" style="width: 90px" aria-label="Progress"></progress>',
  'file field': '<input type="file" class="rl-control" style="width: 160px" aria-label="File">',
  'colour field': '<input type="color" class="rl-control" value="#7f7f7f" style="width: 90px" aria-label="Colour">',
};
const sheet = (parts: Record<string, string>) => `<div style="display: flex; flex-wrap: wrap; gap: 30px; align-items: center">
  ${Object.entries(parts).map(([name, html]) => `<div data-part="${name}">${html}</div>`).join('')}</div>`;
const SIZE = { width: 620, height: 420 };
/** Marks are shaded by a gradient in the dark theme. Gradients cannot fade. */
const NO_SHADING = '<style>.rimlit * { --rl-dome: none !important; }</style>';

const areas = (page: Page) => page.locator('[data-part]').evaluateAll(elements => elements.map(element => {
  const { x, y, width, height } = element.firstElementChild!.getBoundingClientRect();
  return { name: (element as HTMLElement).dataset.part!, left: Math.round(x) - 6, top: Math.round(y) - 6, right: Math.round(x + width) + 6, bottom: Math.round(y + height) + 6 };
}));

const screen = async (page: Page) => raster(page, (await page.screenshot({ scale: 'css' })).toString('base64'));

type Raster = Awaited<ReturnType<typeof screen>>;
/** The parts that are brighter on the way than before and after it, compared with the page behind them. */
async function glow(page: Page, start: Raster, end: Raster, moments: { time: number; now: Raster }[]) {
  return page.evaluate(({ start, end, moments, parts }) => {
    /** How much brighter than the page behind it a pixel is. */
    const relief = ({ data, width }: ImageData, x: number, y: number) => data[(y * width + x) * 4 + 1]! - data[1]!;
    return parts.flatMap(({ name, left, top, right, bottom }) => {
      let [most, where] = [0, ''];
      for (const { time, now } of moments) {
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const more = relief(now, x, y) - Math.max(relief(start, x, y), relief(end, x, y));
            if (more > most) [most, where] = [more, `after ${time} ms, at ${x - left - 6}, ${y - top - 6}`];
          }
        }
      }
      return most > 8 ? [`${name}: ${most} brighter than at rest ${where}`] : [];
    });
  }, { start, end, moments, parts: await areas(page) });
}

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`nothing changes its colour at once (${before} to ${after})`, async ({ page }) => {
    const size = { width: 1000, height: 1520 };
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // An icon in the accent answers a press at once. Chromium smooths text and marks
    // in another way while they fade. With layers of their own, it does so from the start.
    // Without the script, which moves the knob of the theme switch.
    await mount(page, `${STATES}<div class="rl-well rl-muted">Both</div>`, { load: 'none', body: `data-theme="${before}"`, head: `${NO_SHADING}<style>
      .rl-ring { animation: none !important; }
      .rimlit > .rl-stack, .rl-choice > ::before { will-change: transform; }
      .rl-range, .rl-progress, [type="file"], [type="color"], [aria-pressed="true"] > .rl-icon { visibility: hidden; }</style>` });
    await page.waitForFunction(() => !document.getAnimations().some(animation => animation instanceof CSSTransition));
    const start = await screen(page);
    // Together, because the shortest movement only takes 45 ms.
    await page.locator('body').evaluate((body, theme) => {
      body.dataset.theme = theme;
      document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 0; });
    }, after);
    // The page stands still, so a part that changed at once stays wrong. Chromium may need another moment to stop.
    await expect.poll(async () => {
      const now = await screen(page);
      return page.evaluate(({ start, now }) => {
        const found = new Map<string, number>();
        for (let index = 0; index < now.data.length; index++) {
          const change = Math.abs(now.data[index]! - start.data[index]!);
          if (change <= 15) continue; // Smoothing can differ by 11. The finest line that changes at once differs by 28.
          const pixel = index >> 2;
          const element = document.elementFromPoint(pixel % now.width, Math.floor(pixel / now.width))!;
          const name = `${element.localName}.${element.getAttribute('class')} in .${element.parentElement?.getAttribute('class')}`;
          found.set(name, Math.max(found.get(name) ?? 0, change));
        }
        return [...found].map(([name, change]) => `${name}: ${change}`);
      }, { start, now });
    }).toEqual([]);
  });
}

/* Safari starts again in every frame if a part fades a colour that it inherits, and so it comes too late. */
test('every part starts to fade only once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // The fault only shows if several frames follow each other during a fade. Without a graphics card, WebKit can need a
  // second to draw one. This test only counts events, so the page stays invisible and nothing has to be drawn.
  await mount(page, `<div class="rl-card" style="padding: 8px"><h2 class="rl-heading">Heading</h2><p class="rl-muted">Text with a <a class="rl-link" href="#a">link</a></p>
    <div class="rl-well">Well</div><nav class="rl-nav"><span class="rl-brand">Brand</span></nav><div class="rl-alert">Alert</div><span class="rl-badge">Badge</span>
    <div class="rl-tabs"><button aria-selected="true">Tab</button></div><div class="rl-segments"><label><input type="radio" checked> Segment</label></div><label class="rl-entry"><span>Label</span><input value="Value"></label>
    <details class="rl-details"><summary>Summary</summary></details></div>`, { body: 'data-theme="light"', head: '<style>body { visibility: hidden; }</style>' });
  const change = (theme: string) => page.evaluate(async theme => {
    const count = new Map<string, number>();
    const ids = new Map<EventTarget, number>();
    const note = (event: TransitionEvent) => {
      const element = event.target as Element;
      if (!ids.has(element)) ids.set(element, ids.size);
      const part = `${element.localName}.${element.getAttribute('class')}${event.pseudoElement} (${ids.get(element)}): ${event.propertyName}`;
      count.set(part, (count.get(part) ?? 0) + 1);
    };
    document.addEventListener('transitionrun', note);
    document.body.dataset.theme = theme;
    let frames = 0;
    for (const start = performance.now(); performance.now() - start < 900; frames++) await new Promise(requestAnimationFrame);
    document.removeEventListener('transitionrun', note);
    return { frames, all: count.size, again: [...count].filter(([, times]) => times > 1).map(([part]) => part.replace(/ \(\d+\)/, '')) };
  }, theme);
  // A busy computer can stall for a moment. Then the change is repeated.
  let again = await change('dark');
  for (let attempt = 1; again.frames <= 8 && attempt < 15; attempt++) again = await change(attempt % 2 ? 'light' : 'dark');
  expect(again.frames, 'enough frames to show the fault').toBeGreaterThan(8);
  expect(again.all, 'something fades').toBeGreaterThan(12);
  expect([...new Set(again.again)]).toEqual([]);
});

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`no edge lights up while the theme changes (${before} to ${after})`, async ({ page }) => {
    await page.setViewportSize(SIZE);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, sheet(PARTS), { body: `data-theme="${before}"`, head: NO_SHADING });
    const start = await screen(page);
    await page.locator('body').evaluate((body, theme) => { body.dataset.theme = theme; }, after);
    const moments = [];
    for (const time of [20, 40, 60, 80, 110, 140, 170, 200, 230, 260, 300, 340]) {
      await freeze(page, time);
      moments.push({ time, now: await screen(page) });
    }
    await finish(page);
    const end = await screen(page);
    expect(await glow(page, start, end, moments)).toEqual([]);
  });
}

/* In real time. A part that is ahead of the page or behind it is brighter than at rest in one of the two directions. */
test('parts of native controls fade together with the page', async ({ page }) => {
  await page.setViewportSize(SIZE);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mount(page, sheet(NATIVE), { body: 'data-theme="light"', head: NO_SHADING });
  for (const theme of ['dark', 'light', 'dark', 'light']) {
    const start = await screen(page);
    const pictures: string[] = [];
    await page.locator('body').evaluate((body, value) => { body.dataset.theme = value; }, theme);
    for (const from = Date.now(); Date.now() - from < 450;) pictures.push((await page.screenshot({ scale: 'css' })).toString('base64'));
    await page.waitForTimeout(300);
    const moments = [];
    for (const [index, picture] of pictures.entries()) moments.push({ time: index, now: await raster(page, picture) });
    expect(await glow(page, start, await screen(page), moments), `to ${theme}`).toEqual([]);
  }
});

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`no surface runs ahead of the page while the browser is busy (${before} to ${after})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium shows pictures while a page is blocked.');
    await page.setViewportSize(SIZE);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, sheet(PARTS), { body: `data-theme="${before}"`, head: NO_SHADING });
    const surfaces = (await areas(page)).filter(({ name }) => !name.includes('of its own'));
    const pictures = await picturesWhileBusy(page, () => page.evaluate(theme => window.Rimlit.setTheme(document.body, theme), after));
    const drawn: { page: number; parts: number[] }[] = [];
    for (const picture of pictures) {
      drawn.push(await (await raster(page, picture)).evaluate(({ data, width }, areas) => ({
        page: data[1]!,
        parts: areas.map(({ left, right, top, bottom }) => data[(Math.round((top + bottom) / 2) * width + Math.round((left + right) / 2)) * 4 + 1]!),
      }), surfaces));
    }
    const [start, end] = [drawn[0]!, drawn.at(-1)!];
    expect(Math.abs(end.page - start.page), 'the page has changed').toBeGreaterThan(150);
    const ahead = surfaces.flatMap(({ name }, index) => {
      const lead = Math.max(...drawn.map(({ page: surface, parts }) =>
        Math.abs((parts[index]! - start.parts[index]!) / (end.parts[index]! - start.parts[index]!) - (surface - start.page) / (end.page - start.page))));
      return lead < .15 ? [] : [`${name}: ${Math.round(lead * 100)} % of its way apart from the page`];
    });
    expect(ahead).toEqual([]);
  });
}

/* The light line inside the upper edge has a shape of its own in each theme. */
for (const device of ['light', 'dark'] as const) {
  test(`every region has the light line of its theme (device set to ${device})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device, reducedMotion: 'reduce' });
    const card = (name: string) => `<div class="rl-card" data-name="${name}" style="width: 40px; height: 24px; padding: 0"></div>`;
    const region = (name: string, theme: string, inner = '') => `<div class="rimlit" ${theme && `data-theme="${theme}"`} style="padding: 14px">${card(name)}${inner}</div>`;
    await mount(page, region('device', '') + ['light', 'dark'].map(theme =>
      region(theme, theme, region(`nothing in ${theme}`, '') + region(`system in ${theme}`, 'system') + region(`light in ${theme}`, 'light') + region(`dark in ${theme}`, 'dark'))).join(''), { body: null });
    const found: Record<string, string> = {};
    for (const element of await page.locator('[data-name]').all()) {
      const box = await boxOf(element);
      const picture = await pixels(page, box);
      const [line, face] = [picture[20]!.g, picture[12 * box.width + 20]!.g];
      const theme = face > 128 ? 'light' : 'dark';
      found[(await element.getAttribute('data-name'))!] = line - face > 12 ? theme : `${theme} without its line`;
    }
    const inside = (theme: string) => ({ [theme]: theme, [`nothing in ${theme}`]: theme, [`system in ${theme}`]: device, [`light in ${theme}`]: 'light', [`dark in ${theme}`]: 'dark' });
    expect(found).toEqual({ device, ...inside('light'), ...inside('dark') });
  });
}
