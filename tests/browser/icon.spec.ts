import { expect, test, type Page } from '@playwright/test';
import { average, boxOf, pixels } from '../fixtures/pixels.js';

const PAGES = ['/gallery/index.html', '/examples/plain-html/index.html', '/examples/fieldbook/index.html'];
/** Where the gallery shows the icon: the name, the round part around the drawing, and the drawing. */
const PLACES = [
  ['brand', '.mast .brand-icon', '.mast .logo'],
  ['status ring', '#ring', '#ring .logo'],
] as const;

interface Dot { x: number; y: number; size: number }

/** The middle and the width of every dot of a drawing, on the screen. */
function dotsOf(page: Page, mark: string): Promise<Dot[]> {
  return page.locator(`${mark} circle`).evaluateAll(elements => elements.map(element => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2, size: width };
  }));
}

for (const [place, round, selector] of PLACES) {
  test(`the ${place} shows the letter r in Braille`, async ({ page }) => {
    await page.goto('/gallery/index.html');
    const dots = await dotsOf(page, selector);
    expect(dots).toHaveLength(4);
    const [one, two, three, five] = dots as [Dot, Dot, Dot, Dot];
    // Dots 1, 2 and 3 are the left column from the top. Dot 5 is the middle of the right column.
    expect(two.x).toBeCloseTo(one.x, 1);
    expect(three.x).toBeCloseTo(one.x, 1);
    expect(two.y - one.y).toBeGreaterThan(one.size);
    expect(three.y - two.y).toBeCloseTo(two.y - one.y, 1);
    expect(five.y).toBeCloseTo(two.y, 1);
    expect(five.x - two.x, 'the columns are as far apart as the rows').toBeCloseTo(two.y - one.y, 1);
  });

  test(`the ${place} shows the drawing where it looks centred`, async ({ page }) => {
    await page.goto('/gallery/index.html');
    // Braille is not mirrored, so the drawing stays where it is when the page runs from right to left.
    for (const direction of ['ltr', 'rtl']) {
      await page.evaluate(value => { document.documentElement.dir = value; }, direction);
      const { x, y, width, height } = (await page.locator(round).boundingBox())!;
      const middle = x + width / 2;
      const dots = await dotsOf(page, selector);
      const columns = dots.map(dot => dot.x);
      const box = (Math.min(...columns) + Math.max(...columns)) / 2;
      const weight = average(columns);
      // Three of the four dots are on the left. Centred by its box the drawing looks too far left,
      // and centred by its weight too far right. It sits between the two, nearer to its weight.
      expect(weight, direction).toBeLessThan(middle);
      expect(box, direction).toBeGreaterThan(middle);
      expect(middle - weight, direction).toBeLessThan(box - middle);
      expect(Math.abs(average(dots.map(dot => dot.y)) - (y + height / 2)), direction).toBeLessThan(.6);
    }
  });
}

for (const [place, round, selector] of PLACES) {
  test(`each dot of the ${place} is a dome, lit from the top left`, async ({ page }) => {
    await page.goto('/gallery/index.html');
    await page.locator(round).scrollIntoViewIfNeeded();
    const area = await boxOf(page.locator(round));
    const picture = await pixels(page, area);
    const light = (x: number, y: number) => {
      const { r, g, b } = picture.find(pixel => pixel.x === x - area.x && pixel.y === y - area.y)!;
      return r + g + b;
    };
    for (const dot of await dotsOf(page, selector)) {
      const [x, y] = [Math.round(dot.x), Math.round(dot.y)];
      // One pixel inside the dot towards the light, and one away from it.
      expect(light(x - 2, y - 2) - light(x + 1, y + 1)).toBeGreaterThan(24);
    }
  });

  test(`the dots of the ${place} are raised, and flat in forced colours`, async ({ page, browserName }) => {
    await page.goto('/gallery/index.html');
    const mark = page.locator(selector);
    const dot = mark.locator('circle').first();
    const accent = await mark.evaluate(element => getComputedStyle(element).color);
    await expect(mark).toHaveCSS('filter', /drop-shadow/);
    await expect(dot).toHaveCSS('fill', /url/);
    test.skip(browserName === 'webkit', 'WebKit has no forced colours.');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(mark).toHaveCSS('filter', 'none');
    await expect(dot).not.toHaveCSS('fill', /url/);
    // The dots take the colour that the system gives the text around them, not the accent.
    await expect(mark).not.toHaveCSS('color', accent);
    await expect(dot).not.toHaveCSS('fill', accent);
  });
}

test('the status ring shows the icon as the brand does, until it is verified', async ({ page }) => {
  await page.goto('/gallery/index.html');
  const mark = page.locator('#ring .logo');
  const colour = await page.locator('.mast .logo').evaluate(element => getComputedStyle(element).color);
  await expect(mark).toHaveCSS('color', colour);
  await expect(mark.locator('circle').first()).toHaveCSS('stroke', 'none');
  await page.locator('#ring').click();
  await expect(mark).toBeHidden();
  await expect(page.locator('#ring .rl-icon').last()).toBeVisible();
});

for (const path of PAGES) {
  test(`${path} finds its icon`, async ({ page }) => {
    await page.goto(path);
    const icons = await page.locator('link[rel="icon"]').evaluateAll(links => links.map(link => {
      const { href, type, sizes } = link as HTMLLinkElement;
      return { href, type, sizes: sizes.value };
    }));
    // The PNG comes first and names its size. Otherwise Chrome prefers it to the SVG.
    expect(icons.map(({ href, type, sizes }) => [new URL(href).pathname, type, sizes])).toEqual([
      ['/gallery/favicon.png', '', '32x32'],
      ['/gallery/favicon.svg', 'image/svg+xml', ''],
    ]);
    for (const { href } of icons) {
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
      expect(response.headers()['content-type'], href).toContain(href.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
    }
  });
}

test('the PNG icon shows what the SVG icon shows', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium drew the PNG. Other browsers smooth the edges differently.');
  await page.goto('/gallery/index.html');
  const worst = await page.evaluate(async () => {
    const pixels = async (source: string) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0, 32, 32);
      return context.getImageData(0, 0, 32, 32).data;
    };
    const [png, svg] = await Promise.all([pixels('favicon.png'), pixels('favicon.svg')]);
    let coverage = 0;
    let colour = 0;
    for (let index = 0; index < png.length; index += 4) {
      coverage = Math.max(coverage, Math.abs(png[index + 3]! - svg[index + 3]!));
      // The colour of a nearly transparent pixel is not reliable.
      if (png[index + 3]! > 200 && svg[index + 3]! > 200) {
        for (const channel of [0, 1, 2]) colour = Math.max(colour, Math.abs(png[index + channel]! - svg[index + channel]!));
      }
    }
    return { coverage, colour, dots: svg.filter((value, index) => index % 4 === 3 && value > 200).length };
  });
  expect(worst.dots, 'the SVG was drawn').toBeGreaterThan(60);
  // Edges may differ by a few steps between versions of the browser. A changed drawing differs by 255.
  expect(worst.coverage, 'run `node scripts/favicon.mjs` after changing favicon.svg').toBeLessThan(40);
  expect(worst.colour).toBeLessThan(6);
});
