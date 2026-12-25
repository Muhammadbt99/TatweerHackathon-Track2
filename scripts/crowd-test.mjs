// A hall full of phones, on this computer:   node scripts/crowd-test.mjs            (all of it: about 15 minutes)
//                                            node scripts/crowd-test.mjs --quick    (150 phones, once: under a minute)
//                                            node scripts/crowd-test.mjs --csv evidence/crowd-test.csv
//
// 1. "Fill the train": 150, 300 and 600 phones open join.html and tap within 15 seconds, then ask how far the train is
//    every 2 to 3 seconds, as js/join.js does. A big screen asks about once a second, as js/stage.js does.
// 2. The real "I'm coming", for one cafe: the same crowds, from one shared address (the hall's Wi-Fi) and from an
//    address each (mobile data).
//
// It starts its own server, set up like the live one (--behind-proxy), with a visits file in a temporary folder.
// It never sends anything to another computer: see `local`.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(ROOT, file), 'utf8');
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const asked = process.argv.slice(2), quick = asked.includes('--quick'), csv = asked.includes('--csv') ? asked[asked.indexOf('--csv') + 1] : null;
const elsewhere = process.env.SITE ?? asked.find(a => /^\w+:\/\//.test(a));
if (elsewhere && !LOCAL.has(URL.canParse(elsewhere) ? new URL(elsewhere).hostname : '')) {
  console.error(`Not ${elsewhere}. This makes hundreds of visits, so it only ever runs against its own server on this computer.`);
  process.exit(2);
}

const SIZES = quick ? [150] : [150, 300, 600], TIMES = quick ? 1 : 3;
const JOIN_IN = 15000;
const PYTHON = process.env.PYTHON ?? (spawnSync('python3', ['--version']).status === 0 ? 'python3' : 'python');
const cap = (file, name) => Number(read(file).match(new RegExp(`^${name} = (\\d+)`, 'm'))[1]);
const CAPS = { address: cap('serve.py', 'FROM_ONE_ADDRESS'), train: cap('visits.py', 'MOST_A_TRAIN'), day: cap('visits.py', 'MOST_A_DAY') };

const wait = ms => new Promise(done => setTimeout(done, ms));
const hex = bytes => randomBytes(bytes).toString('hex');
const between = (low, high) => low + Math.random() * (high - low);

// ---------- one request, as a phone sends it: a line of its own, and 8 seconds of patience ----------
let port = 0;
const local = () => { if (!port) throw new Error('our own server is not running'); return { host: '127.0.0.1', port }; };
function ask(method, path, { body, headers = {}, patience = 8000 } = {}) {
  const began = performance.now(), data = body && JSON.stringify(body);
  return new Promise(done => {
    const end = (status, text = '') => done({ status, ms: performance.now() - began, json: () => JSON.parse(text) });
    const request = http.request({ ...local(), method, path: `/${path}`, agent: false, signal: AbortSignal.timeout(patience),
      headers: { 'Accept-Encoding': 'gzip', ...(data && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }), ...headers } }, answer => {
      let text = '';
      answer.on('data', part => { text += part; });
      answer.on('end', () => end(answer.statusCode, text));
      answer.on('error', () => end(0));
    });
    request.on('error', () => end(0)); // no answer in time, or no room
    request.end(data);
  });
}

let running = null; // stopped with Ctrl+C, our server goes too
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { running?.kill(); process.exit(1); });

async function serve(work) {
  const folder = mkdtempSync(join(os.tmpdir(), 'qadimoon-crowd-')), db = join(folder, 'visits.db');
  port = await new Promise(done => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port: free } = s.address(); s.close(() => done(free)); }); });
  const run = (...more) => [join(ROOT, 'serve.py'), String(port), '--db', db, ...more];
  const cafe = JSON.parse(read('data/places.json')).places.find(p => p.nearestStation === 'liwa').id;
  if (spawnSync(PYTHON, run('--owner-yes', cafe)).status !== 0) throw new Error('could not make a board');
  const server = spawn(PYTHON, run('--behind-proxy'), { stdio: 'ignore' });
  running = server;
  try {
    for (let i = 0; (await ask('GET', 'api/boards')).status !== 200; i++) { if (i > 100) throw new Error('our server did not start'); await wait(100); }
    return await work(cafe);
  } finally {
    const gone = new Promise(done => server.once('exit', done));
    server.kill();
    await gone;
    port = 0;
    rmSync(folder, { recursive: true, force: true });
  }
}

const at = (sorted, part) => Math.round(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * part) - 1)] ?? 0);
const spread = times => { const s = [...times].sort((a, b) => a - b); return { median: at(s, .5), p95: at(s, .95), slowest: at(s, 1) }; };

// ---------- 1. "Fill the train" ----------

// what join.html loads: its own list, the data files js/data.js reads for it, and the fonts
const PAGE = [...read('join.html').matchAll(/<link rel="(?:stylesheet|modulepreload)" href="([^"]+)"/g)].map(m => m[1])
  .concat(['stations', 'places', 'rides', 'drive-times'].map(n => `data/${n}.json`), 'fonts/lalezar.woff2', 'fonts/alexandria.woff2');
const TRIP = { place: 'example-cafe', date: '2026-12-26', train: 930 };

async function openPage(name) {
  const began = performance.now();
  let ok = (await ask('GET', `join.html?demo=1&live=1&room=${name}`, { patience: 30000 })).status === 200;
  const left = [...PAGE];
  await Promise.all(Array.from({ length: 6 }, async () => { // a browser asks for six at a time
    for (let file; (file = left.shift());) if ((await ask('GET', file, { patience: 30000 })).status !== 200) ok = false;
  }));
  return { ok, ms: performance.now() - began };
}

async function hall(phones) {
  const name = hex(8), key = { 'X-Board-Key': hex(8) }, screen = new Map(), polls = [], looks = [], began = performance.now();
  if ((await ask('POST', `api/rooms/${name}`, { body: TRIP, headers: key })).status !== 200) throw new Error('no room');
  let over = false;
  const watching = (async () => {
    while (!over) {
      const answer = await ask('GET', `api/rooms/${name}`, { headers: key, patience: 4000 });
      looks.push(answer.ms);
      if (answer.status === 200) for (const v of answer.json().visits) if (!screen.has(v.id)) screen.set(v.id, performance.now());
      await wait(900);
    }
  })();
  let sentReady = 0;
  const all = Array.from({ length: phones }, async () => {
    const id = hex(16), phone = { pageOk: false, refused: 0, noAnswer: 0, in: false };
    await wait(between(0, JOIN_IN - 3000));
    const page = await openPage(name);
    Object.assign(phone, { page: page.ms, pageOk: page.ok });
    await wait(between(500, 3000)); // read it, choose how many
    const tapped = performance.now();
    for (let tries = 1; tries <= 8; tries++) { // js/join.js: TRIES, LOST
      const { status } = await ask('PUT', `api/rooms/${name}/${id}`, { body: { place: TRIP.place, date: TRIP.date, people: 1 + Math.floor(Math.random() * 4), expected: 955, trainIn: TRIP.train, trainHome: 1160, demo: true } });
      if (status === 200) { phone.in = true; break; }
      if (status === 0) phone.noAnswer++; else phone.refused++;
      if (status && status !== 429) { phone.why = status; break; }
      if (phone.noAnswer >= 3) break;
      await wait(between(1000, 3000));
    }
    phone.tap = performance.now() - tapped;
    if (!phone.in) return phone;
    while (!over) {
      const answer = await ask('GET', `api/rooms/${name}/${id}`);
      polls.push(answer.ms);
      if (answer.status !== 200) phone.noAnswer++;
      else if (answer.json().step === 'ready') { phone.heard = performance.now() - sentReady; break; }
      await wait(between(2000, 3000));
    }
    phone.shown = (screen.get(createHash('sha256').update(id).digest('hex').slice(0, 32)) ?? NaN) - tapped;
    return phone;
  });
  await wait(JOIN_IN + 5000);
  const onScreen = screen.size, late = performance.now() - began;
  await ask('POST', `api/rooms/${name}/step`, { body: { step: 'left' }, headers: key });
  await wait(3000);
  sentReady = performance.now();
  await ask('POST', `api/rooms/${name}/step`, { body: { step: 'ready' }, headers: key });
  await Promise.race([Promise.all(all), wait(30000)]);
  over = true;
  const done = await Promise.all(all);
  await watching;
  const times = what => spread(done.map(p => p[what]).filter(Number.isFinite));
  return { phones, got_in: done.filter(p => p.in).length, on_screen_after_20s: onScreen, on_screen: screen.size, refused: done.reduce((n, p) => n + p.refused, 0),
    no_answer: done.reduce((n, p) => n + p.noAnswer, 0), pages_failed: done.filter(p => !p.pageOk).length, heard_ready: done.filter(p => p.heard).length,
    page: times('page'), tap: times('tap'), shown: times('shown'), ready: times('heard'), poll: spread(polls), look: spread(looks), seconds: Math.round(late / 1000) };
}

// ---------- 2. the real "I'm coming", for one cafe ----------

const TRAINS = [560, 780, 930, 1090]; // minutes: 09:20, 13:00, 15:30, 18:10
// a cafe's day ends at 4 in the morning in the UAE, which is midnight UTC
async function coming(cafe, phones, { shared, trains }) {
  const today = new Date().toISOString().slice(0, 10), answers = [];
  await Promise.all(Array.from({ length: phones }, async (_, n) => {
    await wait(between(0, JOIN_IN));
    const train = TRAINS[trains === 1 ? 2 : n % TRAINS.length];
    const address = shared ? '20.1.1.1' : `20.2.${n >> 8}.${n & 255}`; // Traefik writes who is asking here
    answers.push({ train, ...await ask('PUT', `api/visits/${hex(16)}`, { headers: { 'X-Real-Ip': address }, patience: 6000,
      body: { place: cafe, date: today, people: 2, expected: train + 25, trainIn: train, trainHome: 1160 + 60, demo: false } }) });
  }));
  const took = answers.filter(a => a.status === 200), full = answers.filter(a => a.status === 429).length;
  const onTrain = Math.max(...TRAINS.map(t => took.filter(a => a.train === t).length));
  // which cap was met: the answer to a phone is the same "busy" for all of them
  const why = !full ? '' : took.length >= CAPS.day ? `the cafe's day (${CAPS.day})` : shared && took.length >= CAPS.address ? `one address (${CAPS.address})` : onTrain >= CAPS.train ? `one train (${CAPS.train})` : 'another limit';
  return { phones, got_in: took.length, refused: full, why, no_answer: answers.length - took.length - full, tap: spread(answers.map(a => a.ms)) };
}

// ---------- all of it ----------

const rows = [];
const line = (part, run, r) => {
  const flat = { part, run, load: os.loadavg()[0].toFixed(1) };
  for (const [k, v] of Object.entries(r)) if (typeof v === 'object') for (const [s, ms] of Object.entries(v)) flat[`${k}_${s}_ms`] = ms; else flat[k] = v;
  rows.push(flat);
  console.log(JSON.stringify(flat));
};
const middle = (runs, by) => [...runs].sort((a, b) => by(a) - by(b))[Math.floor(runs.length / 2)];
const ms = s => `${s.median} / ${s.p95} / ${s.slowest}`;
const summary = [];

console.log(`${os.cpus().length} processors, load ${os.loadavg()[0].toFixed(1)} before we start. Phones and server share this computer.\n`);
for (const phones of SIZES) {
  const runs = [];
  for (let run = 1; run <= TIMES; run++) { const r = await serve(() => hall(phones)); runs.push(r); line('fill the train', run, r); }
  const r = middle(runs, x => x.tap.p95);
  summary.push(`Fill the train, ${phones}: ${r.got_in} got in, ${r.on_screen} on the big screen, ${r.refused} refused, ${r.no_answer} unanswered. Milliseconds, median / 95th / slowest: page ${ms(r.page)}, tap ${ms(r.tap)}, on the big screen ${ms(r.shown)}, heard "ready" ${ms(r.ready)}`);
}
for (const [part, how] of [['one address, one train', { shared: true, trains: 1 }], ['one address, four trains', { shared: true, trains: 4 }],
  ['an address each, one train', { shared: false, trains: 1 }], ['an address each, four trains', { shared: false, trains: 4 }]]) {
  for (const phones of SIZES) {
    const runs = [];
    for (let run = 1; run <= TIMES; run++) { const r = await serve(cafe => coming(cafe, phones, how)); runs.push(r); line(part, run, r); }
    const r = middle(runs, x => x.tap.p95);
    summary.push(`I'm coming, ${part}, ${phones}: ${r.got_in} got in, ${r.refused} refused${r.why && ` (${r.why})`}, ${r.no_answer} unanswered. Tap ${ms(r.tap)}`);
  }
}
if (csv) {
  const columns = [...new Set(rows.flatMap(Object.keys))], cell = v => (/[",]/.test(v ?? '') ? `"${String(v).replaceAll('"', '""')}"` : v ?? '');
  writeFileSync(csv, [columns, ...rows.map(r => columns.map(c => cell(r[c])))].map(r => r.join(',')).join('\n') + '\n');
}
console.log(`\nThe middle of ${TIMES} run${TIMES > 1 ? 's' : ''} (by the tap's 95th percentile):\n${summary.join('\n')}`);
