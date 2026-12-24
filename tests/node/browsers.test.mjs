import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';

// The browsers of the test suite are new. These rules keep out what is known to fail in the oldest ones that Rimlit supports.
const folder = new URL('../../src/styles/', import.meta.url);
const styles = await Promise.all((await readdir(folder)).filter(name => name.endsWith('.css')).map(async name =>
  ({ name, css: (await readFile(new URL(name, folder), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '') })));

test('underlines are written in the long form, because Safari before version 26 ignores the short one', () => {
  const short = styles.flatMap(({ name, css }) => [...css.matchAll(/text-decoration:\s*([^;}]+)/g)].map(([, value]) => `${name}: ${value.trim()}`))
    .filter(rule => /\s\S/.test(rule.slice(rule.indexOf(':') + 2)));
  assert.deepEqual(short, []);
});

test('colours are only derived from registered ones, because Chrome 127 and Firefox 128 cannot derive any from light-dark()', () => {
  const all = styles.map(({ css }) => css).join('\n');
  const registered = new Set([...all.matchAll(/@property (--rl-[a-z-]+) \{ syntax: "<color>"/g)].map(([, name]) => name));
  const origins = [...all.matchAll(/\(\s*from\s+([^\s]+)/g)].map(([, origin]) => origin.replace(/^var\((.*)\)$/, '$1'));
  assert.ok(origins.length > 3);
  assert.deepEqual([...new Set(origins)].filter(origin => !registered.has(origin)), []);
});
