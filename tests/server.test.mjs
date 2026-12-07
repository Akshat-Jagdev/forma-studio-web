import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.mjs';
async function withServer(run) {
  const server = createApp();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try {
    await run('http://127.0.0.1:' + server.address().port);
  } finally {
    await new Promise(r => server.close(r));
  }
}
test('serves independent local assets and health endpoint', () => withServer(async base => {
  const r = await fetch(base);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<html lang="en">/);
  assert.equal((await fetch(base + '/style.css')).status, 200);
  assert.equal((await fetch(base + '/api/health')).status, 200);
}));
test('does not serve private files or unsupported methods', () => withServer(async base => {
  for (const path of ['/.env', '/package.json', '/.data/enquiries.jsonl', '/missing.svg', '/%2e%2e%2fLICENSE']) assert.equal((await fetch(base + path)).status, 404, path);
  assert.equal((await fetch(base, {
    method: 'POST'
  })).status, 405);
}));
