// The demo's way of sending, tested with two pretend pages. (The server's way is tested in test_server.py.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { demoPost } from '../js/post-demo.js';

const good = { ...JSON.parse(readFileSync(new URL('fixtures/visits.json', import.meta.url), 'utf8')).good, demo: true };

// A browser tells every page except the one that spoke. So does this.
function pages() {
  const all = [];
  return () => {
    const page = { postMessage: data => { for (const p of all) if (p !== page) queueMicrotask(() => p.onmessage?.({ data: structuredClone(data) })); } };
    all.push(page);
    return page;
  };
}

function together() {
  const page = pages();
  const phone = demoPost(page(), 30), cafe = demoPost(page(), 30);
  const seen = [];
  const open = () => cafe.watch({ show: visits => seen.push(visits), clock: ms => seen.push(ms) });
  return { phone, cafe, seen, open, page };
}

test('a visit appears on the board, a change replaces it, a cancel removes it', async () => {
  const { phone, seen, open } = together();
  open();
  await phone.send(good);
  assert.deepEqual(seen.at(-1).map(v => [v.people, v.expected, v.came]), [[4, 955, false]]);
  await phone.send({ ...good, expected: 970 });
  assert.deepEqual(seen.at(-1).map(v => v.expected), [970]);
  await phone.send({ ...good, id: 'f'.repeat(32) });
  assert.equal(seen.at(-1).length, 2);
  await phone.cancel(good);
  assert.deepEqual(seen.at(-1).map(v => v.id), ['f'.repeat(32)]);
});

test('with no board open, the phone is told that nobody got it', async () => {
  const { phone } = together();
  await assert.rejects(phone.send(good), { why: 'nobody' });
  await assert.rejects(phone.cancel(good), { why: 'nobody' });
});

test('pressing send twice still makes one line on the board', async () => {
  const { phone, seen, open } = together();
  open();
  await Promise.all([phone.send(good), phone.send(good)].map(p => p.catch(() => {})));
  assert.equal(seen.at(-1).length, 1);
});

test('a board that opens late hears about visits already sent, and the time', async () => {
  const { phone, seen, open, page } = together();
  open();
  await phone.send(good);
  phone.keepTime(() => 12345);
  const late = [];
  demoPost(page()).watch({ show: v => late.push(v), clock: ms => late.push(ms) });
  await pause(5);
  assert.ok(late.includes(12345));
  assert.equal(late.at(-1).length, 1);
  assert.ok(seen.length);
});

test('once they came, the visit cannot be changed or cancelled, but a mistaken tap can be undone', async () => {
  const { phone, cafe, seen, open } = together();
  open();
  await phone.send(good);
  await cafe.mark(good.id, true);
  assert.equal(seen.at(-1)[0].came, true);
  await assert.rejects(phone.cancel(good), { why: 'came' });
  await cafe.mark(good.id, false);
  await phone.cancel(good);
  assert.deepEqual(seen.at(-1), []);
});

test('the phone hears when the cafe marks them here, and when it is undone', async () => {
  const { phone, cafe, open } = together();
  open();
  const heard = [];
  phone.follow(({ id, came }) => heard.push([id, came]));
  await phone.send(good);
  await cafe.mark(good.id, true);
  await pause(5);
  assert.deepEqual(heard, [[good.id, true]]);
  await cafe.mark(good.id, false);
  await pause(5);
  assert.deepEqual(heard, [[good.id, true], [good.id, false]]);
});

test('the demo refuses a real visit, and anything strange', async () => {
  const { phone, seen, open } = together();
  open();
  for (const visit of [{ ...good, demo: false }, { ...good, people: 99 }, { ...good, name: 'x' }]) await assert.rejects(phone.send(visit), { why: 'nobody' });
  assert.deepEqual(seen.at(-1), []);
});

test('start again empties the board', async () => {
  const { phone, seen, open, page } = together();
  open();
  await phone.send(good);
  page().postMessage({ type: 'reset' });
  await pause(5);
  assert.deepEqual(seen.at(-1), []);
});

test('the demo board keeps the minute they came, so it can show who came on time', async () => {
  const { phone, cafe, seen, open } = together();
  open();
  await phone.send(good);
  await cafe.mark(good.id, true, 965);
  assert.deepEqual([seen.at(-1)[0].came, seen.at(-1)[0].cameAt], [true, 965]);
  await cafe.mark(good.id, false, 970);
  assert.deepEqual([seen.at(-1)[0].came, seen.at(-1)[0].cameAt], [false, null]);
});

test('the owner says Closed today: a phone already open hears it, and a phone that opens later asks', async () => {
  const page = pages();
  const cafe = demoPost(page(), 30), phone = demoPost(page(), 30);
  const heard = [];
  phone.ownerNews(says => heard.push(says));
  cafe.watch({ place: 'example-cafe', show: () => {} });
  const said = await cafe.tell('closed', '  Back\ntomorrow ', 12345);
  assert.deepEqual(said, { status: 'closed', note: 'Back tomorrow', at: 12345 });
  await pause(5);
  assert.deepEqual(heard.at(-1), { 'example-cafe': said });
  const late = [];
  demoPost(page(), 30).ownerNews(says => late.push(says));
  await pause(5);
  assert.deepEqual(late, [{ 'example-cafe': said }]);
  await assert.rejects(cafe.tell('shut', ''), { why: 'refused' });
  await assert.rejects(cafe.tell('open', 'x'.repeat(81)), { why: 'refused' });
});

test('the example opened by itself: a visit is kept, and a board opened later gets it', async () => {
  const page = pages(), phone = demoPost(page(), 30, true), seen = [];
  await phone.send(good);
  demoPost(page(), 30).watch({ show: visits => seen.push(visits) });
  await new Promise(done => setTimeout(done, 20));
  assert.deepEqual(seen.at(-1).map(v => v.id), [good.id]);
  await phone.cancel(good);
  assert.deepEqual(seen.at(-1), []);
});
