// Before going on stage:   npm run stage-check                          the live site, about half a minute
//                          SITE=http://localhost:8000 npm run stage-check
//
// Opens the site as an audience would and goes through everything we show. PASS or FAIL for each, and exit code 0 only
// if all of it passes. It uses only the example (?demo=1), which is never counted: any other write is stopped here,
// before it leaves this computer.
import { chromium } from '@playwright/test';
import { t, peopleText } from '../js/words.js';
import { timetable } from '../js/planner.js';
import { clockText, dubaiDate } from '../js/time.js';
import { exampleCafe } from '../js/example.js';

const SITE = new URL(process.env.SITE ?? 'https://track2.technebula.org').origin;
const PAGES = ['./?demo=1', 'stage.html?demo=1', 'present.html', 'board.html?demo=1', 'join.html?demo=1', 'demo/', 'try.html', 'car.html?demo=1', 'food.html', 'today.html', 'taxi.html',
  'numbers.html', 'business.html', 'why.html', 'local.html', 'passport.html', 'together.html', 'door.html'];
const PATIENCE = 20000; // for one thing to appear
const WIDE = { width: 1280, height: 720 };

const browser = await chromium.launch();
const show = locator => locator.waitFor({ state: 'visible' });
const same = (got, wanted, what) => { if (got !== wanted) throw new Error(`${what}: "${got}", not "${wanted}"`); };
const says = async (locator, words) => { await show(locator.filter({ hasText: words }).first()); };

// Nothing but the example's own room may be written. Twice: in the page, and on its way out.
const onlyRooms = () => {
  const real = globalThis.fetch;
  globalThis.fetch = (what, how = {}) => {
    const method = (how.method ?? what?.method ?? 'GET').toUpperCase(), path = new URL(what?.url ?? what, location.href).pathname;
    return method === 'GET' || method === 'HEAD' || path.startsWith('/api/rooms/') ? real(what, how) : Promise.reject(new TypeError('stopped by stage-check'));
  };
  navigator.sendBeacon = () => false;
};
async function withPage(work, options = {}) {
  const context = await browser.newContext({ viewport: WIDE, serviceWorkers: 'block', ...options });
  context.setDefaultTimeout(PATIENCE);
  await context.addInitScript(onlyRooms);
  await context.route(url => url.pathname.startsWith('/api/'), route => {
    const request = route.request();
    return request.method() === 'GET' || new URL(request.url()).pathname.startsWith('/api/rooms/') ? route.continue() : route.abort();
  });
  const page = await context.newPage(), broken = [];
  page.on('pageerror', error => broken.push(error.message));
  try {
    await work(page, context);
    if (broken.length) throw new Error(`the page broke: ${broken[0]}`);
  } finally { await context.close(); }
}
const open = async (page, path) => {
  const answer = await page.goto(`${SITE}/${path.replace(/^\.\//, '')}`, { timeout: PATIENCE });
  if (!answer?.ok()) throw new Error(`${path} answers ${answer?.status()}`);
  await page.locator('html[data-started]').waitFor({ state: 'attached' }).catch(() => { throw new Error(`${path} did not start`); });
};

// ---------- the checks ----------

async function pagesOpen() {
  const left = [...PAGES], wrong = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let path; (path = left.shift());) {
      await withPage(async page => {
        // the self-playing demo has no "started" mark: its phone is there instead
        if (path !== 'demo/') return open(page, path);
        const answer = await page.goto(`${SITE}/${path}`, { timeout: PATIENCE });
        if (!answer?.ok()) throw new Error(`${path} answers ${answer?.status()}`);
        await show(page.locator('iframe').first());
      }).catch(error => wrong.push(`${path}: ${first(error)}`));
    }
  }));
  if (wrong.length) throw new Error(wrong.join('; '));
}

const story = lang => () => withPage(async page => {
  const w = (key, values = {}) => t(key, values, lang), phone = page.frameLocator('#phone'), cafe = page.frameLocator('#cafe');
  await open(page, `stage.html?demo=1&lang=${lang}`);
  await phone.getByRole('button', { name: w('planIt') }).click();
  await phone.locator('[data-coming]').first().click();
  await phone.locator('.coming-sheet > .big').click();
  await says(cafe.locator('#owner-sum .trains li'), peopleText(4, lang));
  await page.locator('#guide-ready').click();
  await says(phone.locator('.coming-sheet .stamp'), w('cafeReady'));
  await page.locator('#guide-skip').click();
  await cafe.locator('#lines .line:not(.blank) .mark[aria-disabled="false"]').click();
  await says(phone.locator('.coming-sheet .stamp'), w('hereNow'));
  await page.locator('#again').click();
  await show(phone.locator('#main form.tray'));
  await cafe.locator('#lines .line:not(.blank)').first().waitFor({ state: 'detached' });
});

const presenter = lang => () => withPage(async page => {
  const w = key => t(key, {}, lang), stage = page.frameLocator('#frames iframe.on'), phone = stage.frameLocator('#phone'), cafe = stage.frameLocator('#cafe');
  const press = async (key, n) => { await page.waitForTimeout(550); await page.keyboard.press(key); await says(page.locator('#at'), `${n} / 7`); };
  await open(page, `present.html?lang=${lang}`);
  await show(phone.locator('#main form.tray'));
  const shows = [show.bind(null, phone.locator('[data-coming]').first()), () => show(phone.locator('.coming-sheet > .big')),
    () => says(cafe.locator('#owner-sum .trains li'), peopleText(4, lang)), () => says(phone.locator('.coming-sheet .stamp'), w('cafeReady')),
    () => cafe.locator('#lines .line:not(.blank) .mark[aria-disabled="false"]').waitFor(), () => says(phone.locator('.coming-sheet .stamp'), w('hereNow'))];
  for (const [i, there] of shows.entries()) {
    await press('PageDown', i + 2);
    await there();
    await page.locator('#bar:not([data-moving])').waitFor(); // a press before that only finishes the step
  }
  await press('PageUp', 6);
  await cafe.locator('#lines .line:not(.blank) .mark[aria-disabled="false"]').waitFor();
  await press('Home', 1);
  await show(phone.locator('#main form.tray'));
});

const fillTheTrain = () => withPage(async page => {
  await open(page, 'stage.html?demo=1&lang=en');
  await page.locator('#qr').click();
  const label = await page.locator('#hall').getByRole('img').first().getAttribute('aria-label');
  const href = label?.match(/https?:\S+/)?.[0];
  if (!href?.includes('live=1')) throw new Error('the big screen has no code that phones can use');
  await withPage(async phone => {
    await phone.goto(href);
    await phone.locator('.join-people button').nth(2).click();
    await phone.locator('.join-send').click();
    await says(phone.locator('.stamp'), t('join.onTrain', {}, 'en'));
    await page.locator('#hall .coach i.lit').nth(2).waitFor();
    same(await page.locator('#hall .coach i.lit').count(), 3, 'windows lit on the big screen');
    await page.locator('#hall-go').click();
    await page.locator('#hall-ready').click();
    await says(phone.locator('.stamp'), t('cafeReady', {}, 'en'));
  }, { viewport: { width: 390, height: 844 }, locale: 'en-GB' });
});

const offline = () => withPage(async (page, context) => {
  await open(page, './?demo=1&lang=en');
  const missing = await page.evaluate(async () => {
    const { active } = await navigator.serviceWorker.ready;
    return new Promise(done => {
      const line = new MessageChannel();
      line.port1.onmessage = ({ data }) => done(data.missing);
      active.postMessage({ type: 'saved?' }, [line.port2]);
      setTimeout(() => done('no answer about its'), 40000);
    });
  });
  if (missing) throw new Error(`${missing} files are not saved for offline`);
  await context.setOffline(true);
  await open(page, './?demo=1&lang=en');
  await show(page.locator('#main .home .door').first());
  await open(page, 'stage.html?demo=1&lang=en');
  await show(page.frameLocator('#phone').locator('#main form.tray'));
  await show(page.frameLocator('#cafe').locator('#owner-sum'));
}, { serviceWorkers: 'allow' });

async function trainsToday() {
  const today = dubaiDate(Date.now());
  const answer = await fetch(`${SITE}/data/stations.json`, { signal: AbortSignal.timeout(PATIENCE) });
  if (!answer.ok) throw new Error(`the timetable answers ${answer.status}`);
  const { arrive, home } = timetable((await answer.json()).trains, exampleCafe.nearestStation, today);
  if (!arrive.length || !home.length) throw new Error(`no trains to and from Liwa on ${today}`);
  const list = times => times.map(clockText).join(' ');
  return `${today}: in ${list(arrive)}, home ${list(home)}`;
}

const boardSound = () => withPage(async page => {
  await open(page, 'board.html?demo=1&lang=en');
  const button = page.locator('#tools .sound');
  await show(button);
  const before = await button.getAttribute('aria-pressed');
  await button.click();
  await page.locator(`#tools .sound[aria-pressed="${before !== 'true'}"]`).waitFor();
});

// ---------- all at once ----------

const first = error => String(error?.message ?? error).split('\n').find(Boolean).replace(/\u001b\[\d+m/g, '').slice(0, 220);
const CHECKS = { 'Pages open': pagesOpen, 'The stage story, English': story('en'), 'The stage story, Arabic': story('ar'), 'Presenter mode, English': presenter('en'), 'Presenter mode, Arabic': presenter('ar'),
  'A second phone joins "Fill the train"': fillTheTrain, 'The offline copy opens with no network': offline, 'Train times are for today': trainsToday, 'The board has its sound button': boardSound };
console.log(`${SITE}\n`);
const began = Date.now();
const passed = await Promise.all(Object.entries(CHECKS).map(async ([name, check]) => {
  const at = Date.now(), line = (word, more) => console.log(`${word}  ${((Date.now() - at) / 1000).toFixed(1).padStart(5)} s  ${name}${more ? `: ${more}` : ''}`);
  try { line('PASS', await check()); return true; } catch (error) { line('FAIL', first(error)); return false; }
}));
await browser.close();
const good = passed.every(Boolean);
console.log(`\n${good ? 'READY' : 'NOT READY'}: ${passed.filter(Boolean).length} of ${passed.length} passed in ${((Date.now() - began) / 1000).toFixed(0)} s`);
process.exit(good ? 0 : 1);
