// Makes the app work with no signal. We ask the network first, so people always get the
// newest version, and fall back to the copy saved on the phone if the network is slow or gone.
const CACHE = 'qadimoon-4';
const OLD = /^(liwa-by-train|qadimoon)-/; // our caches, under the old name and the new one
const PATIENCE = 3000; // how long to wait for a slow network, in milliseconds
const REST = 30000; // after one file was that slow, the others come straight from the phone for this long
let slowUntil = 0;
// A file the server confirmed a moment ago is not asked about again: a page is up to 50 files, in rounds, and waiting
// for each round is what made a tap feel slow. A reload always asks.
const TRUST = 600000; // ten minutes
let checked = null; // address: when. Kept in the cache too, as the browser stops this file whenever it is quiet

const FILES = [
  './', 'index.html', 'board.html', 'stage.html', 'manifest.webmanifest',
  'css/base.css', 'css/window.css', 'css/desk.css', 'css/train.css', 'css/home.css', 'css/day.css', 'css/now.css', 'css/coming.css', 'css/board.css', 'css/stage.css', 'css/hall.css', 'css/print.css',
  'js/app.js', 'js/back.js', 'js/board.js', 'js/clock.js', 'js/coming.js', 'js/data.js', 'js/demo.js', 'js/dom.js', 'js/next-page.js', 'js/example.js', 'js/flaps.js', 'js/ics.js', 'js/live.js', 'js/messages.js', 'js/offline.js', 'js/on-google.js',
  'js/planner.js', 'js/from-city.js', 'js/post.js', 'js/post-demo.js', 'js/post-server.js', 'js/print.js', 'js/rides.js', 'js/rules.js', 'js/scene.js', 'js/screen-day.js', 'js/screen-home.js', 'js/score.js', 'js/screen-now.js', 'js/screen-train.js',
  'js/sheets.js', 'js/calendar.js', 'js/sound.js', 'js/busy.js', 'data/calendar.json', 'js/tours.js', 'data/tours.json', 'js/visitors.js', 'data/riders.json', 'js/business-page.js', 'business.html', 'css/business.css', 'css/gaps.css', 'js/gaps.js', 'js/feedback.js', 'js/eat.js', 'data/eat.json', 'data/eat-hours.json', 'js/essentials.js', 'js/help.js', 'js/cost.js', 'data/fares.json', 'data/essentials.json', 'js/eat-view.js', 'js/listing.js', 'food.html', 'js/food-page.js', 'js/example-food.js', 'js/info-only.js', 'js/online-shops.js', 'js/joined.js', 'js/wishes.js', 'js/say-wish.js', 'js/stock-up.js', 'js/reviews.js', 'js/worth.js', 'try.html', 'door.html', 'js/door-page.js', 'css/door.css', 'numbers.html', 'js/numbers-page.js', 'js/morning.js', 'css/numbers.css', 'js/try-page.js', 'css/try.css', 'mine.html', 'js/mine-page.js', 'css/food.css', 'ask.html', 'js/ask.js', 'js/ask-page.js', 'css/ask.css', 'js/trips.js', 'js/forecast.js', 'js/expect.js', 'trip.html', 'js/trip-page.js', 'css/trip.css', 'js/stage.js', 'js/hall.js', 'js/store.js', 'js/time.js', 'js/visits.js', 'js/words.js',
  'data/stations.json', 'data/places.json', 'data/rides.json', 'data/drive-times.json',
  'demo/', 'demo/index.html', 'demo/demo.css', 'demo/demo.js', 'demo/runner.js', 'demo/scenes.js', 'demo/captions.js', 'demo/qr.svg', // the self-playing demo
  'fonts/lalezar.woff2', 'fonts/alexandria.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'car.html', 'js/car.js', // telling a cafe you come by car
  'join.html', 'css/join.css', 'js/join.js', 'js/qr.js', // audience mode: the QR code and the page it opens
  'photos/machboos.jpg', 'photos/biryani.jpg', 'photos/lemon-mint.jpg', 'photos/karak.jpg', 'photos/luqaimat.jpg', 'photos/arabic-coffee.jpg', 'photos/fresh-dates.jpg', 'photos/date-pastries.jpg', 'photos/coffee-pot.jpg', 'photos/cheese-bread.jpg', 'photos/zaatar-bread.jpg', 'photos/samosa.jpg', // the dishes of the made-up example menus
  'photos/al-dhafra-honey-cover.jpg', 'photos/al-dhafra-honey-logo.jpg', 'photos/al-dhafra-honey-1kg.jpg', 'photos/al-dhafra-honey-500g.jpg', 'photos/al-dhafra-honey-300g.jpg', // the photos Al Dhafra Honey sent
  'together.html', 'css/together.css', 'js/together.js', 'js/together-page.js', // host anything: a school, a farm, a clean-up
  'js/replay.js', // every train in and train home, planned and then driven more slowly (numbers.html)
  'js/speech.js', 'js/say-it.js', 'js/read-business.js', 'js/food-words.js', 'js/wish-answers.js', 'js/came-from.js', 'js/find-again.js', 'css/say-find.css', // speaking to the app, answers to wishes, and finding a shop again
  'js/left.js', // food left today: what owners put up and what visitors see
  'passport.html', 'js/passport-page.js', 'js/passport.js', 'css/passport.css', 'data/passport.json', // the Liwa passport: facts, questions and stamps
  'today.html', 'js/today-page.js', 'js/today.js', 'css/today.css', // for a hotel desk
  'taxi.html', 'js/taxi-page.js', 'css/taxi.css', // taxi prices and phone numbers
  'why.html', 'js/why-page.js', 'js/guess.js', 'css/why.css', // why Liwa needs this: the cafe game
  'local.html', 'js/local-page.js', 'css/local.css', // for people who live in Liwa
  'js/goal.js', // the link of one place
  'photos/sables-cafe-liwa.jpg', // from the photo Sables Cafe posts
  'present.html', 'js/present.js', 'css/present.css', // the stage, driven with a clicker
  'js/owner-news.js', // what owners said about today (Open, Busy or Closed), on the phone,
  'js/open-at.js', 'js/before-sand.js', 'css/before-sand.css', 
  'js/speak.js', // the board says a new group aloud
  'here.html', 'js/here-page.js', 'js/proof.js', 'css/proof.css', // a guest checks in: the changing code and the page it opens
  'js/not-sent.js', // a tap that waits for a signal
  'js/same-again.js', 'js/saved.js', 'js/saved-plan.js', 'css/saved.css', 'css/extras.css', // same as last time, and saved places
  'js/sunset.js', 'js/sunset-day.js', 'js/where-am-i.js', 'js/locate.js', 'js/come-back.js', // the sunset, "Send where I am", and "Come back"
  'watch.html', 'js/watch-page.js', 'js/watch-link.js', 'js/back-by.js', 'js/send-words.js', 'css/back-by.css', // "Back by": the countdown on your phone and the page your friend opens
];

// one by one, so a single missing file cannot spoil all the others
const saveAll = (cache, files) => Promise.allSettled(files.map(file => cache.add(new Request(file, { cache: 'reload' }))));

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => saveAll(cache, FILES)));
});

// The files we do not have yet.
async function missing(cache) {
  const found = await Promise.all(FILES.map(file => cache.match(file)));
  return FILES.filter((file, i) => !found[i]);
}

// The app asks "is everything saved?" before it says "works with no signal". A file that failed
// on a bad signal gets one more try first. The answer is how many files are still missing.
self.addEventListener('message', event => {
  if (event.data?.type === 'warm') return void event.waitUntil(warm(event.data.pages ?? []).catch(() => {}));
  if (event.data?.type !== 'saved?' || !event.ports[0]) return;
  event.waitUntil(caches.open(CACHE).then(async cache => {
    const before = await missing(cache);
    if (before.length) await saveAll(cache, before);
    event.ports[0].postMessage({ missing: (await missing(cache)).length });
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(n => OLD.test(n) && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin) return;
  if (pathname.startsWith(new URL('api/', location).pathname)) return; // the Visitor Board: never save it, old news is worse than none
  event.respondWith(answer(event));
});

const NOTES = 'checked-when';
async function whenChecked(cache) {
  if (checked) return checked;
  const kept = await Promise.resolve(cache.match(NOTES)).then(r => r?.json?.()).catch(() => null);
  return checked ??= kept ?? {};
}
let writing = null; // many files in a row: one note
const note = cache => writing ??= new Promise(done => setTimeout(done, 300)).then(() => { writing = null; return cache.put(NOTES, new Response(JSON.stringify(checked))); }).catch(() => {});
const isFresh = (when, key) => { const age = Date.now() - (when[key] ?? 0); return age >= 0 && age < TRUST; };

// Pages somebody may open next, and every file of theirs: asked for now, so the tap has nothing to wait for.
async function warm(pages) {
  const cache = await caches.open(CACHE), when = await whenChecked(cache), seen = new Set();
  const get = async address => {
    const { origin, pathname } = new URL(address, location), key = origin + pathname;
    if (origin !== location.origin || seen.has(key) || !/\.(html|js|css)$/.test(pathname)) return;
    seen.add(key);
    let file = isFresh(when, key) && await cache.match(key);
    if (!file) {
      const response = await fetch(key, { cache: 'no-cache', priority: 'low' });
      if (!response.ok) return;
      file = response.clone();
      await cache.put(key, response);
      when[key] = Date.now();
    }
    if (pathname.endsWith('.css')) return;
    const text = await file.text();
    const next = pathname.endsWith('.html') ? [...text.matchAll(/<(?:link rel="stylesheet" href|script type="module" src)="([^"]+)"/g)]
      : [...text.matchAll(/^(?:import|export)\s[^;'"]*['"](\.\/[^'"]+)['"]/gm)];
    await Promise.all(next.map(m => get(new URL(m[1], key))));
  };
  await Promise.allSettled(pages.slice(0, 8).map(get));
  await note(cache);
}

async function answer(event) {
  const { request } = event, cache = await caches.open(CACHE);
  // one copy of each file, whatever comes after the ? in its address: ?lang=ar is the same page, never an old one of its own
  const { origin, pathname } = new URL(request.url), key = origin + pathname;
  const saved = await cache.match(key), when = await whenChecked(cache);
  if (request.isReloadNavigation || request.cache === 'reload' || request.cache === 'no-cache') { if (request.mode === 'navigate') for (const k of Object.keys(when)) delete when[k]; }
  else if (saved && isFresh(when, key)) return saved;
  // no-cache: always ask the server whether there is a newer copy, never the browser's 10-minute copy
  const fresh = fetch(request, { cache: 'no-cache' }).then(response => {
    if (response.ok) { cache.put(key, response.clone()); when[key] = Date.now(); event.waitUntil(note(cache)); }
    return response;
  });
  event.waitUntil(fresh.catch(() => {})); // a slow new copy is still saved for next time
  if (!saved) {
    // nothing saved: the network is our only hope. For a page, fall back to the app itself.
    return fresh.catch(async () => (request.mode === 'navigate' && await cache.match('index.html')) || Response.error());
  }
  if (Date.now() < slowUntil) return saved; // the page is made of many files: wait once, not once for each
  let timer;
  const slow = new Promise(done => { timer = setTimeout(() => { slowUntil = Date.now() + REST; done(saved); }, PATIENCE); });
  return Promise.race([fresh.then(r => (r.ok ? r : saved)).catch(() => saved).finally(() => clearTimeout(timer)), slow]);
}
