import { expect, test, type Page } from '@playwright/test';
import { mount } from '../fixtures/mount.js';
import { boxOf, contrast, pixels, type Pixel } from '../fixtures/pixels.js';

const WHITE = { r: 255, g: 255, b: 255 };
const INK = { r: 40, g: 23, b: 19 };
const SAVE = '<button class="rl-button rl-primary">Save</button>';
const BAR = '<progress class="rl-progress" aria-label="Bar" value="50" max="100" style="width: 200px"></progress>';

/** Any CSS colour as the browser paints it. */
const painted = (page: Page, selector: string, property: string, pseudo?: string) => page.locator(selector).first().evaluate((element, [name, part]) => {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  canvas.fillStyle = getComputedStyle(element, part).getPropertyValue(name!);
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
  return { r: r!, g: g!, b: b! };
}, [property, pseudo]);

/** The filled half of the bar, from its upper to its lower edge. */
async function barColumn(page: Page): Promise<Pixel[]> {
  const box = await boxOf(page.getByLabel('Bar'));
  return pixels(page, { x: box.x + 50, y: box.y, width: 1, height: box.height });
}

for (const [theme, accent, text] of [['light', 'rgb(29, 127, 59)', 'rgb(255, 255, 255)'], ['dark', 'rgb(45, 175, 85)', 'rgb(40, 23, 19)']] as const) {
  test(`the default accent is Fern, with readable text (${theme})`, async ({ page }) => {
    await mount(page, SAVE, { body: `data-theme="${theme}"` });
    await expect(page.locator('button')).toHaveCSS('background-color', accent);
    expect(`rgb(${Object.values(await painted(page, 'button', 'color')).join(', ')})`).toBe(text);
  });

  test(`text on any accent is white or dark, whichever is easier to read (${theme})`, async ({ page }) => {
    const accents = ['#60aeff', '#ffd21f', '#00ff00', '#ffffff', '#000000', '#3b3fb6', '#8b5cf6', '#16a34a', '#dc2626', '#0891b2', '#777777'];
    await mount(page, accents.map((accent, index) => `<div id="a${index}" style="--rl-accent: ${accent}">${SAVE}</div>`).join(''), { body: `data-theme="${theme}"` });
    for (const [index, accent] of accents.entries()) {
      const surface = await painted(page, `#a${index} button`, 'background-color');
      const reached = contrast(await painted(page, `#a${index} button`, 'color'), surface);
      expect(reached, accent).toBeGreaterThan(Math.max(contrast(WHITE, surface), contrast(INK, surface)) - .15);
    }
  });

  test(`text and ticks are never a mixture of white and dark (${theme})`, async ({ page }) => {
    // The first four lie right where white turns into dark. The others are popular colours close to it.
    const accents = ['#378b59', '#097dde', '#ca3bcb', '#f51322', '#8b5cf6', '#6366f1', '#1877f2', '#7b7b7b', '#0284c7', '#a855f7', '#828282'];
    await mount(page, accents.map((accent, index) => `<div id="a${index}" style="--rl-accent: ${accent}">${SAVE}
      <input type="checkbox" class="rl-check" aria-label="Tick" checked></div>`).join(''), { body: `data-theme="${theme}"` });
    for (const [index, accent] of accents.entries()) {
      const surface = await painted(page, `#a${index} button`, 'background-color');
      const text = await painted(page, `#a${index} button`, 'color');
      const tick = await painted(page, `#a${index} input`, 'border-bottom-color', '::before');
      const white = text.r === 255;
      expect(white || text.r <= INK.r, `${accent} has text in ${Object.values(text)}`).toBe(true);
      // White on a medium colour stays a little below 4.5. See docs/accessibility.md.
      expect(contrast(text, surface), `text on ${accent}`).toBeGreaterThanOrEqual(white ? 4.19 : 4.5);
      expect(tick, `tick on ${accent}`).toEqual(text);
    }
  });

  test(`the accents of the gallery are readable and visible (${theme})`, async ({ page }) => {
    // On a busy computer that draws few frames, a transition stays at the old colour for seconds.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/gallery/index.html');
    await page.getByRole('tab', { name: 'Theme' }).click();
    await page.evaluate(name => { document.body.dataset.theme = name; document.body.style.transition = 'none'; }, theme);
    const choices = page.locator('input[name="accent"]');
    await expect(choices).toHaveCount(6);
    const surface = theme === 'light' ? { r: 231, g: 229, b: 225 } : { r: 27, g: 28, b: 33 };
    for (const choice of await choices.all()) {
      await choice.check();
      const name = (await choice.getAttribute('aria-label'))!;
      const accent = await painted(page, `input[aria-label="${name}"]`, 'background-color');
      await expect.poll(() => painted(page, '#theme .rl-primary', 'background-color'), name).toEqual(accent);
      expect(contrast(await painted(page, '#theme .rl-primary', 'color'), accent), `text on ${name}`).toBeGreaterThanOrEqual(4.5);
      // Bright amber is the known exception. See docs/accessibility.md.
      if (name !== 'Amber' || theme === 'dark') expect(contrast(accent, surface), name).toBeGreaterThanOrEqual(3);
    }
  });
}

for (const [theme, error] of [['light', { r: 190, g: 36, b: 31 }], ['dark', { r: 247, g: 101, b: 94 }]] as const) {
  test(`errors are red, and readable on both surfaces (${theme})`, async ({ page }) => {
    await mount(page, `<input class="rl-control" aria-label="Code" aria-invalid="true"><div class="rl-card"></div>
      <div class="rl-alert"><span class="rl-error">Enter all six digits.</span></div>`, { body: `data-theme="${theme}"` });
    expect(await painted(page, '.rl-error', 'color')).toEqual(error);
    expect(await painted(page, '.rl-control', 'border-top-color')).toEqual(error);
    for (const surface of ['.rl-card', '.rl-alert']) {
      expect(contrast(error, await painted(page, surface, 'background-color')), surface).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('a text colour chosen by the project is used', async ({ page }) => {
  await mount(page, `<div style="--rl-accent: #ffd21f; --rl-on-accent: rgb(0, 0, 200)">${SAVE}</div>`);
  await expect(page.locator('button')).toHaveCSS('color', 'rgb(0, 0, 200)');
});

test('marks have a soft, deeper lower edge: bright ones on the light surface, all on the dark one', async ({ page }) => {
  const depth = async (theme: string, accent: string) => {
    await mount(page, BAR, { body: `data-theme="${theme}" style="--rl-accent: ${accent}"` });
    const column = (await barColumn(page)).slice(2, -1);
    return contrast(column[2]!, column.at(-1)!);
  };
  expect(await depth('light', '#fba307'), 'amber').toBeGreaterThan(1.25);
  expect(await depth('light', '#1d7f3b'), 'fern').toBeLessThan(1.05);
  expect(await depth('dark', '#fbb136'), 'amber in the dark theme').toBeGreaterThan(1.25);
  expect(await depth('dark', '#2daf55'), 'fern in the dark theme').toBeGreaterThan(1.25);
});

test('the edge of the primary button takes its tint from the accent', async ({ page }) => {
  await mount(page, `<div style="--rl-accent: rgb(0, 90, 200)">${SAVE}</div>`);
  const box = await boxOf(page.locator('button'));
  const lower = await pixels(page, { x: box.x + Math.round(box.width / 2), y: box.y + box.height - 3, width: 1, height: 2 });
  for (const { r } of lower) expect(r).toBeLessThan(10);
});
