import * as esbuild from 'esbuild';
import { build, options } from './build.mjs';
import { serve } from './serve.mjs';

await build();
for (const option of options) await (await esbuild.context(option)).watch();

const port = Number(process.env.PORT ?? 4173);
await serve(port);
console.log(`Gallery: http://127.0.0.1:${port}/gallery/  (rebuilds on save, reload the page to see changes)`);
