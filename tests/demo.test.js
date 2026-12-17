// The self-playing demo (demo/): what it may press, what it reads, and what its captions say.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAFE, press, readValue, fill, captionText, nextScene, backScene, progress, clean, isDemoAddress, aim, catchUp } from '../demo/runner.js';
import { SCENES } from '../demo/scenes.js';
import { CAPTIONS, HONEST, UI } from '../demo/captions.js';
import { qrSvg } from '../scripts/demo-qr.js';

// A pretend page: selector → element. An element counts its clicks.
const button = (text = '', more = {}) => ({ textContent: text, disabled: false, clicks: 0, click() { this.clicks++; }, ...more });
const page = found => ({ querySelector: selector => found[selector] ?? null });
const DEMO = 'http://localhost/index.html?demo=1&room=abc#day';

describe('pressing buttons', () => {
  test('presses a button on the safe list, in demo mode', () => {
    const door = button();
    assert.equal(press(page({ [SAFE.openTrain.selector]: door }), 'openTrain', { href: DEMO }), true);
    assert.equal(door.clicks, 1);
  });

  test('never presses anything that is not on the list', () => {
    const said = [];
    const share = button('Share my plan');
    const doc = page({ '#main .actions button.side': share });
    for (const name of ['share', 'print', 'download', 'send', 'constructor', '__proto__']) {
      assert.equal(press(doc, name, { href: DEMO, log: x => said.push(x) }), false, name);
    }
    assert.equal(share.clicks, 0);
    assert.equal(said.length, 6);
  });

  test('never presses anything outside demo mode, so a real visit can never be sent', () => {
    const send = button('Send');
    const doc = page({ [SAFE.sendDemo.selector]: send });
    for (const href of ['http://localhost/index.html#day', 'http://localhost/index.html?demo=0', 'http://localhost/index.html?demo=12', '']) {
      assert.equal(press(doc, 'sendDemo', { href, word: () => 'Send' }), false, href);
    }
    assert.equal(send.clicks, 0);
    assert.equal(isDemoAddress(DEMO), true);
  });

  test('a missing button is skipped and logged, and the demo carries on', () => {
    const said = [];
    assert.equal(press(page({}), 'planDay', { href: DEMO, log: x => said.push(x) }), false);
    assert.match(said[0], /planDay.*not found/);
  });

  test('a button with the wrong words, or switched off, is not pressed', () => {
    const wrong = button('Cancel my visit');
    assert.equal(press(page({ [SAFE.sendDemo.selector]: wrong }), 'sendDemo', { href: DEMO, word: () => 'Send' }), false);
    const off = button('Start my day', { disabled: true });
    assert.equal(press(page({ [SAFE.startDay.selector]: off }), 'startDay', { href: DEMO, word: () => 'Start my day' }), false);
    assert.equal(wrong.clicks + off.clicks, 0);
    // the app wraps words in invisible marks; they do not count as different words
    const send = button('⁦Send⁩');
    assert.equal(press(page({ [SAFE.sendDemo.selector]: send }), 'sendDemo', { href: DEMO, word: () => 'Send' }), true);
    // just after a language switch, the open sheet can still say it in the other language
    const arabic = button('أرسل');
    assert.equal(press(page({ [SAFE.sendDemo.selector]: arabic }), 'sendDemo', { href: DEMO, word: () => ['Send', 'أرسل'] }), true);
    assert.equal(press(page({ [SAFE.sendDemo.selector]: button('Cancel') }), 'sendDemo', { href: DEMO, word: () => ['Send', 'أرسل'] }), false);
  });

  test('"I\'m coming" and Send are not pressed twice once the visit is on the board', () => {
    const coming = button('I’m coming'), send = button('Send');
    assert.equal(press(page({ [SAFE.imComing.selector]: coming, '#main .told': {} }), 'imComing', { href: DEMO }), false);
    assert.equal(press(page({ [SAFE.sendDemo.selector]: send, '#sheet .card.stamped': {} }), 'sendDemo', { href: DEMO, word: () => 'Send' }), false);
    assert.equal(coming.clicks + send.clicks, 0);
  });

  test('the safe list only moves, plans, opens and closes, sends the demo visit and plays the pretend clock', () => {
    assert.deepEqual(Object.keys(SAFE).sort(), ['addExample', 'closeNear', 'imComing', 'openCost', 'openExampleMenu', 'openFood', 'openMiss', 'openNear', 'openPairs', 'openTrain', 'planDay', 'playDay', 'sendDemo', 'startDay']);
    for (const { selector } of Object.values(SAFE)) assert.doesNotMatch(selector, /share|print|download|ics|tell|call|wa\.me|api/i);
    // on the food page the demo only touches the made-up examples, and the link only if it keeps demo mode
    for (const name of ['openExampleMenu', 'addExample']) assert.match(SAFE[name].selector, /^#examples /);
    assert.match(SAFE.openFood.selector, /demo=1/);
  });
});

describe('the scenes', () => {
  test('fourteen scenes in the order of the story, about two minutes in all', () => {
    assert.deepEqual(SCENES.map(s => s.id), ['home', 'train', 'day', 'cost', 'near', 'coming', 'board', 'arrivals', 'now', 'help', 'food', 'business', 'listing', 'close']);
    const seconds = SCENES.reduce((sum, s) => sum + s.hold, 0) / 1000;
    // the holds start once a scene's steps are done; the steps add about 10 s
    assert.ok(seconds >= 85 && seconds <= 105, `${seconds} s`);
  });

  test('every press in a scene is on the safe list, and every scene has its caption', () => {
    for (const scene of SCENES) {
      for (const step of scene.steps) if (step.press) assert.ok(Object.hasOwn(SAFE, step.press), `${scene.id}: ${step.press}`);
      assert.ok(CAPTIONS[scene.caption], scene.id);
      assert.ok(['phone', 'side', 'close'].includes(scene.focus), scene.id);
      assert.ok(['board', 'biz'].includes(scene.side), scene.id);
    }
  });

  test('every number a caption needs is read off the screen in that scene or an earlier one', () => {
    const read = new Set();
    for (const scene of SCENES) {
      for (const [key, r] of Object.entries(scene.read ?? {})) { if (!r.keep) read.add(key); else assert.ok(read.has(key), key); }
      const caption = CAPTIONS[scene.caption];
      for (const part of ['main', 'sub']) {
        for (const lang of ['en', 'ar']) {
          for (const [, key] of (caption[part]?.[lang] ?? '').matchAll(/\{(\w+)\}/g)) assert.ok(read.has(key), `${scene.id}: {${key}}`);
        }
      }
    }
  });
});

describe('captions', () => {
  test('English and Arabic have the same captions, the same blanks, and fallbacks with no blanks', () => {
    const blanks = text => [...(text ?? '').matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
    for (const [id, caption] of Object.entries(CAPTIONS)) {
      for (const [part, words] of Object.entries(caption)) {
        assert.ok(words.en && words.ar, `${id}.${part}`);
        assert.deepEqual(blanks(words.ar), blanks(words.en), `${id}.${part}`);
        if (['fallback', 'subFallback', 'kicker'].includes(part)) assert.deepEqual(blanks(words.en), [], `${id}.${part}`);
      }
      // a caption with a number in it needs words to fall back on
      if (blanks(caption.main.en).length) assert.ok(caption.fallback, `${id} needs a fallback`);
      if (blanks(caption.sub?.en).length) assert.ok(caption.subFallback, `${id} needs a sub fallback`);
    }
    assert.deepEqual(Object.keys(UI.ar).sort(), Object.keys(UI.en).sort());
    for (const kind of ['real', 'notYet']) assert.equal(HONEST[kind].items.ar.length, HONEST[kind].items.en.length);
  });

  test('a number that could not be read is never shown: the caption falls back', () => {
    const caption = CAPTIONS.day;
    const full = captionText(caption, 'en', { leaveBy: '18:43', depart: '19:20', local: '1' });
    assert.equal(clean(full.main), 'A plan that ends on time: leave by 18:43 for the 19:20 train.');
    assert.ok(full.main.includes('\u206818:43\u2069'), 'each value keeps its own direction');
    assert.match(clean(full.sub), /: 1\./);
    const none = captionText(caption, 'en', { leaveBy: null, depart: '19:20' });
    assert.equal(none.main, caption.fallback.en);
    assert.equal(none.sub, caption.subFallback.en);
    assert.doesNotMatch(none.main + none.sub, /\{|\d/);
    assert.equal(captionText(CAPTIONS.home, 'ar', {}).main, CAPTIONS.home.main.ar);
  });

  test('fill leaves nothing half filled', () => {
    assert.equal(fill('Leave by {time}', { time: '18:43' }), 'Leave by 18:43');
    assert.equal(fill('Leave by {time}', {}), null);
    assert.equal(fill('Leave by {time}', { time: '' }), null);
    assert.equal(fill('{n} people', { n: 0 }), '0 people');
    assert.equal(fill('No blanks'), 'No blanks');
  });
});

describe('reading the screen', () => {
  test('only values of the right shape are believed', () => {
    assert.equal(readValue('⁦18:43⁩', 'time'), '18:43');
    assert.equal(readValue('18:4', 'time'), null);
    assert.equal(readValue('soon', 'time'), null);
    assert.equal(readValue(' 14 ', 'count'), '14');
    assert.equal(readValue('14 people', 'count'), null);
    assert.equal(readValue('Local businesses in your day: 1', 'number'), '1');
    assert.equal(readValue('For the 19:20 train, leave by', 'timeIn'), '19:20');
    assert.equal(readValue('⁦22:00–00:00⁩', 'hours'), '22:00–00:00');
    assert.equal(readValue('', 'text'), null);
    assert.equal(readValue(null, 'text'), null);
    assert.equal(readValue('x'.repeat(200), 'text'), null);
    assert.equal(readValue('4 people', 'nonsense'), null);
    assert.equal(clean(' a \n b⁠ '), 'a b');
  });
});

describe('timing', () => {
  test('the scenes go round and round, both ways', () => {
    assert.equal(nextScene(0, 9), 1);
    assert.equal(nextScene(8, 9), 0);
    assert.equal(backScene(0, 9), 8);
    assert.equal(backScene(3, 9), 2);
  });

  test('quick presses add up: each one moves on from the last press, not from the scene on screen', () => {
    const ids = SCENES.map(s => s.id), n = ids.length;
    const heading = aim(n, ids.indexOf('arrivals'));
    for (let i = 0; i < 3; i++) heading.back();
    assert.equal(ids[heading.target], 'near');
    heading.to(0);
    for (let i = 0; i < 20; i++) heading.next();
    assert.equal(heading.target, 20 % n); // round and round
    heading.to(ids.indexOf('arrivals'));
    for (let i = 0; i < 20; i++) heading.back();
    assert.equal(heading.target, ((ids.indexOf('arrivals') - 20) % n + n) % n);
  });

  test('the newest press wins, even while an older scene is still getting ready', async () => {
    // a pretend goTo like demo.js: slow scenes, stopped by a newer press (run goes up)
    let run = 0, at = 0;
    const heading = aim(9, 5);
    const goTo = async k => {
      heading.to(k);
      const my = ++run;
      await new Promise(done => setTimeout(done, 20 + Math.random() * 30));
      if (my === run) at = k;
    };
    await Promise.all([goTo(heading.back()), goTo(heading.back()), goTo(heading.back())]);
    assert.equal(at, 2);
  });

  test('catching up: replay the scenes in between, or start fresh when the frames are past it', () => {
    assert.deepEqual(catchUp(0, 0), { reset: false, replay: [] });
    assert.deepEqual(catchUp(2, 5), { reset: false, replay: [2, 3, 4] });
    assert.deepEqual(catchUp(6, 2), { reset: true, replay: [0, 1] });
    assert.deepEqual(catchUp(3, 3), { reset: false, replay: [] });
  });

  test('the arrivals scene scrolls the arrivals into the frame before pointing at them', () => {
    const { steps } = SCENES.find(s => s.id === 'arrivals');
    const show = steps.findIndex(s => s.show?.includes('#lines')), point = steps.findIndex(s => s.point);
    assert.ok(show >= 0 && show < point, 'show comes before point');
    assert.equal(steps[show].frame, 'board');
  });

  test('Now presses play only once the screen has counted, checks it took, and may press once more', () => {
    const play = SCENES.find(s => s.id === 'now').steps.find(s => s.press === 'playDay' && !s.only);
    assert.ok(play.after && play.took);
    assert.equal(play.retry, 1);
  });

  test('the progress bar fills one part per scene', () => {
    assert.deepEqual(progress(0, 0, 10000, 9), { done: 0, part: 0, whole: 0 });
    assert.equal(progress(4, 5000, 10000, 10).whole, 0.45);
    assert.equal(progress(2, 99999, 10000, 9).part, 1);
    assert.equal(progress(2, -5, 10000, 9).part, 0);
  });
});

test('demo/qr.svg is the QR code scripts/demo-qr.js draws for the live app', () => {
  const svg = readFileSync(new URL('../demo/qr.svg', import.meta.url), 'utf8');
  assert.equal(svg, qrSvg(), 'run: node scripts/demo-qr.js');
  assert.match(svg, /^<svg[^>]+viewBox="0 0 37 37"/);
});
