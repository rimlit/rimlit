import { expect, test, type Page } from '@playwright/test';
import { mount } from '../fixtures/mount.js';
import { contrast, isolate, pixels, type Pixel } from '../fixtures/pixels.js';

/** Each mark with the middle of its coloured part, and how far from there its face is measured. */
const MARKS = {
  check: { html: '<input type="checkbox" class="rl-check" checked>', middle: [12, 12], step: [7, 7] },
  radio: { html: '<input type="radio" class="rl-radio" checked>', middle: [12, 12], step: [2, 2] },
  switch: { html: '<input type="checkbox" class="rl-switch" checked>', middle: [38, 15], step: [5, 5] },
  range: { html: '<input type="range" class="rl-range" value="50" style="width: 100px">', middle: [50, 13], step: [5, 5] },
  progress: { html: '<progress class="rl-progress" value="50" max="100" style="width: 100px"></progress>', middle: [25, 5], step: [0, 2] },
} as const;
const SWITCHED_OFF = { html: '<input type="checkbox" class="rl-switch">', middle: [16, 15], step: [5, 5] } as const;
type Mark = typeof MARKS[keyof typeof MARKS] | typeof SWITCHED_OFF;

/** The colour towards the light, in the middle, and away from the light. */
async function face(page: Page, { html, middle: [x, y], step: [across, down] }: Mark, body: string) {
  await mount(page, html, { body });
  const box = await isolate(page.locator('input, progress'));
  const picture = await pixels(page, box);
  const at = (left: number, top: number) => picture.find(pixel => pixel.x === left && pixel.y === top)!;
  return { lit: at(x - across, y - down), middle: at(x, y), shaded: at(x + across, y + down) };
}
const colour = ({ r, g, b }: Pixel) => [r, g, b];

test.describe('coloured marks', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const [name, mark] of Object.entries({ ...MARKS, 'switch that is off': SWITCHED_OFF })) {
    test(`in the dark theme, a ${name} is rounded: lighter towards the light`, async ({ page }) => {
      const { lit, shaded } = await face(page, mark, 'data-theme="dark"');
      expect(lit.g).toBeGreaterThan(shaded.g);
      expect(contrast(lit, shaded)).toBeGreaterThan(name === 'switch that is off' ? 1.08 : 1.15);
    });

    test(`in the light theme, a ${name} has an even face`, async ({ page }) => {
      const { lit, shaded } = await face(page, mark, 'data-theme="light"');
      expect(colour(lit)).toEqual(colour(shaded));
    });
  }

  for (const name of ['radio', 'switch', 'range', 'progress'] as const) {
    test(`the middle of a ${name} keeps the accent`, async ({ page }) => {
      const { middle } = await face(page, MARKS[name], 'data-theme="dark"');
      expect(contrast(middle, { r: 45, g: 175, b: 85 })).toBeLessThan(1.05);
    });
  }

  test('the shading follows --rl-depth', async ({ page }) => {
    const strength = async (depth: number) => {
      const { lit, shaded } = await face(page, MARKS.switch, `data-theme="dark" style="--rl-depth: ${depth}"`);
      return contrast(lit, shaded);
    };
    const [low, normal, high] = [await strength(.35), await strength(1), await strength(1.45)];
    expect(low).toBeLessThan(normal);
    expect(normal).toBeLessThan(high);
  });

  /* #8b5cf6 has the weakest white tick, #a26df6 a dark one close to the weakest. */
  for (const accent of ['#f15d38', '#fbb136', '#2daf55', '#489ce9', '#9f80eb', '#ea6294', '#8b5cf6', '#a26df6']) {
    test(`a tick is clear on every part of the shading (${accent})`, async ({ page }) => {
      await mount(page, MARKS.check.html, { body: `data-theme="dark" style="--rl-accent: ${accent}"`, head: '<style>.rl-check::before { visibility: hidden; }</style>' });
      const check = page.locator('.rl-check');
      const box = await isolate(check);
      const [r, g, b] = await check.evaluate(element => {
        const context = document.createElement('canvas').getContext('2d')!;
        context.fillStyle = getComputedStyle(element, '::before').borderBottomColor;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      }) as [number, number, number];
      const under = (await pixels(page, box)).filter(({ x, y }) => x > 5 && x < 19 && y > 5 && y < 19);
      expect(Math.min(...under.map(pixel => contrast(pixel, { r, g, b })))).toBeGreaterThanOrEqual(3);
    });
  }
});

test.describe('coloured marks are flat', () => {
  for (const [name, mark] of Object.entries({ ...MARKS, 'switch that is off': SWITCHED_OFF })) {
    test.describe('with more contrast', () => {
      test.use({ contextOptions: { contrast: 'more', reducedMotion: 'reduce' } });
      test(name, async ({ page }) => {
        const { lit, shaded } = await face(page, mark, 'data-theme="dark"');
        expect(contrast(lit, shaded)).toBeLessThan(1.04);
      });
    });
    test.describe('in forced colours', () => {
      test.skip(({ browserName }) => browserName === 'webkit', 'Safari has no forced colours mode.');
      test.use({ contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' }, colorScheme: 'dark' });
      test(name, async ({ page }) => {
        const { lit, shaded } = await face(page, mark, 'data-theme="dark"');
        expect(colour(lit)).toEqual(colour(shaded));
      });
    });
  }
});

test('the colour of a switch and a checkbox fades in, and does not jump', async ({ page }) => {
  /* In slow motion, with the thumb in place from the start. */
  await mount(page, `${SWITCHED_OFF.html}<input type="checkbox" class="rl-check">`, { body: 'data-theme="dark"', head: `<style>
    .rl-switch, .rl-check { position: fixed; top: 40px; left: 40px; transition: background-color 60s linear !important; }
    .rl-check { left: 140px; }
    .rl-switch::before { transition: background 60s linear !important; }</style>` });
  await page.locator('input').evaluateAll((inputs: HTMLInputElement[]) => inputs.forEach(input => input.click()));
  const [thumb, tile] = [(await pixels(page, { x: 78, y: 55, width: 1, height: 1 }))[0]!, (await pixels(page, { x: 146, y: 46, width: 1, height: 1 }))[0]!];
  expect(thumb.g, 'switch').toBeLessThan(120);
  expect(tile.g, 'checkbox').toBeLessThan(120);
});
