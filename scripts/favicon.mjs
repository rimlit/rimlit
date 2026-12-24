import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

/*
 * Draws gallery/favicon.png from gallery/favicon.svg. Safari before version 26 shows no SVG icon.
 * Run `node scripts/favicon.mjs` after changing the SVG. A browser test compares the two files.
 */
const SIZE = 32;
const folder = new URL('../gallery/', import.meta.url);
const svg = await readFile(new URL('favicon.svg', folder), 'utf8');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, colorScheme: 'light' });
  await page.setContent(`<body style="margin: 0"><img width="${SIZE}" height="${SIZE}" style="display: block"
    src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
  await page.locator('img').evaluate(image => image.decode());
  await writeFile(new URL('favicon.png', folder), await page.screenshot({ omitBackground: true }));
} finally {
  await browser.close();
}
