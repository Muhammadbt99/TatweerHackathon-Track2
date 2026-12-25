// The Visitor Board: the screen in the cafe. It looks like a station's arrivals board, and the
// people on it are visitors who pressed "I'm coming" on their phone. Beside it (on a phone, above it)
// the owner's summary: who is coming today, train by train, and the trains that could bring people.
//
// The link looks like  board.html#place=palm-cafe&key=...   Browsers keep the part after # to
// themselves, so the key is never in a web address that travels or gets written down.
import { el, icon } from './dom.js';
import { backLink } from './back.js';
import { t, pick, setLanguage, language, dateText, lengthText, peopleText } from './words.js';
import { isDemo, load, save, started, storage } from './store.js';
import { now, usePretendClock } from './clock.js';
import { addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { loadData } from './data.js';
import { buildScene, setHour } from './scene.js';
import { startDemo } from './demo.js';
import { exampleCafe, withExample } from './example.js';
import { timetable } from './planner.js';
import { arrival, boardFor, cafeNow, cleanNote, countsFile, reachMinutes, trainArrived, trainsToday, byCar, readyKey, NOT_COMING, ON_TIME, NOTE_MOST, STATUSES } from './visits.js';
import { qrSvg } from './qr.js';
import { flap, timeFlaps } from './flaps.js';
import { post } from './post.js';
import { makeSound } from './sound.js';
import { EXAMPLE_DAYS, FEWEST, scoreCard, scoreDays } from './score.js';
import { EXAMPLE_REVIEWS, FROM, reviewText } from './reviews.js';
import { dayLook, dayReasons, liwaWeather } from './busy.js';
import { makeVoice, speakWord } from './speak.js';
import { hereLink, makeCheckin, proofWord, scanCount } from './proof.js';

// A ding when a new visitor appears: useful in a busy cafe. On by default, from the owner's first tap
// (browsers allow no sound before one). The example board remembers nothing, like the rest of the demo.
// In a frame it is silent, except on our own stage, which has no sound for this and passes the taps on (js/stage.js).
const onStage = window.top !== window && parent === window.top && parent.location.pathname.endsWith('/stage.html');
const sound = makeSound({ name: 'board', start: true, storage: isDemo ? null : storage(), framed: window.top !== window && !onStage });
sound.listen();
if (onStage) addEventListener('liwa:tap', () => sound.unlock());
// After the ding, the new group said aloud (js/speak.js), with a button of its own beside the sound's.
const voice = makeVoice({ sound, storage: isDemo ? null : storage(), changed: () => drawVoice() });
function drawVoice() {
  const button = $('tools')?.querySelector('.voice');
  if (!button) return;
  button.hidden = !voice.ready();
  button.setAttribute('aria-pressed', String(voice.on()));
  button.querySelector('use').setAttribute('href', voice.on() ? '#i-voice' : '#i-novoice');
}
// The first tap anywhere turns the sound on: only the button changes, in place. Redrawing all the tools
// would replace the very button being tapped, and its click would be lost.
sound.onChange(on => {
  const button = $('tools')?.querySelector('.sound');
  if (!button) return;
  button.setAttribute('aria-pressed', String(on));
  button.querySelector('use')?.setAttribute('href', on ? '#i-sound' : '#i-mute');
  if (on) voice.prime(); else voice.hush();
  drawVoice();
});

const $ = id => document.getElementById(id);
const FRESH = 9000; // a new arrival glows for this long, in milliseconds
const RETRY = 4000; // wait this long before asking for our data files again, in milliseconds
const EMPTY_LINES = matchMedia('(min-width: 700px)').matches ? 2 : 1; // blank lines to show when few people are coming

// The example an owner is sent (?demo=1&look=owner): a made-up family off the train and two people by car are already on it, what it is for comes first,
// and the parts that ask the owner to do something come last.
const LOOK = isDemo && new URLSearchParams(location.search).get('look') === 'owner';
const STAGED = isDemo && parent !== window; // beside the visitor's phone (stage.html): no made-up results of past days there
const FROM_APP = LOOK && new URLSearchParams(location.search).get('from') === 'app'; // opened from business.html, so there is no email of ours to reply to
const LOOK_VISITS = [
  { id: '0'.repeat(31) + '1', people: 4, expected: 955, trainIn: 930, trainHome: 1160 },
  { id: '0'.repeat(31) + '2', people: 2, expected: 990, trainIn: 990, trainHome: 990 }, // by road: the time they get there, three times
].map(v => ({ ...v, place: exampleCafe.id, date: '2026-12-26', demo: true }));
const MOST_LINES = isDemo ? 12 : Infinity; // a whole hall can tap in the example: the totals and the train row count them all
const time = minutes => `\u2066${clockText(minutes)}\u2069`; // times read left to right, even inside Arabic
const group = n => peopleText(n);

let place = null;
let data = null;          // our data files: the timetable and the drives, for the owner's summary
let visits = null;        // null until we first hear from the post
let readyFor = [];        // today's trains (their minute) that this cafe has answered with "We're ready"
let reviews = isDemo ? EXAMPLE_REVIEWS : null; // what guests thought: made up in the example, which says so
let trouble = null;       // null, 'lost' or 'badKey'
let heardAt = 0;          // when we last heard something
const lines = [];         // the lines on the board, top to bottom
const glowing = new Map();
const turned = new Map(); // a train's readyKey → { way: 'up' or 'down' }, while its number has just changed
const hidden = new Map(); // key → expected|people, for old rows the cafe chose to hide
// Groups the owner chose not to count, because they look made up: "key|expected|people". Kept on this device only.
// If the visitor changes the time or the group, it is counted again.
const notCounted = new Set(load('notCounted') ?? []);
let staleShown = false;   // whether the "clear old" tool is on screen
let door = null;          // audience mode on our server: { door, until } while its QR code is shown
let said = null;          // what the owner told visitors about today: { status, note, at }, or null
let telling = false;      // while that is on its way
let goodNote = '';        // the owner's line as it last fitted, to go back to if a paste is too long
let tooLong = false;      // the last thing typed or pasted did not fit, so it was not taken
const link = new URLSearchParams(location.hash.slice(1));
const params = new URLSearchParams(location.search);

// ---------- one line of flaps ----------

function makeLine() {
  const at = timeFlaps(), people = flap(), train = flap(), when = flap();
  const words = el('p', { class: 'sr' }), home = el('small', { class: 'home' }), peopleWord = el('small', {}), trainWord = el('small', {});
  // an audience tap from a live demo: shown, never counted. One mark for a phone's card, one for a wide line.
  const tags = [el('span', { class: 'tag narrow' }), el('span', { class: 'tag wide' })];
  const button = el('button', { class: 'mark', type: 'button' });
  const skip = window.top === window && el('button', { class: 'skip', type: 'button', onclick: () => { if (shown && performance.now() - changedAt >= 700) dontCount(shown); } }, icon('clear'));
  const seen = el('span', { class: 'scanned', role: 'img', hidden: true }, icon('qr')); // the guest's own phone scanned our code
  train.node.classList.add('word', 'train');
  when.node.classList.add('word', 'when');
  people.node.classList.add('people');
  const node = el('li', { class: 'line' }, words,
    el('div', { class: 'cell at', 'aria-hidden': 'true' }, at.node),
    el('div', { class: 'cell when', 'aria-hidden': 'true' }, when.node),
    el('div', { class: 'cell people', 'aria-hidden': 'true' }, people.node, peopleWord, tags[0]),
    el('div', { class: 'cell train', 'aria-hidden': 'true' }, trainWord, train.node, home, tags[1]),
    el('div', { class: 'cell press' }, button, skip, seen));
  let shown = null, here = false, changedAt = 0, busy = false;

  button.addEventListener('click', async () => {
    // the line has just changed under your finger: that tap was meant for somebody else, or is the second half of a double tap
    if (!shown || busy || performance.now() - changedAt < 700) return;
    // nobody can be here before their train gets in, however sure the cafe is
    if (!shown.came && !trainArrived(shown, cafeNow(now()).minutes)) {
      say(waitText(shown), true);
      return;
    }
    busy = true;
    // the minute they came is kept for claim 1; our server uses its own clock, the demo uses this one
    try { await post.mark(shown.key, !shown.came, Math.floor(cafeNow(now()).minutes)); say(''); } catch (error) { say(error.why === 'early' ? waitText(shown) : t('board.notSaved'), true); }
    busy = false;
  });

  return {
    node,
    show(visit, minutes) {
      const blank = !visit, other = visit?.key !== shown?.key;
      if (other || !!visit?.came !== here) changedAt = performance.now(); // not the phone's clock, which can be put back
      here = !!visit?.came; // kept apart: the same visit may be changed in place
      shown = visit;
      node.classList.toggle('blank', blank);
      node.classList.toggle('here', !!visit?.came);
      node.classList.toggle('fresh', glowing.has(visit?.key));
      if (blank) node.setAttribute('aria-hidden', 'true'); else node.removeAttribute('aria-hidden');
      button.hidden = blank;
      if (skip) skip.hidden = blank || !!visit.came;
      seen.hidden = blank || !visit.came || !visit.scanned;
      if (!seen.hidden) { seen.title = proofWord('scanned'); seen.setAttribute('aria-label', proofWord('scanned')); }

      const { state, n } = blank ? {} : arrival(visit, minutes);
      at.spin(blank ? null : visit.expected);
      people.spin(blank ? '' : String(visit.people), other ? 260 : 0, other && !blank ? 4 : 0);
      const car = !blank && byCar(visit);
      train.node.hidden = car;
      train.spin(blank || car ? '' : time(visit.trainIn), other ? 420 : 0);
      const wait = blank ? '' : state === 'in' && n > 1 && n < 60 ? t('board.mins', { n }) : t(`board.${state}`, { time: lengthText(n) });
      when.spin(wait, other ? 620 : 0);
      when.node.style.setProperty('--chars', Math.max(6, wait.length)); // long words get smaller letters, so none are cut off
      when.node.dataset.state = state ?? '';
      home.textContent = blank || car ? '' : t('board.home', { time: time(visit.trainHome) });
      for (const tag of tags) {
        tag.hidden = !visit?.demo || isDemo; // in the example every line is pretend, so no need to say so
        tag.textContent = t('audience.tag');
      }
      if (blank) { words.textContent = ''; return; }
      peopleWord.textContent = t('board.people');
      trainWord.textContent = t(car ? 'board.car' : 'board.train');
      trainWord.classList.toggle('road', car);
      words.textContent = sentence(visit);
      const word = t(visit.came ? 'board.undo' : 'board.theyCame');
      if (button.textContent !== word) button.replaceChildren(icon(visit.came ? 'undo' : 'people'), word);
      button.setAttribute('aria-label', `${word}: ${t('pair', { a: group(visit.people), b: time(visit.expected) })}`);
      if (skip) { skip.title = t('board.dontCount'); skip.setAttribute('aria-label', `${t('board.dontCount')}: ${t('pair', { a: group(visit.people), b: time(visit.expected) })}`); }
      const canMark = visit.came || trainArrived(visit, minutes);
      button.classList.toggle('not-yet', !canMark);
      button.setAttribute('aria-disabled', String(!canMark));
      button.title = canMark ? '' : waitText(visit);
    },
  };
}

const waitText = v => (byCar(v) ? t('board.waitCar', { time: time(v.expected - ON_TIME) }) : t('board.waitTrain', { time: time(v.trainIn) }));
const rowName = r => t(r.car ? 'owner.car' : 'owner.train', { time: time(r.train) });
const sentence = v => t(byCar(v) ? 'board.lineCar' : 'board.line', { people: group(v.people), time: time(v.expected), train: time(v.trainIn) })
  + (v.demo && !isDemo ? ` (${t('audience.tag')})` : '');
const oldSig = v => `${v.expected}|${v.people}`;
const isHidden = (v, minutes) => !v.came && minutes - v.expected > NOT_COMING && hidden.get(v.key) === oldSig(v);
const skipSig = v => `${v.key}|${oldSig(v)}`;
const counted = () => (visits ?? []).filter(v => v.came || !notCounted.has(skipSig(v)));
const isStale = (v, minutes) => !v.came && minutes - v.expected > NOT_COMING;

// ---------- the whole board ----------

function draw() {
  const clock = cafeNow(now());
  const board = boardFor(counted(), clock);
  const shown = board.lines.filter(v => !isHidden(v, clock.minutes)).slice(0, MOST_LINES);
  const count = Math.max(EMPTY_LINES, shown.length);
  while (lines.length < count) { lines.push(makeLine()); $('lines').append(lines.at(-1).node); }
  while (lines.length > count) lines.pop().node.remove();
  document.body.style.setProperty('--lines', count); // more lines, smaller flaps
  lines.forEach((line, i) => line.show(shown[i] ?? null, clock.minutes));

  $('date').textContent = dateText(clock.date);
  clockFlaps.set(Math.floor(clock.minutes));
  const noOne = visits !== null && shown.length === 0;
  $('empty').hidden = !noOne;
  if (noOne) put($('empty'), `${visits.length ? 'old' : 'new'}|${language()}`, [
    el('strong', {}, t(visits.length ? 'board.emptyNow' : 'board.empty')),
    el('span', {}, t('board.emptyMore')),
  ]);
  document.body.classList.toggle('old-news', !!trouble);
  drawOwner(board, clock);
  showToday();
  drawTrouble();

  // the "clear old" action appears when the first row gets old, and leaves when none is left
  const hasStale = counted().some(v => !isHidden(v, clock.minutes) && isStale(v, clock.minutes));
  if (hasStale !== staleShown) { staleShown = hasStale; drawTools(); }
}

// A number that only touches the page when it changes, so the flaps and the keyboard are left in peace.
function put(node, key, children) {
  if (node.dataset.key === key) return;
  node.dataset.key = key;
  node.replaceChildren(...children.filter(Boolean));
}

// ---------- the owner's summary ----------

const groups = n => t(n === 1 ? 'owner.groupOne' : 'owner.groupMany', { n });

// What an owner acts on at a glance: today's totals, then every train that gets in today, with the
// people who tapped for it. A train with nobody on it still shows when visitors could reach you.
// ---------- today: busier or quieter than usual, and why ----------
// The reasons only (weekend, holiday, school break, festival, weather): the board's only number is real taps.
let calendar = null, weather = {};
function drawBusy(clock) {
  if (!calendar) return;
  const fest = data?.places.find(p => p.kind === 'festival' && p.validFrom && p.validTo);
  const reasons = dayReasons({ date: clock.date, calendar, festival: fest && { from: fest.validFrom, to: fest.validTo }, weather: weather[clock.date] ?? null });
  const look = dayLook(reasons);
  const words = r => (r.name ? pick(r.name) : t(`busy.${r.key}`, { max: r.max }));
  put($('busy'), JSON.stringify([clock.date, reasons, language()]), [
    el('p', { class: `busy-look ${look}` }, t(`busy.${look}`)),
    el('ul', { class: 'busy-why' }, reasons.map(r => el('li', { class: r.up ? 'up' : 'down' }, icon(r.up ? 'up' : 'down'), words(r)))),
  ]);
}

const turn = r => turned.get(r.train % 1440 + (r.car ? 1440 : 0))?.way;
function drawOwner(board, clock) {
  // a bad key: the buttons and the summary cannot work without one, so only the notice shows
  $('owner').hidden = !place || trouble === 'badKey';
  if ($('owner').hidden) return;
  drawBusy(clock);
  const station = data?.stations.find(s => s.id === place.nearestStation) ?? null;
  const arrivals = station ? timetable(data.trains, station.id, clock.date).arrive : [];
  const reach = data ? reachMinutes(place, data.drives) : null;
  const rows = trainsToday(counted(), clock, { arrivals, reach });
  const known = visits !== null; // until we hear, we do not say 0
  const left = (visits ?? []).length - counted().length;
  const key = JSON.stringify([rows, known && board, readyFor, language(), evening(clock), left, advice(), reviews, rows.map(turn)]);
  const stat = (word, big, small) => el('div', { class: 'stat' }, el('dt', {}, t(word)), el('dd', {}, el('strong', {}, big), el('span', {}, small)));
  // Only the trains an owner can still act on, and the ones that brought somebody.
  const useful = rows.filter(r => r.people > 0 || (!LOOK && r.state !== 'in'));
  put($('owner-sum'), key, [
    data && !arrivals.length && el('p', { class: 'owner-note' }, t('owner.noTimetable')),
    useful.length > 0 && el('ol', { class: 'trains' }, useful.map(r => el('li', { class: r.state },
      el('p', { class: 'train-time' }, rowName(r)),
      el('p', { class: `train-people${r.people ? '' : ' none'}` }, turn(r) && icon(turn(r)), r.people ? group(r.people) : t('owner.noTaps')),
      el('p', { class: 'train-more' }, [
        r.around !== null && !r.car && t('owner.about', { time: time(r.around) }),
        !r.timetable && !r.car && t('owner.notTimetable'),
      ].filter(Boolean).join(' · ')),
      r.people > r.came && post.ready && readyButton(r)))),
    known && board.expected > 0 && el('p', { class: 'owner-note' }, advice()),
    known && left > 0 && el('p', { class: 'owner-note' }, el('button', { class: 'count-again', type: 'button', onclick: countAgain }, icon('undo'), t('owner.countAgain'), ` (${left})`)),
    known && board.demo > 0 && !isDemo && el('p', { class: 'owner-note' }, t('owner.demoTaps', { n: board.demo })),
    known && board.later.length > 0 && el('p', { class: 'owner-later' }, el('strong', {}, `${t('board.later')}: `),
      board.later.map(d => t('pair', { a: dateText(d.date), b: group(d.people) })).join(' · ')),
    !LOOK && known && (arrivals.length > 0 || board.expected > 0 || board.later.length > 0) && el('button', { class: 'send-day', type: 'button', onclick: sendDay }, icon('share'), t(evening(clock) ? 'owner.sendTomorrow' : 'owner.sendToday')),
  ]);
  // The day's totals, for an owner who opens "More about today".
  put($('owner-more'), key, [
    known && el('dl', { class: 'totals' },
      stat('owner.expected', group(board.expected), groups(board.groups)),
      stat('owner.arrived', group(board.came), groups(board.arrived)),
      stat('owner.onTime', board.arrived ? t('owner.onTimeOf', { n: board.onTime, of: board.arrived }) : t('owner.onTimeNone'), t('owner.onTimeRule'))),
    known && board.scanned > 0 && el('p', { class: 'owner-note scan-count' }, scanCount(board)),
    known && el('p', { class: 'owner-note board-reviews' }, el('strong', {}, `${t('review.title')}: `), reviewText(reviews, true) || t('review.none', { n: FROM }), isDemo && ` ${t('review.example')}`),
    data && reach === null && el('p', { class: 'owner-note' }, t('owner.reachUnknown')),
    arrivals.length > 0 && el('p', { class: 'owner-note' }, t('owner.notPeople')),
  ]);
}

// A tap is not a promise. Until there are enough past days to go by, we say so; after that, how many really came.
function advice() {
  const past = days && !LOOK && !STAGED && scoreDays(days, cafeNow(now()).date);
  return past && past.taps >= FEWEST ? t('owner.pastCame', { n: past.came }) : t('owner.notBooking');
}

// The owner takes a group off the board, or puts all of them back. Nothing is sent: the visitor is told nothing,
// and our server's own totals still have the tap.
function dontCount(v) {
  notCounted.add(skipSig(v));
  save('notCounted', [...notCounted]);
  say(t('board.notCounted'));
  draw();
  $('owner-sum').querySelector('.count-again')?.focus({ preventScroll: true });
}
function countAgain() {
  notCounted.clear();
  save('notCounted', []);
  draw();
  $('owner-sum').querySelector('.send-day')?.focus({ preventScroll: true });
}

// ---------- the day as a message, for an owner who does not watch a screen ----------

// From 18:00 the message is about tomorrow, so there is a night to get ready.
const evening = ({ minutes }) => minutes >= 18 * 60;

// The trains and the taps of one day in plain words. Taps from an audience are left out: they are a demo.
function dayMessage() {
  const clock = cafeNow(now()), date = evening(clock) ? addDays(clock.date, 1) : clock.date;
  const arrivals = timetable(data.trains, place.nearestStation, date).arrive;
  const rows = trainsToday(counted().filter(v => isDemo || !v.demo), { date, minutes: 0 }, { arrivals });
  const people = rows.reduce((sum, r) => sum + r.people, 0);
  return [
    `${pick(place.name)}: ${dateText(date)}`,
    isDemo && t('board.example'),
    arrivals.length > 0 && t('owner.msgTrains', { times: arrivals.map(time).join(' · ') }),
    people ? t('owner.msgPeople', { people: group(people) }) : t('owner.msgNobody'),
    ...rows.filter(r => r.people).map(r => t('owner.row', { train: rowName(r), people: group(r.people), time: time(r.around) })),
    people > 0 && advice(),
    people > 0 && t('owner.msgReady'),
  ].filter(Boolean).join('\n');
}

// The phone's own share sheet, or WhatsApp. We send nothing ourselves, and the board's private link is not in it.
async function sendDay() {
  const text = dayMessage();
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (error) { if (error?.name === 'AbortError') return; } }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

// "We're ready" beside a train: one tap, and everyone coming off it sees it on their phone (js/coming.js).
let answering = false;
function readyButton(r) {
  const train = r.train % 1440 + (r.car ? 1440 : 0); // js/visits.js readyKey
  const on = readyFor.includes(train);
  return el('button', { class: `ready${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), 'data-train': String(train),
    'aria-label': `${t(on ? 'owner.readySaid' : 'owner.ready')}: ${rowName(r)}`, onclick: async () => {
      if (answering) return;
      answering = true;
      try { await post.ready(train, !on); say(t(on ? 'owner.readyOff' : 'owner.readySaid')); } catch { say(t('board.notSaved'), true); }
      answering = false;
      $('owner-sum').querySelector(`.ready[data-train="${train}"]`)?.focus({ preventScroll: true });
    } }, icon(on ? 'check' : 'cup'), t(on ? 'owner.readySaid' : 'owner.ready'));
}

// ---------- Open, Busy or Closed today ----------

// Three big buttons and one short line. Visitors planning today see it (js/owner-news.js), and their plan
// leaves out a place that says it is closed. It is gone at 4 in the morning, like the day's visits.
const saidToday = () => (said && cafeNow(said.at).date === cafeNow(now()).date ? said : null);
const saidTime = ms => time(Math.floor(dubaiMinutes(ms, dubaiDate(ms))));

// Drawn again only when the language changes, keeping whatever the owner has typed.
function drawToday() {
  const box = $('today');
  const typed = $('say-note')?.value ?? saidToday()?.note ?? '';
  box.replaceChildren(
    el('h3', { id: 'today-title' }, t('ownerSays.title')),
    el('div', { class: 'say-buttons', role: 'group', 'aria-labelledby': 'today-title' },
      STATUSES.map(status => el('button', { class: `say ${status}`, type: 'button', 'data-status': status, 'aria-pressed': 'false', onclick: () => tell(status) },
        icon('check'), el('span', {}, t(`ownerSays.${status}`))))),
    el('form', { class: 'say-note', onsubmit: event => { event.preventDefault(); tell(saidToday()?.status ?? null); } },
      el('label', { for: 'say-note' }, t('ownerSays.noteLabel')),
      el('div', { class: 'say-row' },
        // no maxLength: the browser counts an emoji as two and cuts a long paste without a word
        el('input', { id: 'say-note', type: 'text', value: typed, placeholder: t('ownerSays.notePlaceholder'),
          dir: 'auto', autocomplete: 'off', 'aria-describedby': 'say-left', oninput: noteTyped }),
        el('button', { class: 'say-save', type: 'submit' }, t('ownerSays.save'))),
      el('p', { class: 'say-left', id: 'say-left' })),
    el('p', { class: 'say-now', id: 'say-now' }),
    el('p', { class: 'owner-note' }, t('ownerSays.intro')));
  goodNote = typed;
  showToday();
}

// Put a line in the box from our side (the server's copy, or what was saved).
function setNote(text) {
  $('say-note').value = goodNote = text;
  tooLong = false;
}

// Characters are counted as the server counts them (an emoji is one). Anything that would go over
// NOTE_MOST is not taken at all, and the line under the box says why: nothing is ever cut silently.
function noteTyped() {
  const box = $('say-note');
  tooLong = [...box.value].length > NOTE_MOST;
  if (tooLong) {
    const at = Math.max(0, (box.selectionStart ?? goodNote.length) - (box.value.length - goodNote.length));
    box.value = goodNote;
    box.setSelectionRange(at, at);
    say(t('noteTooLong', { n: NOTE_MOST }));
  } else goodNote = box.value;
  showToday();
}

// Which button is pressed, the characters left, and what visitors see now. Cheap, so draw() calls it every second.
function showToday() {
  if (!$('say-note')) return;
  const today = saidToday();
  for (const button of $('today').querySelectorAll('[data-status]')) button.setAttribute('aria-pressed', String(today?.status === button.dataset.status));
  const n = Math.max(0, NOTE_MOST - [...$('say-note').value].length);
  const left = [t('ownerSays.left', { n }), tooLong && t('noteTooLong', { n: NOTE_MOST })].filter(Boolean).join(' · ');
  if ($('say-left').textContent !== left) $('say-left').textContent = left;
  $('say-left').classList.toggle('over', tooLong);
  put($('say-now'), JSON.stringify([today, language()]), today
    ? [el('span', {}, t('ownerSays.now', { status: t(`ownerSays.${today.status}`), time: saidTime(today.at) })), today.note && ' ', today.note && el('q', { dir: 'auto' }, today.note)]
    : [t('ownerSays.none')]);
}

async function tell(status) {
  if (!status) { say(t('ownerSays.pickFirst'), true); return; }
  const note = cleanNote($('say-note').value);
  if (telling || note === null || !post.tell) return;
  telling = true;
  try {
    said = await post.tell(status, note, now()); // our server keeps its own time; the demo uses the board's
    setNote(said.note);
    say(t('ownerSays.saved', { status: t(`ownerSays.${status}`) }));
  } catch { say(t('ownerSays.failed'), true); }
  telling = false;
  showToday();
}

// ---------- audience mode: a QR code for join.html ----------

// The link the audience opens. In the example it carries this stage's room, so it only works in this
// browser. On our server it carries the short code that lets demo taps in for half an hour.
function joinLink() {
  const url = new URL('join.html', location.href);
  url.search = '';
  url.hash = '';
  if (isDemo) url.search = new URLSearchParams({ demo: 1, room: params.get('room') ?? '', lang: language(), ...(params.get('day') && { day: params.get('day') }) });
  else url.hash = new URLSearchParams({ place: place.id, door: door.door });
  return url.href;
}

async function showQr() {
  if (!isDemo) {
    try { door = await post.audience(true); } catch { say(t('audience.failed'), true); return; }
  }
  drawQr();
  if (!$('qr-box').open) $('qr-box').showModal();
}

async function hideQr() {
  try { await post.audience(false); door = null; $('qr-box').close(); say(t('audience.hidden')); } catch { say(t('audience.failed'), true); }
}

function drawQr() {
  const href = joinLink();
  const local = !isDemo && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const until = door && Math.floor(dubaiMinutes(door.until, dubaiDate(door.until)));
  $('qr-box').replaceChildren(...[
    el('h2', { id: 'qr-title' }, t('audience.title')),
    el('div', { class: 'qr-code' }, qrSvg(href, t('audience.code', { link: href }))),
    el('p', { class: 'qr-link', dir: 'ltr', lang: 'en' }, href),
    el('p', {}, t('audience.intro')),
    door && el('p', {}, t('audience.until', { time: time(until) })),
    (isDemo || local) && el('p', { class: 'qr-warn' }, t(isDemo ? 'audience.demoOnly' : 'audience.localOnly')),
    el('div', { class: 'qr-actions' },
      isDemo && el('a', { class: 'qr-button', href, target: '_blank', rel: 'noopener' }, t('audience.openHere')),
      door && el('button', { class: 'qr-button', type: 'button', onclick: hideQr }, t('audience.hide')),
      el('button', { class: 'qr-button main', type: 'button', onclick: () => $('qr-box').close() }, t('close'))),
  ].filter(Boolean));
}

function drawTrouble() {
  if (performance.now() < loudUntil) return; // a message is still being read
  const key = `${trouble}${language()}`;
  const box = $('trouble');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.hidden = !trouble;
  box.textContent = !trouble ? '' : trouble === 'badKey' ? t('board.badKey')
    : [t('board.lost'), heardAt && t('board.lostSince', { time: time(Math.floor(dubaiMinutes(heardAt, dubaiDate(heardAt)))) })].filter(Boolean).join(' ');
  drawTools();
}

// The words that only change with the language.
function drawWords() {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  const name = pick(place?.name) || t('appName');
  document.title = `${t('board.title')} · ${name}`;
  $('place').textContent = name;
  // the example's cafe and visitors are made up: say so under its name
  Object.assign($('demo-tag'), { hidden: !isDemo, textContent: t(LOOK ? 'board.look' : 'board.example') });
  Object.assign($('yes'), { hidden: !LOOK, textContent: LOOK && !FROM_APP ? t('board.lookYes') : '' }); // what an interested owner does next
  if (LOOK && FROM_APP) $('yes').replaceChildren(el('a', { href: `mine.html?for=screen&lang=${language()}` }, t('biz.screenWant')));
  $('owner-title').textContent = t('owner.title');
  $('tell-word').textContent = t('ownerSays.title');
  $('more-word').textContent = t('owner.more');
  if (place) { drawToday(); checkin.draw(); }
  $('heads').replaceChildren(...['time', 'people', 'train', 'when'].map(word => el('span', { class: word }, t(`board.${word}`))), el('span', {}));
  delete $('trouble').dataset.key;
  draw();
  drawTools();
  if ($('qr-box').open) drawQr();
  drawScore();
}

function drawTools() {
  const tool = (name, word, action, extra = {}) => el('button', { class: 'tool-button', type: 'button', onclick: action, ...extra }, icon(name), el('span', {}, t(word)));
  const state = trouble ? 'lost' : visits ? 'live' : 'wait';
  const other = language() === 'en' ? 'ar' : 'en';
  const minutes = cafeNow(now()).minutes;
  const hasStale = counted().some(v => !isHidden(v, minutes) && isStale(v, minutes));
  $('tools').replaceChildren(...[
    isDemo && parent === window && backLink('./', true), // the example only: a cafe's own screen stays where it is
    el('p', { class: `dot ${state}` }, trouble ? '' : t(visits ? 'board.live' : 'board.connecting')),
    !LOOK && tool(sound.audible() ? 'sound' : 'mute', 'board.sound', () => sound.toggle(), { class: 'tool-button sound', 'aria-pressed': String(sound.audible()), 'data-sound': '' }),
    !LOOK && tool(voice.on() ? 'voice' : 'novoice', 'board.sound', () => voice.toggle(), { class: 'tool-button voice', 'aria-pressed': String(voice.on()), hidden: !voice.ready() }),
    // with a bad key these cannot work either
    post.counts && trouble !== 'badKey' && tool('download', 'board.counts', download),
    !LOOK && place && trouble !== 'badKey' && (isDemo ? parent === window : post.audience) && tool('qr', 'audience.show', showQr, { class: 'tool-button qr' }),
    hasStale && tool('clear', 'board.clearOld', clearOld),
    // its name is the word you see, for voice control (the same as the app's)
    el('button', { class: 'lang', type: 'button', lang: other, title: t('otherLanguage'), onclick: () => {
      setLanguage(other);
      save('boardLang', other);
      drawWords();
      parent.postMessage({ type: 'lang', lang: other }, '*');
      $('tools').querySelector('.lang').focus();
    } }, other === 'ar' ? 'عربي' : 'EN'),
  ].filter(Boolean));
  const name = $('tools').querySelector('.voice span');
  if (name) name.textContent = name.parentNode.title = speakWord('voice');
}

// ---------- guests check in: the changing code (js/proof.js) ----------

const checkin = makeCheckin({
  box: $('checkin'),
  ask: () => post.code(),
  link: code => hereLink(location.href, place.id, code, isDemo),
  warn: () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && t('audience.localOnly'),
  scan: isDemo ? async () => {
    try { await post.scan(cafeNow(now())); } catch (error) { say(error.why === 'early' ? waitText(error.visit) : proofWord('nobody'), true); }
  } : null,
  opened: on => save('checkin', on),
});

// ---------- news ----------

// Read out quietly for people using a screen reader. Loud also shows it, for things you must know.
let loudUntil = 0;
function say(text, loud = false) {
  $('say').textContent = text;
  loudUntil = loud ? performance.now() + 5000 : 0;
  if (!loud) return;
  $('trouble').dataset.key = '';
  $('trouble').hidden = false;
  $('trouble').textContent = text;
  setTimeout(draw, 5000);
}

function hear(list, ready = [], thought = reviews) {
  readyFor = ready;
  reviews = thought;
  const before = visits && new Map(visits.map(v => [v.key, v]));
  const first = visits === null;
  if (first && !isDemo) save('board', { place: place.id, key: link.get('key') }); // the link works: remember it on this phone
  visits = list;
  trouble = null;
  heardAt = now();
  // a hidden old row comes back if its time or group changes, or if it is marked here
  for (const [key, sig] of hidden) {
    const v = list.find(x => x.key === key);
    if (!v || v.came || oldSig(v) !== sig) hidden.delete(key);
  }
  if (before) {
    const today = cafeNow(now()).date;
    const told = v => (v.date === today ? '' : `${dateText(v.date)}: `) + sentence(v);
    const changed = v => ['date', 'people', 'expected', 'trainIn', 'trainHome'].some(k => before.get(v.key)[k] !== v[k]);
    const news = [
      ...list.filter(v => !before.has(v.key)).map(v => ['sayNew', v]),
      ...list.filter(v => before.has(v.key) && changed(v)).map(v => ['sayChanged', v]),
    ];
    const gone = [...before.values()].filter(v => v.date >= today && !list.some(x => x.key === v.key));
    for (const [, v] of news) glow(v.key);
    for (const v of gone) if (v.date === today) point(readyKey(v), 'down');
    for (const [, v] of news) if (v.date === today) {
      const was = before.get(v.key), more = was && was.date === today && readyKey(was) === readyKey(v) ? v.people - was.people : 1;
      if (more) point(readyKey(v), more > 0 ? 'up' : 'down');
    }
    const checked = list.filter(v => v.scanned && before.has(v.key) && !before.get(v.key).scanned); // a guest has just scanned our code
    for (const v of checked) glow(v.key);
    if (news.length) { sound.play('ding'); shine(); } else if (gone.length) sound.play('leave'); else if (checked.length) sound.play('success');
    voice.arrived(list.filter(v => !before.has(v.key) && !notCounted.has(skipSig(v))), list, today);
    const words = [...[...news, ...gone.map(v => ['sayGone', v])].map(([word, v]) => t(`board.${word}`, { line: told(v) })), ...checked.map(v => proofWord('sayHere', { line: told(v) }))];
    if (words.length) say(words.join('. '));
  }
  draw();
  if (first) drawTools();
}

// An arrow beside a train's number for a moment: more people, or fewer. It needs no reading.
function point(train, way) {
  const mark = { way };
  turned.set(train, mark);
  onceSeen(() => { if (turned.get(train) === mark) { turned.delete(train); draw(); } });
}

function glow(key) {
  const mark = {};
  glowing.set(key, mark);
  onceSeen(() => { if (glowing.get(key) === mark) { glowing.delete(key); draw(); } });
}

// The moment starts when somebody can see the page: news from while another app was open still shows on return.
function onceSeen(done) {
  if (document.hidden) document.addEventListener('visibilitychange', () => onceSeen(done), { once: true });
  else setTimeout(done, FRESH);
}

// The whole sign lights up for a moment.
function shine() {
  const sign = $('sign');
  sign.classList.remove('shine');
  void sign.offsetWidth; // so the light can start again if it is still on
  sign.classList.add('shine');
}

// "Is it working?": asked for once a cafe day, because only finished days count. null: not heard yet.
let days = null, daysFor = null;
async function loadDays() {
  const today = cafeNow(now()).date;
  if (isDemo) days = EXAMPLE_DAYS;
  else if (post.counts && daysFor !== today && trouble === null) {
    daysFor = today;
    days = await post.counts().catch(() => { daysFor = null; return days; });
  }
  drawScore();
}

function drawScore() {
  const early = days && scoreDays(days, cafeNow(now()).date).result === 'few'; // nothing to say yet, so the owner isn't shown empty bars
  $('score').hidden = !days || early || trouble === 'badKey' || LOOK || STAGED; // made-up results would look like a promise
  if (days && !early) $('score').replaceChildren(...scoreCard(days, cafeNow(now()).date, isDemo));
}

async function download() {
  try {
    const text = countsFile(await post.counts());
    // the same columns as evidence/visits-days.csv, so scripts/claim1.js reads it as it is
    const file = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `visits-days-${place.id}.csv` });
    file.click();
    setTimeout(() => URL.revokeObjectURL(file.href), 1000);
  } catch { say(t('board.lost'), true); }
}

// Rows for people who are long past their expected time are only clutter. Hide them from the live
// board; the phone still has its visit, and the day's totals still remember them. If the time or
// the group changes, the row comes back.
function clearOld() {
  const minutes = cafeNow(now()).minutes;
  for (const v of visits ?? []) if (isStale(v, minutes)) hidden.set(v.key, oldSig(v));
  staleShown = false;
  say(t('board.cleared'));
  draw();
  drawTools();
  $('tools').querySelector('.sound')?.focus();
}

// ---------- start ----------

const clockFlaps = timeFlaps();

async function start() {
  const wantedLang = params.get('lang');
  setLanguage(wantedLang ?? load('boardLang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  addEventListener('message', event => {
    const lang = event.data?.lang;
    if (event.source === window || event.data?.type !== 'lang' || !['en', 'ar'].includes(lang)) return;
    setLanguage(lang);
    save('boardLang', lang);
    drawWords();
  });
  document.body.classList.toggle('look-owner', LOOK);
  startDemo();
  $('clock').append(clockFlaps.node);
  buildScene($('view'));
  setHour($('view'), (cafeNow(now()).minutes % 1440) / 60);

  // the address lost its ending (a closed tab, a bookmark): use the board this phone opened last
  const kept = !isDemo && !link.get('key') && load('board');
  if (kept) { link.set('place', kept.place); link.set('key', kept.key); }
  const wait = ms => new Promise(done => setTimeout(done, ms));
  let loaded = await loadData().catch(() => null);
  if (!loaded) { // a weak signal is not a bad link: say so, and keep trying
    trouble = 'lost';
    drawWords();
    started();
    while (!loaded) { await wait(RETRY); loaded = await loadData().catch(() => null); }
    trouble = null;
  }
  const find = () => loaded.places.find(p => p.id === link.get('place')) ?? null;
  // a place added today may be missing from the list this phone saved earlier: the first look renews it, so look twice
  if (!isDemo && link.get('key') && !find()) { await wait(RETRY); loaded = await loadData().catch(() => loaded); }
  data = isDemo ? withExample(loaded) : loaded; // the made-up cafe borrows a real neighbour's drives
  place = isDemo ? exampleCafe : find();
  if (!place) trouble = 'badKey';
  calendar = await fetch('data/calendar.json').then(r => r.json()).catch(() => null);
  if (calendar) liwaWeather(calendar).then(w => { weather = w; draw(); });
  $('qr-box').addEventListener('close', () => $('tools').querySelector('.qr')?.focus());
  drawWords();
  started(); // the board, or its "bad link" message, is on screen
  if (!place) return;

  post.watch({
    place: place.id, key: link.get('key'), show: hear,
    // what this board said today, from our server after a reload (or nothing, after the stage's "Start again")
    said: news => {
      if (telling) return;
      // so another tap keeps the line, also one saved on another phone; a line being typed here stays
      const old = said?.note ?? '';
      if (news && news.note !== old && $('say-note').value === old) setNote(news.note);
      said = news;
      showToday();
    },
    lost: why => {
      trouble = why === 'key' ? 'badKey' : 'lost';
      if (why === 'key' && load('board')?.key === link.get('key')) save('board', null); // this link was stopped
      draw();
    },
    // our server, or the demo's phone, says what time it really is
    clock: ms => { const got = Date.now(); usePretendClock(() => ms + Date.now() - got); draw(); },
  });
  if (load('checkin') === true) $('checkin').open = true; // as the owner left it, so a wall screen shows it again after a reload
  if (LOOK) LOOK_VISITS.forEach(v => post.add(v));
  setInterval(draw, 1000);
  loadDays();
  setInterval(loadDays, 60000);
  setInterval(() => setHour($('view'), (cafeNow(now()).minutes % 1440) / 60), 60000);
  keepAwake();
  setInterval(keepAwake, 10000);
}

// Ask the tablet not to switch its screen off. The system can take this back (a low battery), so keep asking.
let awake = null, asking = false;
async function keepAwake() {
  if (document.hidden || asking || (awake && !awake.released)) return;
  asking = true;
  awake = await navigator.wakeLock?.request('screen').catch(() => null);
  asking = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { keepAwake(); if (place) draw(); } });
addEventListener('hashchange', () => location.reload()); // a new link

start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
