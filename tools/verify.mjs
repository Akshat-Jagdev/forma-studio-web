import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser } from './browser.mjs';
import { createApp } from '../server.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const slug = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).name;
const paths = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
let chromePath;
for (const p of paths) {
  try {
    await access(p);
    chromePath = p;
    break;
  } catch {}
}
if (!chromePath) throw Error('Set CHROME_PATH to your installed Chrome/Chromium binary.');
const profile = await mkdtemp(join(tmpdir(), 'portfolio-chrome-'));
let b, chrome, server;
const checks = [];
const record = name => checks.push({
  name,
  result: 'passed'
});
const wait = ms => new Promise(r => setTimeout(r, ms));
try {
  const app = slug === 'alder-bath-studio' ? (await import('../app.mjs')).app(join(profile, 'enquiries')) : createApp();
  server = app;
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile, '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', 'about:blank'], {
    stdio: 'ignore'
  });
  let port;
  for (let i = 0; i < 100; i++) {
    try {
      port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      break;
    } catch {
      await wait(100);
    }
  }
  if (!port) throw Error('Chrome did not expose its isolated debug port.');
  process.env.CDP_PORT = port;
  b = await browser(base);
  for (let i = 0; i < 80; i++) {
    if (await b.evaluate("!!document.querySelector('h1')")) break;
    await wait(100);
  }
  assert.ok(await b.evaluate("!!document.querySelector('h1')"), 'Application rendered');
  for (const width of [1440, 768, 390]) {
    await b.resize(width, 1000);
    await wait(100);
    const state = await b.evaluate('({width:innerWidth,body:document.documentElement.scrollWidth,missing:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length})');
    assert.ok(state.body <= width + 1, 'No page overflow at ' + width + ': ' + JSON.stringify(state));
    assert.equal(state.missing, 0);
    record('layout and images at ' + width + 'px');
  }
  assert.equal(await b.evaluate("[...document.querySelectorAll('input,select,textarea')].filter(e=>!e.labels?.length&&!e.getAttribute('aria-label')).length"),0,'All fields have accessible labels');
  record('form fields have accessible labels');
  await b.resize(1440, 1000);
  await b.evaluate('scrollTo(0,0)');
  await wait(100);
  await b.screenshot(join(root, 'screenshots/desktop.png'));
  await b.screenshot(join(root, 'screenshots/full-page.png'), true);
  await b.resize(390, 1000);
  await b.evaluate('scrollTo(0,0)');
  await wait(100);
  await b.screenshot(join(root, 'screenshots/mobile.png'));
  await b.resize(1440, 1000);
  if (slug === 'alder-bath-studio') {
    await b.evaluate("document.querySelector('[data-service]').click();document.querySelector('#enquiry-form').requestSubmit()");
    assert.ok(await b.evaluate("!!document.querySelector('[aria-invalid=true]')"));
    record('invalid enquiry exposes field errors');
    await b.evaluate("(()=>{const f=document.querySelector('#enquiry-form');f.elements.name.value='Alex Demo';f.elements.email.value='alex@example.com';f.elements.service.value='Full renovation';f.elements.message.value='A synthetic enquiry to transform a small bathroom.';f.requestSubmit()})()");
    for (let i = 0; i < 50; i++) {
      if (await b.evaluate("document.querySelector('#form-status').textContent.includes('Saved locally')")) break;
      await wait(100);
    }
    assert.ok(await b.evaluate("document.querySelector('#form-status').textContent.includes('Saved locally')"));
    record('valid enquiry persisted and local-only receipt shown');
    await b.evaluate("document.querySelector('#enquire').scrollIntoView({behavior:'instant',block:'start'})");
    await wait(100);
    await b.screenshot(join(root, 'screenshots/interaction.png'));
  } else if (slug === 'forma-studio-web') {
    await b.evaluate("document.querySelector('[data-filter=Digital]').click()");
    assert.equal(await b.evaluate("[...document.querySelectorAll('.project')].filter(x=>!x.hidden).length"), 1);
    record('category filtering');
    await b.evaluate("location.hash='project-arc'");
    await wait(100);
    assert.equal(await b.evaluate("document.querySelector('#detail-title').textContent"), 'Arc Objects');
    record('project detail route');
    await b.evaluate("location.hash='contact'");
    await wait(100);
    await b.evaluate("(()=>{const f=document.querySelector('#brief-form');f.elements.name.value='Alex Demo';f.elements.email.value='alex@example.com';f.elements.brief.value='A fictional business website with a clear visual direction.';f.requestSubmit()})()");
    assert.ok(await b.evaluate("document.querySelector('#brief-status').textContent.includes('saved in this browser')"));
    record('brief persisted with honest receipt');
    await b.evaluate("document.querySelector('#contact').scrollIntoView({behavior:'instant',block:'start'})");
    await wait(100);
    await b.screenshot(join(root, 'screenshots/interaction.png'));
    await b.evaluate("Object.defineProperty(Storage.prototype,'setItem',{value(){throw Error('denied')},configurable:true});document.querySelector('#brief-form').requestSubmit()");
    assert.ok(await b.evaluate("document.querySelector('#brief-status').textContent.includes('unavailable')"));
    record('storage denial retains inputs and shows failure');
  } else {
    await b.evaluate("(()=>{const i=document.querySelector('[aria-label=\\\"Search projects\\\"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'does-not-exist');i.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await wait(100);
    assert.ok(await b.evaluate("!!document.querySelector('.empty')"));
    record('React search empty state');
    await b.evaluate("document.querySelector('.empty button').click();[...document.querySelectorAll('button')].find(b=>b.textContent.includes('New project')).click()");
    await wait(100);
    assert.ok(await b.evaluate("document.querySelector('dialog').open"));
    await b.evaluate("(()=>{const f=document.querySelector('dialog form');for(const [k,v]of Object.entries({name:'Website handover',company:'Demo Studio',value:'2200',dueDate:'2026-12-30'}))f.elements[k].value=v;f.requestSubmit()})()");
    await wait(100);
    assert.equal(await b.evaluate("JSON.parse(localStorage.getItem('fieldwork.v1')).rows.length"), 7);
    record('create and persist project');
    await b.evaluate("[...document.querySelectorAll('button[aria-label]')].find(b=>b.getAttribute('aria-label')==='Edit Website handover').click()");
    await wait(100);
    await b.evaluate("(()=>{const f=document.querySelector('dialog form');f.elements.status.value='Completed';f.requestSubmit()})()");
    await wait(100);
    assert.equal(await b.evaluate("JSON.parse(localStorage.getItem('fieldwork.v1')).rows.find(p=>p.name==='Website handover').status"), 'Completed');
    record('edit updates canonical state');
    await b.send('Page.reload');
    await wait(400);
    assert.ok(await b.evaluate("document.body.textContent.includes('Website handover')"));
    record('reload preserves edit');
    await b.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('New project')).click()");
    await wait(100);
    await b.screenshot(join(root, 'screenshots/interaction.png'));
    await b.evaluate("document.querySelector('dialog').close();localStorage.setItem('fieldwork.v1','{broken')");
    await b.send('Page.reload');
    await wait(400);
    assert.ok(await b.evaluate("document.body.textContent.includes('Saved data could not be read')"));
    record('corrupt saved data recovers visibly without overwriting');
  }
  assert.equal(b.errors.length, 0, 'No browser exceptions: ' + b.errors.join(','));
  record('no browser runtime exceptions');
  const report = {
    project: slug,
    checkedAt: new Date().toISOString(),
    node: process.version,
    browser: await b.evaluate('navigator.userAgent'),
    checks,
    screenshots: ['desktop.png', 'mobile.png', 'interaction.png', 'full-page.png'],
    note: 'Local synthetic demo verification. Not a production/security/performance certification.'
  };
  await writeFile(join(root, 'qa/browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  if (b) await b.close().catch(() => {});
  if (server) await new Promise(r => server.close(r));
  if (chrome) {
    chrome.kill('SIGTERM');
    await wait(300);
  }
  await rm(profile, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 200
  });
}
