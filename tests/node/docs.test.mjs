import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { options } from '../../scripts/build.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => readFile(join(root, path), 'utf8');
const list = async (folder, extension) => (await readdir(join(root, folder))).filter(name => name.endsWith(extension)).map(name => `${folder}/${name}`);
const all = (text, pattern) => new Set([...text.matchAll(pattern)].map(([, name]) => name));

const documents = ['README.md', 'CLAUDE.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', ...await list('docs', '.md')];
const texts = Object.fromEntries(await Promise.all(documents.map(async path => [path, await read(path)])));
const styles = (await Promise.all((await list('src/styles', '.css')).map(read))).join('\n');
const scripts = (await Promise.all((await list('src/scripts', '.ts')).map(read))).join('\n');

const classes = all(styles, /\.(rl-[a-z-]+)/g);
const tokens = all(styles, /(--rl-[a-z-]+)/g);
const attributes = all(scripts, /(data-rl-[a-z]+)/g);

for (const [path, text] of Object.entries(texts)) {
  test(`${path} only names things that exist`, async () => {
    const known = new Set([...classes, ...all(styles, /@keyframes (rl-[a-z-]+)/g), ...all(styles, /container: (rl-[a-z-]+)/g), ...all(scripts, /'(rl-[a-z]+)'/g)]);
    const unknown = [
      ...[...all(text, /(?<![\w-])(rl-[a-z]+(?:-[a-z]+)*)/g)].filter(name => !known.has(name)),
      ...[...all(text, /(--rl-[a-z]+(?:-[a-z]+)*)/g)].filter(name => !tokens.has(name)),
      ...[...all(text, /(data-rl-[a-z]+)/g)].filter(name => !attributes.has(name)),
    ];
    const commands = Object.keys(JSON.parse(await read('package.json')).scripts);
    unknown.push(...[...all(text, /npm run ([a-z:]+)/g)].filter(name => !commands.includes(name)));
    const local = text.replaceAll('https://github.com/rimlit/rimlit/blob/main/', '');
    for (const link of all(local, /\]\((?!https?:|#|mailto:)([^)#]+)/g)) {
      await access(join(root, dirname(path), link)).catch(() => unknown.push(link));
    }
    assert.deepEqual(unknown, []);
  });
}

test('every class is documented', () => {
  const documented = texts['docs/components.md'];
  assert.deepEqual([...classes].filter(name => !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(documented)), []);
});

/** The parts in a piece of HTML: every class, with the type of a field, and whether a progress bar has a value. */
function parts(html) {
  return new Set([...html.matchAll(/<([a-z][a-z0-9]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>/g)].flatMap(([, tag, rest]) => {
    const attribute = Object.fromEntries([...rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value ?? '']));
    const kind = { input: `input ${attribute.type ?? 'text'} `, select: 'select ', textarea: 'textarea ', progress: 'value' in attribute ? 'progress ' : 'progress without a value ' }[tag] ?? '';
    return (attribute.class ?? '').split(/\s+/).filter(name => name.startsWith('rl-')).map(name => kind + name);
  }));
}

test('the gallery shows every part that the guide has an example of', async () => {
  const examples = [...texts['docs/components.md'].matchAll(/^```html\n(.*?)^```/gms)].map(([, html]) => html).join('');
  const [components] = (await read('gallery/index.html')).split('id="library"')[1].split('id="theme"');
  const shown = parts(components);
  assert.deepEqual([...parts(examples)].filter(part => !shown.has(part)), []);
});

test('every behaviour attribute is documented', () => {
  assert.deepEqual([...attributes].filter(name => !texts['docs/components.md'].includes(name)), []);
});

test('every token that projects may set is documented', async () => {
  const block = (await read('src/styles/tokens.css')).match(/\.rimlit \{([\s\S]*?)\/\* Distances/)[1];
  const settable = [...all(block, /(--rl-[a-z-]+):/g), '--rl-mark', '--rl-on-mark', '--rl-col', '--rl-padding', '--rl-size'];
  assert.deepEqual(settable.filter(name => !texts['docs/theming.md'].includes(`\`${name}\``)), []);
});

test('the documents promise the browsers that the build is made for', () => {
  const [chrome, edge, firefox, safari] = ['chrome', 'edge', 'firefox', 'safari'].map(name =>
    options[0].target.find(entry => entry.startsWith(name)).slice(name.length));
  assert.equal(chrome, edge);
  for (const path of ['README.md', 'CLAUDE.md']) {
    assert.ok(texts[path].includes(`Chrome and Edge ${chrome}, Firefox ${firefox}, Safari ${safari}`), path);
  }
});

test('the README only has full addresses, because npm shows it far away from the other files', () => {
  const prose = texts['README.md'].replace(/^```.*?^```/gms, '');
  assert.deepEqual([...all(prose, /(?:\]\(|(?:src|href)=")(?!https:)([^)"]+)/g)], []);
});

test('the changelog and the gallery name the version of the package', async () => {
  const { version } = JSON.parse(await read('package.json'));
  assert.match(texts['CHANGELOG.md'], new RegExp(`^## \\[${version.replaceAll('.', '\\.')}\\] - \\d{4}-\\d\\d-\\d\\d$`, 'm'));
  assert.ok((await read('gallery/index.html')).includes(`<span class="version">v${version}</span>`));
});
