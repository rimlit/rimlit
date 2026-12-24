import assert from 'node:assert/strict';
import { request } from 'node:http';
import { after, before, test } from 'node:test';
import { serve } from '../../scripts/serve.mjs';

const port = 4199;
let server;
before(async () => { server = await serve(port); });
after(() => server.close());

/** Sends the path exactly as given, which `fetch` would clean up first. */
function status(path, host = `127.0.0.1:${port}`) {
  return new Promise((resolve, reject) => {
    request({ port, host: '127.0.0.1', path, headers: { host } }, response => {
      response.resume();
      resolve(response.statusCode);
    }).on('error', reject).end();
  });
}

/** The content type that the server gives for a path. */
function type(path) {
  return new Promise((resolve, reject) => {
    request({ port, host: '127.0.0.1', path, headers: { host: `127.0.0.1:${port}` } }, response => {
      response.resume();
      resolve(response.headers['content-type']);
    }).on('error', reject).end();
  });
}

test('serves the gallery', async () => {
  assert.equal(await status('/gallery/'), 200);
  assert.equal(await status('/gallery/index.html'), 200);
});

test('says what kind of picture an icon is', async () => {
  // A browser ignores an SVG icon that comes as anything else.
  assert.match(await type('/gallery/favicon.svg'), /^image\/svg\+xml/);
  assert.match(await type('/gallery/favicon.png'), /^image\/png/);
});

test('refuses other host names', async () => {
  assert.equal(await status('/gallery/', 'example.com'), 403);
});

test('serves nothing outside the public folders', async () => {
  for (const path of ['/package.json', '/.git/config', '/gallery/../package.json', '/gallery/%2e%2e/package.json',
    '/gallery/..%2f..%2fpackage.json', '/gallery/..%5cpackage.json', '/dist-other/file']) {
    assert.equal(await status(path), 404, path);
  }
});

test('survives malformed addresses', async () => {
  assert.equal(await status('/%'), 404);
  assert.equal(await status('//'), 404);
  assert.equal(await status('/gallery/'), 200);
});
