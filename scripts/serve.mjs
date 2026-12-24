import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const served = /^\/(dist|gallery|examples)(\/|$)/;
const types = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};

async function findFile(url) {
  // Resolving against a base removes every `..`, so the check below sees the real path.
  const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname).replaceAll('\\', '/');
  if (!served.test(pathname) || pathname.split('/').some(part => part.startsWith('.'))) return null;
  const file = normalize(join(root, pathname));
  const target = (await stat(file)).isDirectory() ? join(file, 'index.html') : file;
  return (await stat(target)).isFile() ? target : null;
}

/** Serves the gallery, examples and build output to this computer only. For development and tests. */
export function serve(port) {
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const server = createServer(async (request, response) => {
    // Refusing other host names keeps a web page from reaching this server through its own domain.
    if (!hosts.has(request.headers.host ?? '')) return void response.writeHead(403).end('Forbidden');
    const file = await findFile(request.url ?? '/').catch(() => null);
    if (!file) return void response.writeHead(404).end('Not found');
    response.writeHead(200, {
      'content-type': `${types[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`,
      'cache-control': 'no-store',
    });
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  await serve(port);
  console.log(`http://127.0.0.1:${port}/gallery/`);
}
