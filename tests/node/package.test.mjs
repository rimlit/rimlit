import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { publint } from 'publint';
import { formatMessage } from 'publint/utils';

const root = fileURLToPath(new URL('../../', import.meta.url));
const bin = path => join(root, 'node_modules', path);

const FILES = [
  'CHANGELOG.md',
  'LICENSE',
  'README.md',
  'dist/fonts/Inter-Regular.woff2',
  'dist/fonts/Inter-SemiBold.woff2',
  'dist/fonts/OFL.txt',
  'dist/rimlit.css',
  'dist/rimlit.global.js',
  'dist/rimlit.js',
  'dist/rimlit.no-font.css',
  'dist/types/burger.d.ts',
  'dist/types/css.d.ts',
  'dist/types/dialog.d.ts',
  'dist/types/global.d.ts',
  'dist/types/index.d.ts',
  'dist/types/instance.d.ts',
  'dist/types/regions.d.ts',
  'dist/types/tabs.d.ts',
  'dist/types/theme.d.ts',
  'dist/types/toast.d.ts',
  'package.json',
];

/** Runs a program and always resolves, so that a test can look at a failure too. */
const run = (file, args, cwd) => new Promise(resolve => {
  execFile(file, args, { cwd, maxBuffer: 2 ** 26 }, (error, stdout, stderr) => resolve({ code: error ? error.code ?? 1 : 0, stdout, stderr }));
});
// npm is a script, so it is started through Node. That works the same on every system, without a shell.
const npmCli = process.env.npm_execpath ?? join(process.execPath, '../node_modules/npm/bin/npm-cli.js');
const npm = (args, cwd) => run(process.execPath, [npmCli, ...args], cwd);

// The suite reads dist/ as built by `npm test`. It must not build itself, because the browser tests use the same folder.
describe('the package', { concurrency: true }, () => {
  let project;
  let tarball;
  let files;

  before(async () => {
    await access(join(root, 'dist/rimlit.js')).catch(() => { throw new Error('Run `npm run build` first.'); });
    project = await mkdtemp(join(tmpdir(), 'rimlit-package-'));
    const packed = await npm(['pack', '--json', '--ignore-scripts', '--pack-destination', project], root);
    assert.equal(packed.code, 0, packed.stderr);
    const output = JSON.parse(packed.stdout);
    const [report] = Array.isArray(output) ? output : Object.values(output);
    files = report.files.map(({ path }) => path).sort();
    tarball = join(project, (await readdir(project)).find(name => name.endsWith('.tgz')));

    await writeFile(join(project, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }));
    const installed = await npm(['install', tarball, '--offline', '--no-audit', '--no-fund'], project);
    assert.equal(installed.code, 0, installed.stderr);
  });
  after(() => rm(project, { recursive: true, force: true }));

  test('contains exactly the intended files', () => assert.deepEqual(files, [...FILES].sort()));

  test('installs nothing besides itself', async () => {
    const names = (await readdir(join(project, 'node_modules'))).filter(name => !name.startsWith('.'));
    assert.deepEqual(names, ['@rimlit']);
    assert.deepEqual(await readdir(join(project, 'node_modules/@rimlit')), ['ui']);
  });

  test('can be imported where there is no document', async () => {
    const { code, stdout, stderr } = await run(process.execPath,
      ['--input-type=module', '--eval', `import * as rimlit from '@rimlit/ui';
        rimlit.init();
        console.log(Object.keys(rimlit).sort().join());`], project);
    assert.equal(code, 0, stderr);
    assert.equal(stdout.trim(), 'init,notify,setTheme');
  });

  for (const [module, moduleResolution] of [['nodenext', 'nodenext'], ['esnext', 'bundler']]) {
    test(`has working types (${moduleResolution})`, async () => {
      const name = `types-${moduleResolution}`;
      await writeFile(join(project, `${name}.ts`), `import { init, notify, setTheme, type Theme } from '@rimlit/ui';
        import '@rimlit/ui/rimlit.css';
        import '@rimlit/ui/rimlit.no-font.css';
        const region = document.querySelector<HTMLElement>('.rimlit')!;
        const theme: Theme = 'system';
        init(); setTheme(region, theme); notify(region, 'Saved');
        // @ts-expect-error There is no such theme.
        setTheme(region, 'blue');`);
      await writeFile(join(project, `${name}.json`), JSON.stringify({
        compilerOptions: { module, moduleResolution, target: 'es2022', lib: ['es2022', 'dom'], strict: true, noEmit: true, types: [], noUncheckedSideEffectImports: true },
        files: [`${name}.ts`],
      }));
      const { code, stdout } = await run(process.execPath, [bin('typescript/bin/tsc'), '--project', `${name}.json`], project);
      assert.equal(code, 0, stdout);
    });
  }

  test('can be bundled with its styles and fonts', async () => {
    await writeFile(join(project, 'app.js'), `import '@rimlit/ui';\nimport '@rimlit/ui/rimlit.css';`);
    const { outputFiles, warnings } = await build({
      absWorkingDir: project, entryPoints: ['app.js'], bundle: true, write: false, outdir: 'out', format: 'esm',
      loader: { '.woff2': 'file' }, logLevel: 'silent',
    });
    assert.deepEqual(warnings, []);
    const text = extension => outputFiles.find(({ path }) => path.endsWith(extension)).text;
    assert.match(text('.js'), /data-rl-/, 'the import is kept although nothing is used from it');
    assert.match(text('.css'), /\.rl-button/);
    assert.equal(outputFiles.filter(({ path }) => path.endsWith('.woff2')).length, 2);
  });

  test('has no packaging mistakes (publint)', async () => {
    const pkgDir = join(project, 'node_modules/@rimlit/ui');
    const { messages } = await publint({ pkgDir, pack: false, strict: true });
    const pkg = JSON.parse(await readFile(join(pkgDir, 'package.json'), 'utf8'));
    assert.deepEqual(messages.map(message => formatMessage(message, pkg, { color: false })), []);
  });

  test('has types that match its files (are the types wrong)', async () => {
    const { code, stdout, stderr } = await run(process.execPath, [bin('@arethetypeswrong/cli/dist/index.js'), tarball,
      '--profile', 'esm-only', '--no-definitely-typed', '--no-color', '--no-emoji'], project);
    assert.equal(code, 0, stdout + stderr);
  });

  // npm refuses to publish a package that says so. Remove this test together with the setting, for the first release.
  test('is marked as private until its first release', async () => {
    assert.equal(JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).private, true);
  });
});
