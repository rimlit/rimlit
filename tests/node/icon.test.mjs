import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => readFile(join(root, path), 'utf8');
const circles = text => [...text.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"\/>/g)].map(([, ...numbers]) => numbers.map(Number));

const pages = ['gallery/index.html', ...(await readdir(join(root, 'examples'))).map(name => `examples/${name}/index.html`)];

test('the icon is the letter r in Braille', async () => {
  const [one, two, three, five, ...rest] = circles(await read('gallery/favicon.svg'));
  assert.deepEqual(rest, []);
  const pitch = two[1] - one[1];
  // Dots 1, 2 and 3 are the left column from the top. Dot 5 is the middle of the right column.
  assert.deepEqual([one[0], two[0], three[0]], [one[0], one[0], one[0]]);
  assert.ok(Math.abs(three[1] - two[1] - pitch) < 1e-9 && pitch > 2 * one[2], 'three dots at equal distances that do not touch');
  assert.ok(Math.abs(five[0] - one[0] - pitch) < 1e-9, 'the columns are as far apart as the rows');
  assert.equal(five[1], two[1]);
});

test('the header of the gallery shows the same drawing as the icon', async () => {
  const brand = (await read('gallery/index.html')).match(/<a class="rl-brand"[\s\S]*?<\/a>/)[0];
  assert.deepEqual(circles(brand), circles(await read('gallery/favicon.svg')));
});

test('the status ring of the gallery shows the same drawing as the icon', async () => {
  const ring = (await read('gallery/index.html')).match(/<button[^>]*id="ring"[\s\S]*?<\/button>/)[0];
  assert.deepEqual(circles(ring), circles(await read('gallery/favicon.svg')));
});

test('the PNG icon is 32 pixels wide and high', async () => {
  const png = await readFile(join(root, 'gallery/favicon.png'));
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [32, 32]);
});

for (const page of pages) {
  // The pages also open without a server, so the icons are found from the folder of the page.
  test(`${page} links both icons with relative paths`, async () => {
    const links = [...(await read(page)).matchAll(/<link rel="icon" href="([^"]+)"/g)].map(([, href]) => href);
    assert.equal(links.length, 2);
    for (const href of links) {
      assert.doesNotMatch(href, /^(\/|[a-z]+:)/);
      await access(join(root, dirname(page), href));
    }
    assert.deepEqual(links.map(href => relative(root, join(root, dirname(page), href)).replaceAll('\\', '/')),
      ['gallery/favicon.png', 'gallery/favicon.svg']);
  });
}

test('the README shows the icon', async () => {
  const [, source] = (await read('README.md')).match(/<img src="([^"]+)"/);
  assert.equal(source, 'https://raw.githubusercontent.com/rimlit/rimlit/main/gallery/favicon.svg');
});
