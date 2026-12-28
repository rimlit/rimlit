import { expect, test, type Page } from '@playwright/test';
import { finish, freeze, picturesWhileBusy } from '../fixtures/fade.js';
import { mount } from '../fixtures/mount.js';
import { boxOf, decode, pixels } from '../fixtures/pixels.js';

/** Empty parts, so that no text is measured. */
const PARTS = {
  card: '<div class="rl-card" style="width: 90px; height: 60px; padding: 0"></div>',
  'card with a colour of its own': '<div class="rl-card" style="width: 90px; height: 60px; padding: 0; background: #7f7f7f"></div>',
  well: '<div class="rl-well" style="width: 90px; height: 60px; padding: 0"></div>',
  button: '<button class="rl-button" style="width: 90px" aria-label="Button"></button>',
  'pressed button': '<button class="rl-button" style="width: 90px" aria-pressed="true" aria-label="Pressed"></button>',
  'menu button': '<button class="rl-burger" aria-label="Menu"></button>',
  tabs: '<div class="rl-tabs" style="width: 120px"><button aria-selected="true" aria-label="One"></button><button aria-label="Two"></button></div>',
  field: '<input class="rl-control" style="width: 90px" aria-label="Field">',
  checkbox: '<input type="checkbox" class="rl-check" aria-label="Checkbox">',
  'radio button': '<input type="radio" class="rl-radio" aria-label="Radio">',
  switch: '<input type="checkbox" class="rl-switch" style="--rl-dome: none" aria-label="Switch">', // Its face is shaded by a gradient, which cannot fade.
  'theme switch': '<button class="rl-theme" aria-label="Theme"></button>',
  'round button': '<button class="rl-disc" style="--rl-size: 80px" aria-label="Round"></button>',
};
const SHEET = `<div style="display: flex; flex-wrap: wrap; gap: 30px; align-items: center">
  ${Object.entries(PARTS).map(([name, html]) => `<div data-part="${name}">${html}</div>`).join('')}</div>`;
const SIZE = { width: 620, height: 340 };

const areas = (page: Page) => page.locator('[data-part]').evaluateAll(elements => elements.map(element => {
  const { x, y, width, height } = element.firstElementChild!.getBoundingClientRect();
  return { name: (element as HTMLElement).dataset.part!, left: Math.round(x) - 6, top: Math.round(y) - 6, right: Math.round(x + width) + 6, bottom: Math.round(y + height) + 6 };
}));

/** How bright everything is, compared with the page behind it. */
async function relief(page: Page) {
  const picture = await decode(page, (await page.screenshot({ scale: 'css' })).toString('base64'));
  return picture.map(pixel => pixel.g - picture[0]!.g);
}

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`no edge lights up while the theme changes (${before} to ${after})`, async ({ page }) => {
    await page.setViewportSize(SIZE);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, SHEET, { body: `data-theme="${before}"` });
    const start = await relief(page);
    await page.locator('body').evaluate((body, theme) => { body.dataset.theme = theme; }, after);
    const moments: [number, number[]][] = [];
    for (const time of [40, 80, 120, 160, 200, 280]) {
      await freeze(page, time);
      moments.push([time, await relief(page)]);
    }
    await finish(page);
    const end = await relief(page);
    const bright: string[] = [];
    for (const { name, left, top, right, bottom } of await areas(page)) {
      let [most, when, where] = [0, 0, ''];
      for (const [time, now] of moments) {
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const pixel = y * SIZE.width + x;
            const more = now[pixel]! - Math.max(start[pixel]!, end[pixel]!);
            if (more > most) [most, when, where] = [more, time, `${x - left - 6}, ${y - top - 6}`];
          }
        }
      }
      if (most > 8) bright.push(`${name}: ${most} brighter than at rest after ${when} ms, at ${where}`);
    }
    expect(bright).toEqual([]);
  });
}

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`no surface runs ahead of the page while the browser is busy (${before} to ${after})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium shows pictures while a page is blocked.');
    await page.setViewportSize(SIZE);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, SHEET, { body: `data-theme="${before}"` });
    const surfaces = (await areas(page)).filter(({ name }) => !name.includes('of its own'));
    const pictures = await picturesWhileBusy(page, () => page.evaluate(theme => window.Rimlit.setTheme(document.body, theme), after));
    const drawn: { page: number; parts: number[] }[] = [];
    for (const picture of pictures) {
      const all = await decode(page, picture);
      const middle = ({ left, right, top, bottom }: typeof surfaces[number]) => all[Math.round((top + bottom) / 2) * SIZE.width + Math.round((left + right) / 2)]!.g;
      drawn.push({ page: all[0]!.g, parts: surfaces.map(middle) });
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
