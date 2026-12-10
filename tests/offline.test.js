// The app only works offline if sw.js saves every file. This catches one we forgot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('sw.js', root), 'utf8');
const files = [...source.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');

test('every file saved for offline really exists', () => {
  for (const f of files) assert.ok(existsSync(new URL(f, root)), f);
});

test('every file the app uses is saved for offline', () => {
  for (const [folder, ending] of [['js', '.js'], ['css', '.css'], ['data', '.json'], ['fonts', '.woff2']]) {
    for (const f of readdirSync(new URL(`${folder}/`, root)).filter(x => x.endsWith(ending))) {
      assert.ok(files.includes(`${folder}/${f}`), `${folder}/${f}`);
    }
  }
});

test('the app only ever talks to its own files', () => {
  for (const f of files.filter(x => /\.(js|css|html)$/.test(x))) {
    const text = readFileSync(new URL(f, root), 'utf8').replaceAll('http://www.w3.org/2000/svg', '').replaceAll('https://wa.me/', '');
    assert.ok(!/https?:\/\//.test(text), `${f} has a web address in it`);
    assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\beval\(/.test(text), `${f} puts text in as code`);
  }
});
