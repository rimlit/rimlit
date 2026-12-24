import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

/*
 * Draws docs/images/gallery.png for the README: the gallery, half in the light and half in the dark theme.
 * Run `npm run build`, then `node scripts/picture.mjs`, when the look has changed.
 */
const size = { width: 1280, height: 1010 };
const folder = new URL('../docs/images/', import.meta.url);
const browser = await chromium.launch();
try {
  const [light, dark] = await Promise.all(['light', 'dark'].map(async colorScheme => {
    const page = await browser.newPage({ viewport: size, colorScheme, reducedMotion: 'reduce', deviceScaleFactor: 1.5 });
    await page.goto(new URL('../gallery/index.html', import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    return `data:image/png;base64,${(await page.screenshot()).toString('base64')}`;
  }));
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1.5 });
  await page.setContent(`<style>body { margin: 0 } img { position: absolute; width: 100% } img + img { clip-path: polygon(58% 0, 100% 0, 100% 100%, 42% 100%) }</style>
    <img src="${light}"><img src="${dark}">`);
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('gallery.png', folder), await page.screenshot());
} finally {
  await browser.close();
}
