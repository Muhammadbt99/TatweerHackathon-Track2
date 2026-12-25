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

// Ten addresses are not talk: the newspaper article behind the facts on js/why-page.js, opened when the visitor taps them, the picture in a link's preview (read by WhatsApp and the like, never by the app), our own evidence on GitHub (js/numbers-page.js), opened when the visitor taps it, the website of a shop that delivers (js/online-shops.js), opened when the visitor taps it, a WhatsApp link the visitor taps, a map link the visitor taps (Where to eat), Google Calendar opened on a computer when you
// press Add, the weather for Liwa on the cafe's board (Open-Meteo: no key, nothing about anyone is sent), and the app's own live address (the demo's QR code). Nothing is fetched from any of them.
test('the app only ever talks to its own files', () => {
  for (const f of files.filter(x => /\.(js|css|html)$/.test(x))) {
    const text = readFileSync(new URL(f, root), 'utf8').replaceAll('http://www.w3.org/2000/svg', '').replaceAll('https://wa.me/', '').replaceAll('https://www.instagram.com/', '').replaceAll('https://www.google.com/maps/search/', '').replaceAll('https://www.google.com/maps?cid=', '').replaceAll('https://www.google.com/maps/dir/', '').replaceAll('https://calendar.google.com/calendar/render', '').replaceAll('https://api.open-meteo.com/v1/forecast', '')
      .replaceAll("'https://track2.technebula.org/'", '').replaceAll('<meta property="og:image" content="https://track2.technebula.org/icons/share.jpg">', '').replaceAll("'https://aldhafrahoney.ae/'", '').replaceAll("'https://curlytales.com/middle-east/travel/etihad-rails-liwa-journeys-see-surge-in-bookings-ahead-of-the-weekend/'", '').replaceAll("'https://apps.apple.com/ae/app/id1455614366'", '').replaceAll("'https://en.aletihad.ae/news/uae/4710740/with-more-etihad-rail-services--tourists-and-businesses-set'", '').replaceAll("'https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/evidence/'", '');
    assert.ok(!/https?:\/\//.test(text), `${f} has a web address in it`);
    assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\beval\(/.test(text), `${f} puts text in as code`);
  }
});

// --- "Ready offline": the app asks sw.js, and sw.js checks its saved copy of every file ---
import vm from 'node:vm';
import { askSaved, savedWords } from '../js/offline.js';
import { WORDS, setLanguage } from '../js/words.js';

// Runs sw.js with a pretend cache holding `saved`. `online` files can still be fetched.
function worker(saved, online = []) {
  const listeners = {}, stored = new Set(saved);
  const cache = {
    match: async file => (stored.has(file) ? {} : undefined),
    add: async request => { if (!online.includes(request.url)) throw new Error('no signal'); stored.add(request.url); },
  };
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting() {} },
    caches: { open: async () => cache, keys: async () => [] },
    Request: class { constructor(url) { this.url = url; } },
    URL, setTimeout, Promise, location: { origin: 'http://localhost' },
  });
  // what the page gets back when it asks (copied out of the worker's own little world)
  const ask = () => new Promise((done, fail) => {
    const event = { data: { type: 'saved?' }, ports: [{ postMessage: m => done({ ...m }) }], waitUntil: p => p.catch(fail) };
    listeners.message(event);
  });
  return { ask, stored };
}

test('sw.js says nothing is missing only when every file is saved', async () => {
  assert.deepEqual(await worker(files.concat('./')).ask(), { missing: 0 });
  assert.deepEqual(await worker(files.filter(f => f !== 'js/ics.js').concat('./')).ask(), { missing: 1 });
  assert.deepEqual(await worker([]).ask(), { missing: files.length + 1 });
});

test('a file that failed on a bad signal gets one more try before sw.js answers', async () => {
  const w = worker(files.filter(f => f !== 'css/print.css').concat('./'), ['css/print.css']);
  assert.deepEqual(await w.ask(), { missing: 0 });
  assert.ok(w.stored.has('css/print.css'));
});

test('sw.js ignores other messages', () => {
  const listeners = {};
  vm.runInNewContext(source, { self: { addEventListener: (type, fn) => { listeners[type] = fn; } }, caches: {}, location: {} });
  let asked = false;
  listeners.message({ data: { type: 'hello' }, ports: [{ postMessage: () => { asked = true; } }], waitUntil: () => { asked = true; } });
  assert.equal(asked, false);
});

// A pretend service worker on the page side, answering through a real MessageChannel.
const fakeWorker = reply => ({
  ready: Promise.resolve({ active: { postMessage: (message, [port]) => {
    assert.equal(message.type, 'saved?');
    if (reply !== undefined) port.postMessage(reply);
  } } }),
});

test('the app only says "ready offline" when sw.js says nothing is missing', async () => {
  assert.equal(await askSaved(fakeWorker({ missing: 0 })), true);
  assert.equal(await askSaved(fakeWorker({ missing: 3 })), false);
  assert.equal(await askSaved(fakeWorker({ nonsense: true })), null);
  assert.equal(await askSaved(fakeWorker(undefined), 30), null, 'an old sw.js that never answers');
  assert.equal(await askSaved(undefined), null, 'no service worker at all');
});

test('the words: a warning when not saved, and silence when saved or when we cannot know', () => {
  setLanguage('en');
  assert.equal(savedWords(true), '');
  assert.equal(savedWords(false), WORDS.en.notAllSaved);
  assert.equal(savedWords(null), '');
});

// --- the rebrand: Liwa by Train became Qadimoon, so the old caches must go ---
test('sw.js keeps only its own new cache, and leaves other apps\' caches alone', async () => {
  const listeners = {}, names = ['liwa-by-train-2', 'liwa-by-train-3', 'qadimoon-1', 'qadimoon-3', 'qadimoon-4', 'someone-else-1'];
  let claimed = false;
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { listeners[type] = fn; }, clients: { claim: async () => { claimed = true; } } },
    caches: { keys: async () => [...names], delete: async n => names.splice(names.indexOf(n), 1) },
    location: {},
  });
  let done;
  listeners.activate({ waitUntil: p => { done = p; } });
  await done;
  assert.deepEqual(names, ['qadimoon-4', 'someone-else-1']);
  assert.match(source, /const CACHE = 'qadimoon-4'/);
  assert.ok(claimed);
});

// Asks sw.js for a file the way a page does. `network` answers a request, or never does.
function asker(network) {
  const listeners = {}, stored = new Map(), timers = [];
  const cache = { match: async key => stored.get(typeof key === 'string' ? key : key.url), put: async (key, value) => { stored.set(key, value); } };
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting() {} }, caches: { open: async () => cache },
    Request: class { constructor(url) { this.url = url; } }, Response: Object.assign(class {}, { error: () => 'failed' }),
    URL, Promise, Date, location: { origin: 'http://localhost', href: 'http://localhost/sw.js', toString: () => 'http://localhost/sw.js' },
    fetch: network, setTimeout: fn => timers.push(fn), clearTimeout() {},
  });
  const ask = path => { let answer; listeners.fetch({ request: { method: 'GET', mode: 'navigate', url: `http://localhost/${path}` }, respondWith: p => { answer = p; }, waitUntil() {} }); return answer; };
  return { ask, stored, timers, listeners };
}
const settle = () => new Promise(done => setImmediate(done));

test('one copy of each page is kept, whatever comes after the ? in its address', async () => {
  const w = asker(async () => { const r = { ok: true, clone: () => r }; return r; });
  await w.ask('food.html?lang=ar'); await w.ask('food.html?lang=en');
  assert.deepEqual([...w.stored.keys()], ['http://localhost/food.html']);
});

test('after one file was too slow, the next ones come straight from the phone', async () => {
  const w = asker(() => new Promise(() => {})); // a signal that carries nothing
  for (const f of ['a.js', 'b.js']) w.stored.set(`http://localhost/${f}`, f);
  const first = w.ask('a.js');
  await settle();
  assert.equal(w.timers.length, 1);
  w.timers[0](); // three seconds go by
  assert.equal(await first, 'a.js');
  assert.equal(await w.ask('b.js'), 'b.js');
  assert.equal(w.timers.length, 1); // it did not wait again
});

test('a file checked a moment ago comes straight from the phone, and a reload asks again', async () => {
  let asked = 0;
  const w = asker(async () => { asked++; const r = { ok: true, clone: () => r }; return r; });
  await w.ask('food.html'); await w.ask('food.html');
  assert.equal(asked, 1);
  let answer;
  w.listeners.fetch({ request: { method: 'GET', mode: 'navigate', cache: 'no-cache', url: 'http://localhost/food.html' }, respondWith: p => { answer = p; }, waitUntil() {} });
  await answer;
  assert.equal(asked, 2);
});

test('a page somebody may open next is fetched with every file it needs, and nothing from elsewhere', async () => {
  const files = { 'http://localhost/a.html': '<link rel="stylesheet" href="css/a.css"><script type="module" src="js/a.js"></script>',
    'http://localhost/js/a.js': "import { b } from './b.js';\nimport {\n  c,\n} from './c.js';", 'http://localhost/js/b.js': "export { a } from './a.js';", 'http://localhost/js/c.js': '', 'http://localhost/css/a.css': '' };
  const asked = [];
  const w = asker(async url => { asked.push(url); const r = { ok: url in files, clone: () => r, text: async () => files[url] }; return r; });
  let work;
  w.listeners.message({ data: { type: 'warm', pages: ['http://localhost/a.html', 'https://elsewhere.example/x.html', 'http://localhost/api/numbers'] }, ports: [], waitUntil: p => { work = p; } });
  await settle(); await settle();
  assert.deepEqual(asked.sort(), Object.keys(files).sort());
  w.timers.forEach(go => go()); await work;
});
