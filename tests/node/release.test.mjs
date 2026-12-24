import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('GitHub can only hand a version over for approval, and needs no stored token', async () => {
  const workflow = await read('.github/workflows/release.yml');
  assert.deepEqual(workflow.match(/npm (stage )?publish/g), ['npm stage publish']);
  assert.doesNotMatch(workflow, /secrets\.|_TOKEN: (?!\$\{\{ github\.token \}\})/);
});

test('only the job without our own code may identify itself to npm', async () => {
  const jobs = (await read('.github/workflows/release.yml')).split(/^ {2}(?=[a-z]+:$)/m).slice(1);
  const trusted = jobs.filter(job => job.includes('id-token: write'));
  assert.equal(trusted.length, 1);
  assert.doesNotMatch(trusted[0], /actions\/checkout|npm (ci|install|run|pack)/);
});

test('the release guide names the workflow and the repository that npm has to trust', async () => {
  const guide = await read('docs/releasing.md');
  const [, owner, repository] = JSON.parse(await read('package.json')).repository.url.match(/github\.com\/([^/]+)\/([^/]+)\.git$/);
  for (const [field, value] of [['Organization or user', owner], ['Repository', repository], ['Workflow filename', 'release.yml']]) {
    assert.ok(guide.includes(`| ${field} | \`${value}\` |`), field);
  }
});
