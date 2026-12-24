import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const { name, version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `/*! ${name} ${version} | MIT License | Inter: SIL Open Font License 1.1 */`;

/** Browser versions Rimlit supports. A test compares them with README.md and CLAUDE.md. */
const target = ['chrome127', 'edge127', 'firefox128', 'safari17.5'];

/**
 * Writes the files that are new or different, and leaves the others alone. An open gallery or a running
 * test may be reading dist/ at any time. If a file were gone for a moment, a page would load without styles.
 */
async function write(files) {
  for (const { path, contents } of files) {
    const current = await readFile(path).catch(() => null);
    if (current?.equals(contents)) continue;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents);
  }
}

const shared = {
  absWorkingDir: root, bundle: true, target, logLevel: 'warning', charset: 'utf8',
  // esbuild would write every file again, also when `npm run dev` starts to watch.
  write: false,
  plugins: [{ name: 'write', setup: ({ onEnd }) => onEnd(({ outputFiles }) => write(outputFiles)) }],
};

export const options = [
  {
    ...shared,
    entryPoints: { rimlit: 'src/styles/rimlit.css', 'rimlit.no-font': 'src/styles/rimlit.no-font.css' },
    outdir: 'dist',
    loader: { '.woff2': 'file' },
    assetNames: 'fonts/[name]',
    banner: { css: banner },
  },
  {
    ...shared,
    entryPoints: { rimlit: 'src/scripts/index.ts' },
    outdir: 'dist',
    format: 'esm',
    banner: { js: banner },
  },
  {
    ...shared,
    entryPoints: { 'rimlit.global': 'src/scripts/global.ts' },
    outdir: 'dist',
    format: 'iife',
    banner: { js: banner },
  },
];

/** The type declarations, made in a temporary folder. TypeScript would write every file again, too. */
async function declarations(dist) {
  const folder = await mkdtemp(join(tmpdir(), 'rimlit-types-'));
  try {
    const tsc = join(root, 'node_modules/typescript/bin/tsc');
    execFileSync(process.execPath, [tsc, '--project', 'tsconfig.build.json', '--outDir', folder], { cwd: root, stdio: 'inherit' });
    return await Promise.all((await readdir(folder)).map(async file =>
      ({ path: join(dist, 'types', file), contents: await readFile(join(folder, file)) })));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

export async function build(dist = join(root, 'dist')) {
  const results = await Promise.all(options.map(option => esbuild.build({ ...option, outdir: dist })));
  const others = [
    { path: join(dist, 'fonts/OFL.txt'), contents: await readFile(join(root, 'src/fonts/OFL.txt')) },
    // Lets TypeScript accept `import '@rimlit/ui/rimlit.css'`.
    { path: join(dist, 'types/css.d.ts'), contents: Buffer.from('export {};\n') },
    ...await declarations(dist),
  ];
  await write(others);

  // What an earlier build made and this one did not.
  const made = new Set([...results.flatMap(({ outputFiles }) => outputFiles), ...others].map(({ path }) => relative(dist, path)));
  for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    if (entry.isFile() && !made.has(relative(dist, path))) await rm(path);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
