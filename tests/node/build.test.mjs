import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { transform } from 'esbuild';
import { build } from '../../scripts/build.mjs';

// Somebody may be reading dist/ during a build: an open gallery, or a test run that somebody else started.
// These tests build into a folder of their own.
describe('a build', () => {
  let folder;
  before(async () => {
    folder = await mkdtemp(join(tmpdir(), 'rimlit-build-'));
    await build(folder);
  });
  after(() => rm(folder, { recursive: true, force: true }));

  /** When each file was last written. */
  async function times() {
    const entries = (await readdir(folder, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile());
    return Object.fromEntries(await Promise.all(entries.map(async ({ parentPath, name }) =>
      [name, (await stat(join(parentPath, name), { bigint: true })).mtimeNs])));
  }

  test('leaves files alone that are already right', async () => {
    const first = await times();
    assert.ok('rimlit.css' in first && 'Inter-Regular.woff2' in first && 'index.d.ts' in first);
    await build(folder);
    assert.deepEqual(await times(), first);
  });

  test('never takes a file away that it is about to replace', async () => {
    const css = join(folder, 'rimlit.css');
    const right = await readFile(css, 'utf8');
    await writeFile(css, 'old');
    let building = true;
    let looks = 0;
    let missing = 0;
    const reader = (async () => {
      for (; building; looks++) await access(css).catch(() => { missing++; });
    })();
    await build(folder);
    building = false;
    await reader;
    assert.ok(looks > 10, 'somebody looked during the build');
    assert.equal(missing, 0, `missing ${missing} of ${looks} times`);
    assert.equal(await readFile(css, 'utf8'), right);
  });

  test('removes files that no longer belong to it', async () => {
    const wanted = Object.keys(await times()).sort();
    await writeFile(join(folder, 'types/old.d.ts'), '');
    await build(folder);
    assert.deepEqual(Object.keys(await times()).sort(), wanted);
  });

  test('is as small as the README says', async () => {
    const readme = await readFile(new URL('../../README.md', import.meta.url), 'utf8');
    const [, css, js] = readme.match(/About ([\d.]+) KB of CSS and ([\d.]+) KB of JavaScript, minified and compressed/);
    for (const [file, loader, stated] of [['rimlit.css', 'css', css], ['rimlit.global.js', 'js', js]]) {
      const { code } = await transform(await readFile(join(folder, file), 'utf8'), { loader, minify: true });
      const size = gzipSync(code, { level: 9 }).length / 1000;
      assert.ok(Math.abs(size - stated) <= .3, `${file} is ${size.toFixed(1)} KB, not ${stated} KB`);
    }
  });
});
