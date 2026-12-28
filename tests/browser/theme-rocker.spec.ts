import { expect, test, type Page } from '@playwright/test';
import { ICON, mount } from '../fixtures/mount.js';
import { boxOf, contrast, decode, pixels } from '../fixtures/pixels.js';

const ROCKER = `<div class="rl-theme-rocker" role="group" aria-label="Theme">
  <button type="button" data-rl-theme="light" aria-pressed="false" aria-label="Light">${ICON}</button>
  <button type="button" data-rl-theme="dark" aria-pressed="false" aria-label="Dark">${ICON}</button></div>`;
const SWITCH = '<button type="button" class="rl-theme" data-rl-theme aria-label="Dark mode"></button>';

const sun = (page: Page) => page.getByRole('button', { name: 'Light', exact: true });
const moon = (page: Page) => page.getByRole('button', { name: 'Dark', exact: true });
const themeOf = (page: Page) => page.locator('body').getAttribute('data-theme');

/** Which half is pressed. `level` means that the device decides. */
async function position(page: Page) {
  const pressed = [await sun(page).getAttribute('aria-pressed'), await moon(page).getAttribute('aria-pressed')].join();
  return { 'true,false': 'sun', 'false,true': 'moon', 'false,false': 'level' }[pressed] ?? pressed;
}

test.describe('the theme rocker', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const device of ['light', 'dark'] as const) {
    test.describe(`on a device set to ${device}`, () => {
      test.use({ colorScheme: device });

      for (const [before, half, theme, after] of [
        [null, 'sun', 'light', 'sun'], [null, 'moon', 'dark', 'moon'],
        ['light', 'sun', 'system', 'level'], ['light', 'moon', 'dark', 'moon'],
        ['dark', 'sun', 'light', 'sun'], ['dark', 'moon', 'system', 'level'],
      ] as const) {
        test(`pressing the ${half} with the theme ${before ?? 'not set'} gives ${theme}`, async ({ page }) => {
          for (const press of ['mouse', 'keyboard']) {
            await mount(page, ROCKER, { body: before ? `data-theme="${before}"` : '' });
            expect(await position(page), 'before').toBe({ light: 'sun', dark: 'moon' }[before!] ?? 'level');
            const button = half === 'sun' ? sun(page) : moon(page);
            if (press === 'mouse') await button.click();
            else await button.press('Space');
            expect(await themeOf(page), press).toBe(theme);
            expect(await position(page), press).toBe(after);
          }
        });
      }

      test('stays level when the device changes its theme', async ({ page }) => {
        await mount(page, ROCKER);
        await page.emulateMedia({ colorScheme: device === 'light' ? 'dark' : 'light' });
        expect(await position(page)).toBe('level');
        expect(await themeOf(page)).toBeNull();
      });
    });
  }

  test('rl-themechange reports the way back to the device setting', async ({ page }) => {
    await mount(page, ROCKER);
    await page.evaluate(() => {
      const seen: string[] = [];
      document.addEventListener('rl-themechange', event => seen.push(event.detail.theme));
      Object.assign(window, { seen });
    });
    for (const half of [sun, sun, moon, sun]) await half(page).click();
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['light', 'system', 'dark', 'light']);
  });

  test('is level in a region that only takes the theme around it', async ({ page }) => {
    await mount(page, `<section class="rimlit">${ROCKER}</section>`, { body: 'data-theme="dark"' });
    expect(await position(page)).toBe('level');
  });

  test('follows when the application changes the theme', async ({ page }) => {
    await mount(page, ROCKER);
    await page.evaluate(() => window.Rimlit.setTheme(document.body, 'dark'));
    expect(await position(page)).toBe('moon');
    await page.evaluate(() => { document.body.dataset.theme = 'light'; });
    await expect.poll(() => position(page)).toBe('sun');
    await page.evaluate(() => { delete document.body.dataset.theme; });
    await expect.poll(() => position(page)).toBe('level');
  });

  test('agrees with a theme switch in the same region', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await mount(page, SWITCH + ROCKER);
    const both = async () => `${await page.getByRole('switch').getAttribute('aria-checked')} ${await position(page)}`;
    expect(await both()).toBe('false level');
    await moon(page).click();
    expect(await both()).toBe('true moon');
    await page.getByRole('switch').click();
    expect(await both()).toBe('false sun');
    await sun(page).click();
    expect(await both()).toBe('false level');
    // Its halves are buttons with two states, not switches.
    await expect(page.locator('.rl-theme-rocker :is([role], [aria-checked])')).toHaveCount(0);
  });

  test('a half that is disabled does nothing', async ({ page }) => {
    await mount(page, ROCKER.replace('data-rl-theme="light"', '$& disabled').replace('data-rl-theme="dark"', '$& aria-disabled="true"'));
    for (const half of [sun, moon]) await half(page).click({ force: true });
    expect(await themeOf(page)).toBeNull();
  });
});

/* React writes `true` for an attribute without a value. */
test('a theme switch with another value still changes between light and dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mount(page, SWITCH.replace('data-rl-theme', 'data-rl-theme="true"'));
  for (const theme of ['dark', 'light', 'dark']) {
    await page.getByRole('switch').click();
    expect(await themeOf(page)).toBe(theme);
  }
});

/** A rocker that the script leaves alone, in a position of our choice. The icons are squares, so that their colour can be measured. */
const SQUARE = '<svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4Z" style="fill: currentColor"/></svg>';
const fixed = (pressed: 'sun' | 'moon' | 'level', attributes = '') => `<div class="rl-theme-rocker" role="group" aria-label="Theme" ${attributes}>
  <button type="button" aria-pressed="${pressed === 'sun'}" aria-label="Light">${SQUARE}</button>
  <button type="button" aria-pressed="${pressed === 'moon'}" aria-label="Dark">${SQUARE}</button></div>`;
const rocker = (page: Page) => page.locator('.rl-theme-rocker').first();
/** Where a rocker is on its way, from the angle of its left half: -1 with the sun pressed, 0 level, 1 with the moon pressed. */
const tipOf = (rocker: Element) => {
  const { m11, m13 } = new DOMMatrix(getComputedStyle(rocker.firstElementChild!).transform);
  return Math.round(((Math.atan2(-m13, m11) * 180 / Math.PI - 8) / 12) * 100) / 100 + 0;
};
const tip = (page: Page) => rocker(page).evaluate(tipOf);

/** The colours of both halves, below the icon and in its middle. */
async function halves(page: Page) {
  const box = await boxOf(rocker(page));
  const picture = await pixels(page, box);
  const at = (x: number, y: number) => picture[Math.round(box.height * y) * box.width + Math.round(box.width * x)]!;
  return { left: { plate: at(.26, .84), icon: at(.26, .5) }, right: { plate: at(.74, .84), icon: at(.74, .5) } };
}

test.describe('the look of the theme rocker', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, colorScheme: 'light' });

  test('has its size, also in a narrow toolbar and right to left, where the sun stays on the left', async ({ page }) => {
    for (const direction of ['ltr', 'rtl']) {
      await mount(page, `<div style="display: flex; width: 60px"><button class="rl-button">Save</button>${ROCKER}</div>`, { body: `dir="${direction}"` });
      const { width, height } = (await rocker(page).boundingBox())!;
      expect([width, height], direction).toEqual([88, 40]);
      expect((await sun(page).boundingBox())!.x, direction).toBeLessThan((await moon(page).boundingBox())!.x);
    }
  });

  test('is smaller in the compact size', async ({ page }) => {
    await mount(page, ROCKER, { compact: true });
    const { width, height } = (await rocker(page).boundingBox())!;
    expect(width).toBeCloseTo(70.4, 1);
    expect(height).toBeCloseTo(32, 1);
  });

  test('looks the same after a common CSS reset', async ({ page }) => {
    const picture = async (head: string) => {
      await mount(page, ROCKER, { head });
      return pixels(page, await boxOf(rocker(page)));
    };
    const plain = await picture('');
    expect(await picture('<style>*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; } button { font: inherit; background: none; border: 0; }</style>')).toEqual(plain);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`the pressed half is the darker one (${theme})`, async ({ page }) => {
      const difference = async (pressed: 'sun' | 'moon' | 'level') => {
        await mount(page, fixed(pressed), { body: `data-theme="${theme}"` });
        const { left, right } = await halves(page);
        return right.plate.g - left.plate.g;
      };
      const [withSun, level, withMoon] = [await difference('sun'), await difference('level'), await difference('moon')];
      expect(withSun, 'sun').toBeGreaterThan(12);
      expect(withMoon, 'moon').toBeLessThan(-12);
      expect(Math.abs(level), 'level').toBeLessThan(9);
    });

    test(`the icon of the theme that the device picked is stronger, with styles alone (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await mount(page, fixed('level'), { load: 'none' });
      const { left, right } = await halves(page);
      const [sunIcon, moonIcon] = [contrast(left.icon, left.plate), contrast(right.icon, right.plate)];
      const [picked, other] = theme === 'light' ? [sunIcon, moonIcon] : [moonIcon, sunIcon];
      expect(other).toBeGreaterThanOrEqual(3);
      expect(picked).toBeGreaterThan(other * 2);
    });

    test(`the icon of the pressed half has the accent (${theme})`, async ({ page }) => {
      await mount(page, fixed('sun'), { body: `data-theme="${theme}" style="--rl-accent: rgb(0, 90, 200)"` });
      const { left, right } = await halves(page);
      expect(left.icon).toMatchObject({ r: 0, g: 90, b: 200 });
      expect(Math.abs(right.icon.r - right.icon.b)).toBeLessThan(20);
    });
  }

  test('--rl-depth changes the shadows and not the tilt', async ({ page }) => {
    const look = async (depth: number) => {
      await mount(page, fixed('sun'), { body: `style="--rl-depth: ${depth}"` });
      return moon(page).evaluate(element => { const { boxShadow, transform } = getComputedStyle(element); return { boxShadow, transform }; });
    };
    const [low, high] = [await look(.35), await look(1.45)];
    expect(low.transform).toBe(high.transform);
    expect(low.transform).toContain('matrix3d');
    expect(low.boxShadow).not.toBe(high.boxShadow);
  });

  test('reacts while a half is held down, and tips over when the other one was pressed', async ({ page }) => {
    await mount(page, ROCKER, { body: 'data-theme="dark"' });
    expect(await tip(page)).toBe(1);
    await sun(page).hover();
    await page.mouse.down();
    await expect.poll(() => tip(page)).toBe(-1);
    expect(await themeOf(page), 'not chosen yet').toBe('dark');
    await page.mouse.up();
    expect(await themeOf(page)).toBe('light');
  });

  test('a half that is disabled does not react to being held down', async ({ page }) => {
    await mount(page, ROCKER.replace('data-rl-theme="light"', '$& disabled').replace('data-rl-theme="dark"', '$& aria-disabled="true"'));
    for (const half of [sun, moon]) {
      await half(page).hover({ force: true });
      await page.mouse.down();
      expect(await tip(page)).toBe(0);
      await page.mouse.up();
      await expect(half(page)).toHaveCSS('cursor', 'not-allowed');
      expect(Number(await half(page).evaluate(element => getComputedStyle(element).opacity))).toBeLessThan(.7);
    }
  });

  test('focus is visible on each half', async ({ page }) => {
    await mount(page, ROCKER);
    const box = await boxOf(rocker(page));
    const area = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
    const plain = await pixels(page, area);
    for (const half of [sun, moon]) {
      await half(page).focus();
      await page.keyboard.press('Shift'); // Tells the browser that the keyboard is in use.
      const focused = await pixels(page, area);
      const changed = focused.filter((pixel, index) => contrast(pixel, plain[index]!) >= 3);
      expect(changed.length, half.name).toBeGreaterThan(100);
    }
  });

  test('changes its position and its colours at once with reduced motion', async ({ page }) => {
    await mount(page, ROCKER);
    await moon(page).click();
    expect(await tip(page)).toBe(1);
    const moving = await page.locator('.rl-theme-rocker, .rl-theme-rocker *').evaluateAll(elements =>
      elements.flatMap(element => [null, '::before'].map(part => getComputedStyle(element, part).transitionDuration)).filter(duration => /[1-9]/.test(duration)));
    expect(moving).toEqual([]);
  });

  test('an icon marked rl-fill is filled only while its half is pressed', async ({ page }) => {
    await mount(page, ROCKER.replaceAll('class="rl-icon"', 'class="rl-icon rl-fill"'), { body: 'data-theme="light"' });
    await expect(moon(page).locator('svg')).toHaveCSS('fill', 'none');
    await expect(sun(page).locator('svg')).toHaveCSS('fill', await sun(page).evaluate(element => getComputedStyle(element).color));
    await sun(page).click();
    await expect(sun(page).locator('svg')).toHaveCSS('fill', 'none');
  });

  test('a half can be hidden', async ({ page }) => {
    await mount(page, ROCKER.replace('data-rl-theme="dark"', '$& hidden'));
    await expect(moon(page)).toHaveCount(0);
  });
});

test('the rocker is in its place at once when a page loads, and only moves when it is used', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mount(page, ROCKER, { load: 'none', body: 'data-theme="dark"' });
  expect(await tip(page), 'the page is already visible, but the script has not started').toBe(0);
  await page.evaluate(measure => {
    const script = document.createElement('script');
    script.src = '/dist/rimlit.global.js';
    script.onload = () => {
      const place = (0, eval)(`(${measure})`)(document.querySelector('.rl-theme-rocker')!);
      const running = document.getAnimations().filter(animation => animation.playState === 'running').length;
      document.body.dataset.start = `${place}, ${running} movements`;
    };
    document.body.append(script);
  }, String(tipOf));
  await expect(page.locator('body')).toHaveAttribute('data-start', '1, 0 movements');

  await moon(page).evaluate((button: HTMLElement) => {
    button.click();
    document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 100; });
  });
  expect(await tip(page), 'on its way').toBeGreaterThan(0);
  expect(await tip(page), 'on its way').toBeLessThan(1);
});

for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`the rocker fades as fast as the page fades (${before} to ${after})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, ROCKER, { body: `data-theme="${before}"`, head: '<style>.rl-icon { visibility: hidden; }</style>' });
    const box = await boxOf(rocker(page));
    // What is drawn, not what the browser reports. In WebKit, the two can differ during a movement.
    const drawn = async () => {
      const picture = await pixels(page, { x: box.x - 20, y: box.y, width: box.width + 20, height: box.height });
      return [[1, 33], [43, 33], [85, 33], [64, 1]].map(([x, y]) => picture[y! * (box.width + 20) + x!]!.g) as [number, number, number, number];
    };
    const start = await drawn();
    await (after === 'dark' ? moon : sun)(page).evaluate((button: HTMLElement) => button.click());
    const moments: [number, Awaited<ReturnType<typeof drawn>>][] = [];
    for (const time of [20, 60, 120, 200, 300]) {
      // Every movement stands still at the same moment, so that it can be measured.
      await page.evaluate(moment => document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = moment; }), time);
      moments.push([time, await drawn()]);
    }
    await page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
    const end = await drawn();
    for (const [time, values] of moments) {
      const [surface, ...parts] = values.map((value, index) => (value - start[index]!) / (end[index]! - start[index]!)) as [number, number, number, number];
      for (const [index, part] of parts.entries()) {
        expect(Math.abs(part - surface), `${['left half', 'right half', 'frame'][index]} after ${time} ms: ${part} of its way, page ${surface}`).toBeLessThan(.2);
      }
    }
  });
}

/*
 * White that is half transparent hardly shows on a light or a dark plate, but it glows on the mid-grey one in
 * between. So each line is compared with its plate, on the way and at rest.
 */
for (const [name, body, change] of [
  ['when the moon is pressed', 'data-theme="light"', 'dark'], ['when the sun is pressed', 'data-theme="dark"', 'light'],
  ['when the device turns dark', '', 'device'],
] as const) {
  test(`no edge lights up ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await mount(page, ROCKER, { body, head: '<style>.rl-icon { visibility: hidden; }</style>' });
    const box = await boxOf(rocker(page));
    /** How much brighter than the plate the brightest pixel of each edge is. */
    const edges = async () => {
      const picture = await pixels(page, box);
      const at = (x: number, y: number) => picture[y * box.width + x]!.g;
      const brightest = (points: [number, number][]) => Math.max(...points.map(([x, y]) => at(x, y)));
      const [left, right] = [at(23, 32), at(65, 32)];
      return {
        crease: brightest([[43, 32], [44, 32], [45, 32]]) - Math.max(left, right),
        top: brightest([1, 2, 3, 4, 5].flatMap(y => [[20, y], [68, y]] as [number, number][])) - Math.max(left, right),
      };
    };
    const before = await edges();
    if (change === 'device') await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
    else await (change === 'dark' ? moon : sun)(page).evaluate((button: HTMLElement) => button.click());
    const moments: [number, Awaited<ReturnType<typeof edges>>][] = [];
    for (const time of [40, 80, 120, 160, 200, 260, 320]) {
      await page.evaluate(moment => document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = moment; }), time);
      moments.push([time, await edges()]);
    }
    await page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
    const after = await edges();
    for (const [time, edge] of moments) {
      for (const part of ['crease', 'top'] as const) {
        expect(edge[part], `${part} after ${time} ms, at rest ${before[part]} and ${after[part]}`).toBeLessThanOrEqual(Math.max(before[part], after[part]) + 5);
      }
    }
  });
}

/*
 * Chrome fades a background colour on a thread of its own, and shadows and the page together with the scripts. On
 * a phone that is busy, the plates would be dark while their lines and the page are still light. So the page is
 * blocked here in the middle of the change, and every picture that still reaches the screen is measured.
 */
for (const [before, after] of [['light', 'dark'], ['dark', 'light']] as const) {
  test(`the plates do not run ahead of the page while the browser is busy (${before} to ${after})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium shows pictures while a page is blocked.');
    const size = { width: 160, height: 80 };
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await mount(page, ROCKER, { body: `data-theme="${before}"`, head: '<style>.rl-icon { visibility: hidden; }</style>' });
    const box = await boxOf(rocker(page));
    const pictures: string[] = [];
    const browser = await page.context().newCDPSession(page);
    browser.on('Page.screencastFrame', ({ data, sessionId }) => {
      if (data !== pictures.at(-1)) pictures.push(data);
      void browser.send('Page.screencastFrameAck', { sessionId });
    });
    await browser.send('Page.startScreencast', { format: 'png' });
    await expect.poll(() => pictures.length).toBeGreaterThan(0);
    await page.evaluate(() => document.addEventListener('rl-themechange', () => {
      let frames = 0;
      const block = () => {
        if (++frames < 4) return void requestAnimationFrame(block);
        for (const end = performance.now() + 250; performance.now() < end;);
        document.body.dataset.blocked = '';
      };
      requestAnimationFrame(block);
    }));
    // Held for a moment, as by a finger.
    await (after === 'dark' ? moon : sun)(page).hover();
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
    await expect(page.locator('body')).toHaveAttribute('data-blocked');
    await page.waitForFunction(() => document.getAnimations().length === 0);
    await page.waitForTimeout(100);
    await browser.send('Page.stopScreencast');

    const drawn = [];
    for (const picture of pictures) {
      const all = await decode(page, picture);
      const at = (x: number, y: number) => all[(box.y + y) * size.width + box.x + x]!.g;
      const [left, right] = [at(23, 32), at(65, 32)];
      drawn.push({ parts: { page: at(box.width + 30, 20), frame: at(44, 1), left, right }, crease: Math.max(at(43, 32), at(44, 32), at(45, 32)) - Math.max(left, right) });
    }
    const [start, end] = [drawn[0]!, drawn.at(-1)!];
    expect(Math.abs(end.parts.page - start.parts.page), 'the page has changed').toBeGreaterThan(150);
    expect(drawn.length, 'pictures of the change').toBeGreaterThan(8);
    for (const [index, { parts, crease }] of drawn.entries()) {
      const way = (part: keyof typeof parts) => (parts[part] - start.parts[part]) / (end.parts[part] - start.parts[part]);
      for (const part of ['frame', 'left', 'right'] as const) {
        expect(Math.abs(way(part) - way('page')), `${part} in picture ${index}: ${way(part)} of its way, page ${way('page')}`).toBeLessThan(.2);
      }
      expect(crease, `crease in picture ${index}`).toBeLessThanOrEqual(Math.max(start.crease, end.crease) + 5);
    }
  });
}
