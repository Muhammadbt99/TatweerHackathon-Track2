// Host anything (together.html): what's on, a form to host, the guest's answer, and the host's arrivals screen.
// The address decides which: #new, #g=<id> for guests, #g=<id>&key=<key> for the host. The part after # is never
// sent to our server, so the host's key stays out of its logs.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, peopleText, dateText, nextDayText, pick } from './words.js';
import { isDemo, keepLang, load, save, started } from './store.js';
import { loadData } from './data.js';
import { timetable } from './planner.js';
import { addDays, clockText, dubaiDate, toMinutes } from './time.js';
import { giveCalendar } from './ics.js';
import { qrSvg } from './qr.js';
import { buildScene, setHour } from './scene.js';
import { EXAMPLE, KINDS, MOST, NEEDS, STATUSES, byArrival, calendarOf, example, exampleDay, homeAfter, isOver, newGuest, readHash, readWants, server, trainsFor, wrongField } from './together.js';

const $ = id => document.getElementById(id);
const w = (key, vars) => t(`together.${key}`, vars);
const LOOK_AGAIN = 3000;
let data = null, them = server, timer = null, visit = 0, demoHosted = [], demoGoing = [];

const kept = name => (isDemo ? (name === 'hosted' ? demoHosted : demoGoing) : load(name) ?? []);
const keep = (name, list) => { if (!isDemo) save(name, list); else if (name === 'hosted') demoHosted = list; else demoGoing = list; };
const linkTo = (id, key) => { const url = new URL(location.pathname, location.origin); if (isDemo) url.searchParams.set('demo', '1'); return `${url}#g=${id}${key ? `&key=${key}` : ''}`; };
const whenText = g => `${dateText(g.date)} · ${w('starts', { time: clockText(g.begin) })}`;
const howText = train => (train === null ? w('ask.road') : w('ask.train', { time: clockText(train) }));
const say = (text, bad = false) => { $('news').textContent = text; $('news').className = `to-news${bad ? ' bad' : ''}`; };
const failed = error => say(w(`problem.${error.why ?? 'offline'}`), true);
const big = (text, onclick, more = {}) => el('button', { class: 'big', type: 'button', onclick, ...more }, text);
const plain = (text, onclick, name) => el('button', { class: 'to-plain', type: 'button', onclick }, name && icon(name), text);

async function copy(text) {
  try { await navigator.clipboard.writeText(text); say(t('copied')); }
  catch { prompt('', text); }
}

function stepper(value, low, high, label, changed) {
  const out = el('output', { class: 'to-n', 'aria-live': 'polite' }, String(value));
  const step = by => { value = Math.min(high, Math.max(low, value + by)); out.textContent = String(value); less.disabled = value <= low; more.disabled = value >= high; changed(value); };
  const less = el('button', { class: 'to-step', type: 'button', 'aria-label': `${w('ask.fewer')}: ${label}`, disabled: value <= low, onclick: () => step(-1) }, icon('minus'));
  const more = el('button', { class: 'to-step', type: 'button', 'aria-label': `${w('ask.more')}: ${label}`, disabled: value >= high, onclick: () => step(1) }, icon('plus'));
  return el('div', { class: 'to-stepper', role: 'group', 'aria-label': label }, less, out, more);
}

// Buttons where one (or, with `many`, any number) can be on.
function chips(options, chosen, label, changed, many = false) {
  const on = new Set(many ? chosen : [chosen]);
  const row = el('div', { class: 'to-chips', role: 'group', 'aria-label': label }, options.map(([value, text]) =>
    el('button', { type: 'button', 'aria-pressed': String(on.has(value)), onclick: e => {
      if (many) { if (on.has(value)) on.delete(value); else on.add(value); } else { on.clear(); on.add(value); }
      [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', String(on.has(options[i][0]))));
      e.currentTarget.focus();
      changed(many ? [...on] : value);
    } }, text)));
  return row;
}

const card = (g, href) => el('li', {}, el('a', { class: 'to-card', href },
  el('span', { class: 'to-kind' }, w(`kinds.${g.kind}`)), el('strong', {}, g.title),
  el('span', {}, whenText(g)), el('span', {}, g.place),
  el('b', {}, w('coming', { people: peopleText(g.coming) }), g.status !== 'on' && ` · ${w(`statuses.${g.status}`)}`)));
const small = (title, date, href) => el('li', {}, el('a', { class: 'to-small', href }, el('strong', {}, title), el('span', {}, dateText(date)), icon('go')));

// The last train home, under the time it starts: an evening that ends after it would leave guests stranded.
function homeLine(station, date, begin) {
  const place = data?.stations.find(s => s.id === station);
  if (!place || begin === null || !/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  const { known, last, be } = homeAfter(timetable(data.trains, station, date), begin), next = last !== null && known && nextDayText(last);
  if (!known) return el('p', { class: 'to-home none' }, icon('train'), el('span', {}, w('home.unknown')));
  if (last === null) return el('p', { class: 'to-home bad' }, icon('train'), el('span', {}, w('home.never')));
  return el('p', { class: 'to-home' }, icon('train'), el('span', {}, el('strong', {}, w('home.last', { time: clockText(last) }), next && ` (${next})`), '. ', w('home.be', { station: pick(place.name), time: clockText(be) })));
}

// ---------- 1. what's on ----------
// What the Liwa Festival has today: names only, because no times are published (data/places.json, events).
function festivalCard(today) {
  const names = isDemo ? [] : [...new Set((data?.events ?? []).filter(e => today >= e.from && today <= e.to).map(e => pick(e.name)))];
  return names.length ? el('li', { class: 'to-none to-fest' }, el('strong', {}, w('festival')), el('ul', {}, names.map(n => el('li', {}, n)))) : null;
}
async function hub(mine) {
  const today = dubaiDate(Date.now()), hosted = kept('hosted').filter(g => g.date >= addDays(today, -7)), going = kept('going').filter(g => g.date >= today);
  const list = el('ul', { class: 'to-cards' });
  $('page').replaceChildren(
    el('h1', {}, w('title')), el('p', { class: 'gap-lede' }, w('lede')),
    el('a', { class: 'big', href: '#new' }, w('make')),
    ...(hosted.length ? [el('h2', {}, w('yours')), el('ul', { class: 'to-smalls' }, hosted.map(g => small(g.title, g.date, `#g=${g.id}&key=${g.key}`)))] : []),
    ...(going.length ? [el('h2', {}, w('going')), el('ul', { class: 'to-smalls' }, going.map(g => small(g.title, g.date, `#g=${g.id}`)))] : []),
    el('h2', {}, w('list')), list,
    ...(isDemo ? [el('p', { class: 'to-example' }, plain(w('host.title'), () => { location.hash = `g=${EXAMPLE.id}&key=${EXAMPLE.key}`; }, 'board'))] : []));
  try {
    const all = await them.list();
    if (mine !== visit) return;
    const fest = festivalCard(today), cards = [fest, ...all.map(g => card(g, `#g=${g.id}`))].filter(Boolean);
    list.replaceChildren(...(cards.length ? cards : [el('li', { class: 'to-none' }, w('none'))]));
  } catch (error) { if (mine === visit) { list.replaceChildren(...[festivalCard(today), el('li', { class: 'to-none' }, w(`problem.${error.why ?? 'offline'}`))].filter(Boolean)); } }
}

// ---------- 2. the form ----------
function form() {
  const today = dubaiDate(Date.now());
  let kind = 'learn';
  const field = (name, input, hint) => el('label', { class: 'to-field' }, el('span', {}, w(`form.${name}`)), input, hint && el('small', {}, hint));
  const title = el('input', { type: 'text', required: true, placeholder: w('form.titleHint'), dir: 'auto' });
  const place = el('input', { type: 'text', required: true, dir: 'auto' });
  const day = el('input', { type: 'date', min: today, max: addDays(today, MOST.days), value: addDays(today, 1), required: true });
  const begin = el('input', { type: 'time', value: '10:00', required: true });
  const station = el('select', {}, (data?.stations ?? []).filter(s => s.status === 'open').map(s => el('option', { value: s.id }, pick(s.name))), el('option', { value: '' }, w('form.noStation')));
  const seats = el('input', { type: 'number', min: 1, max: MOST.seats, inputMode: 'numeric' });
  const note = el('textarea', { rows: 2, dir: 'auto' });
  const wants = el('textarea', { rows: 3, placeholder: w('form.wantsHint'), dir: 'auto' });
  const open = el('input', { type: 'checkbox' });
  const home = el('div', { role: 'status' }), showHome = () => home.replaceChildren(...[homeLine(station.value, day.value, toMinutes(begin.value || 'x'))].filter(Boolean));
  for (const input of [day, begin, station]) input.addEventListener('input', showHome);
  const send = el('button', { class: 'big', type: 'submit' }, w('form.send'));
  const fields = { title, place, date: day, begin, seats, note, wants, link: note };
  // The limits are said only to someone who goes over one, while they type.
  const tooLong = name => fields[name].value.trim().length > MOST[name] && w({ title: 'wrong.titleLong', place: 'wrong.placeLong', note: 'wrong.note' }[name]);
  const typed = () => { const long = ['title', 'place', 'note'].map(tooLong).find(Boolean); say(long || '', Boolean(long)); };
  for (const input of [title, place, note]) input.addEventListener('input', typed);
  const submit = async e => {
    e.preventDefault();
    const body = { title: title.value.trim(), kind, place: place.value.trim(), date: day.value, begin: toMinutes(begin.value || 'x'), station: station.value,
      seats: seats.value === '' ? 0 : Number(seats.value), note: note.value.trim(), wants: readWants(wants.value), open: open.checked };
    const wrong = wrongField(body, today);
    if (wrong) { say((['title', 'place', 'note'].includes(wrong) && tooLong(wrong)) || w(`wrong.${wrong}`), true); fields[wrong]?.focus(); return; }
    send.disabled = true;
    try {
      const { id, key } = await them.make(body);
      keep('hosted', [{ id, key, title: body.title, date: body.date }, ...kept('hosted')].slice(0, 30));
      location.hash = `g=${id}&key=${key}`;
    } catch (error) { failed(error); send.disabled = false; }
  };
  $('page').replaceChildren(el('h1', {}, w('make')), el('form', { class: 'to-form', noValidate: true, onsubmit: submit },
    field('title', title),
    el('div', { class: 'to-field' }, el('span', {}, w('form.kind')), chips(KINDS.map(k => [k, w(`kinds.${k}`)]), kind, w('form.kind'), k => { kind = k; })),
    field('place', place), el('div', { class: 'to-two' }, field('date', day), field('begin', begin)), field('station', station), home,
    field('seats', seats), field('wants', wants), field('note', note),
    el('label', { class: 'to-check' }, open, el('span', {}, el('strong', {}, w('form.open')), el('small', {}, w('form.openWhy')))),
    send, el('p', { class: 'gap-note' }, w('form.private'))));
  showHome();
}

// ---------- 3. the guest ----------
async function guest(id, mine) {
  let g;
  try { g = await them.look(id); } catch (error) { if (mine === visit) { gone(error); } return; }
  if (mine !== visit) return;
  const had = kept('going').find(x => x.id === id), over = isOver(g, Date.now());
  const head = [el('p', { class: 'to-kind' }, w(`kinds.${g.kind}`)), el('h1', { dir: 'auto' }, g.title),
    el('p', { class: 'to-when' }, whenText(g)), el('p', { class: 'to-where', dir: 'auto' }, icon('pin'), g.place),
    (g.status !== 'on' || g.say) && el('p', { class: `to-status ${g.status}` }, el('strong', {}, w(`statuses.${g.status}`)), g.say && el('span', { dir: 'auto' }, g.say)),
    g.note && el('p', { class: 'to-note', dir: 'auto' }, g.note),
    !over && homeLine(g.station, g.date, g.begin),
    el('p', { class: 'to-count' }, w('coming', { people: peopleText(g.coming) }), g.seats > 0 && el('small', {}, w('of', { n: g.seats })))].filter(Boolean);
  const after = () => el('div', { class: 'to-buttons' },
    plain(w('calendar'), () => giveCalendar(calendarOf(g, isDemo ? '' : linkTo(id), language()), 'qadimoon.ics'), 'bell'),
    g.station && el('a', { class: 'to-plain', href: `./?${isDemo ? 'demo=1&' : ''}lang=${language()}#train` }, icon('train'), w('plan')),
    plain(w('share'), () => shareIt(g, id), 'share'));

  const done = answer => $('page').replaceChildren(...head,
    el('section', { class: 'to-done' }, icon('check'), el('h2', {}, w('sent')), el('p', {}, w('sentAs', { people: peopleText(answer.people), how: howText(answer.train) })),
      !over && g.status !== 'off' && plain(w('changeIt'), () => ask(answer)),
      plain(w('ask.cancel'), async () => {
        try { await them.leave(id, answer.guest); keep('going', kept('going').filter(x => x.id !== id)); await guest(id, mine); say(w('cancelled')); } catch (error) { failed(error); }
      })), after());

  const ask = was => {
    const trains = data && g.station ? trainsFor(timetable(data.trains, g.station, g.date).arrive, g.begin) : [];
    const answer = { people: was?.people ?? 2, train: was && (was.train === null || trains.includes(was.train)) ? was.train : trains.at(-1) ?? null, needs: was?.needs ?? [], brings: g.wants.map((_, i) => was?.brings[i] ?? 0) };
    const send = big(was ? w('ask.change') : w('ask.send'), async () => {
      const guestId = was?.guest ?? newGuest();
      send.disabled = true;
      try {
        await them.come(id, guestId, answer);
        const said = { ...answer, guest: guestId };
        keep('going', [{ id, guest: guestId, title: g.title, date: g.date, answer }, ...kept('going').filter(x => x.id !== id)].slice(0, 30));
        g = await them.look(id).catch(() => g);
        if (mine !== visit) return;
        head[head.length - 1].firstChild.textContent = w('coming', { people: peopleText(g.coming) });
        say(''); done(said); $('main').focus();
      } catch (error) { failed(error); send.disabled = false; }
    });
    // the lift is the one most guests ask for: the rest wait behind a tap
    const needChips = mine => chips(NEEDS.filter(mine).map(n => [n, w(`needs.${n}`)]), answer.needs.filter(mine), w('ask.needs'), v => { answer.needs = [...answer.needs.filter(n => !mine(n)), ...v]; }, true);
    $('page').replaceChildren(...head, el('section', { class: 'to-ask' }, el('h2', {}, w('ask.title')),
      el('h3', {}, w('ask.people')), stepper(answer.people, 1, MOST.party, w('ask.people'), n => { answer.people = n; }),
      el('h3', {}, w('ask.how')), chips([...trains.map(m => [m, howText(m)]), [null, w('ask.road')]], answer.train, w('ask.how'), v => { answer.train = v; }),
      ...(g.wants.length ? [el('h3', {}, w('ask.bring')), el('ul', { class: 'to-wants' }, g.wants.map((want, i) => {
        const left = Math.max(0, want.many - g.brought[i] + (was?.brings[i] ?? 0));
        return el('li', {}, el('span', { dir: 'auto' }, el('strong', {}, want.what), el('small', {}, left ? w('ask.left', { n: left }) : w('ask.done'))),
          (left > 0 || answer.brings[i] > 0) && stepper(answer.brings[i], 0, Math.max(left, answer.brings[i]), want.what, n => { answer.brings[i] = n; }));
      }))] : []),
      el('h3', {}, w('ask.needs')), needChips(n => n === 'lift'),
      el('details', { class: 'to-more', open: answer.needs.some(n => n !== 'lift') }, el('summary', {}, w('ask.else')), needChips(n => n !== 'lift')), el('p', { class: 'gap-note' }, w('ask.needsWhy')),
      send, el('p', { class: 'gap-note' }, w('ask.note'))));
  };
  if (had) done({ ...had.answer, guest: had.guest });
  else if (over || g.status === 'off' || g.status === 'full') $('page').replaceChildren(...head, after());
  else ask(null);
}

async function shareIt(g, id) {
  const url = linkTo(id);
  if (navigator.share) { try { await navigator.share({ title: g.title, url }); return; } catch (error) { if (error.name === 'AbortError') return; } }
  copy(url);
}

function gone(error) {
  $('page').replaceChildren(el('h1', {}, w('title')), el('p', { class: 'gap-lede' }, w(`problem.${error.why ?? 'offline'}`)), el('a', { class: 'big', href: '#' }, w('list')));
}

// ---------- 4. the host's screen ----------
async function host(id, key, mine) {
  let g;
  try { g = await them.screen(id, key); } catch (error) { if (mine === visit) gone(error); return; }
  if (mine !== visit) return;
  if (!isDemo && !kept('hosted').some(x => x.id === id)) keep('hosted', [{ id, key, title: g.title, date: g.date }, ...kept('hosted')].slice(0, 30)); // opened from the kept address
  const live = el('div', { class: 'to-live' }), lost = el('p', { class: 'to-lost', role: 'status' });
  const approval = el('p', { role: 'status' }); // a host who asked to be public: are we still looking at it, or can everyone see it?
  let status = g.status, before = '', told = null;
  const sayApproval = () => {
    const is = !g.open || isOver(g, Date.now()) ? '' : g.listed ? 'listed' : 'waiting';
    if (is === told) return;
    told = is;
    approval.hidden = !is;
    approval.className = `to-approval${is === 'listed' ? ' yes' : ''}`;
    approval.replaceChildren(...(is ? [icon(is === 'listed' ? 'check' : 'bell'), el('span', {}, w(`host.${is}`))] : []));
  };
  const line = el('input', { type: 'text', maxLength: MOST.note, value: g.say, dir: 'auto' });
  const draw = () => {
    const lifts = g.lifts ?? [], needs = NEEDS.filter(n => g.needs[n] && !(n === 'lift' && lifts.length)); // the pickups say it better
    const now = JSON.stringify([g.groups, lifts, g.needs, g.brought, g.status, language()]);
    if (now === before) return; // a button you are about to press stays where it is
    before = now;
    const here = g.groups.filter(x => x.came).reduce((sum, x) => sum + x.people, 0);
    const mark = x => el('button', { type: 'button', class: 'to-group', 'aria-pressed': String(x.came), onclick: async e => {
      e.currentTarget.disabled = true;
      try { await them.came(id, key, x.n, !x.came); g = await them.screen(id, key); say(''); before = ''; draw(); live.querySelector(`[data-n="${x.n}"]`)?.focus(); } catch (error) { failed(error); before = ''; draw(); }
    }, 'data-n': String(x.n) }, x.came && icon('check'), el('strong', {}, w('host.group', { n: x.people })), el('small', {}, w(x.came ? 'host.undo' : 'host.came')));
    live.replaceChildren(
      el('p', { class: 'to-total' }, el('strong', {}, String(g.coming)), el('span', {}, w('host.people'), el('small', {}, w('host.here', { n: here }), g.seats > 0 && ` · ${w('of', { n: g.seats })}`))),
      ...(g.groups.length ? byArrival(g.groups).map(row => el('section', { class: 'to-arrival' },
        el('h2', {}, icon(row.train === null ? 'car' : 'train'), row.train === null ? w('host.roadRow') : w('host.trainRow', { time: clockText(row.train) }), el('b', {}, peopleText(row.people))),
        el('div', { class: 'to-groups' }, row.groups.map(mark)))) : [el('p', { class: 'to-none' }, w('host.none'))]),
      ...(lifts.length ? [el('h2', {}, w('host.pick')), el('ul', { class: 'to-totals to-pick' }, lifts.map(x => el('li', {}, el('span', {}, x.train === null ? w('host.roadRow') : w('host.trainRow', { time: clockText(x.train) })),
        el('b', {}, peopleText(x.people), el('small', {}, x.people <= 4 ? w('host.car1') : w('host.cars', { n: Math.ceil(x.people / 4) }))))))] : []),
      ...(needs.length ? [el('h2', {}, w('host.needs')), el('ul', { class: 'to-totals' }, needs.map(n => el('li', {}, el('span', {}, w(`needs.${n}`)), el('b', {}, g.needs[n] === 1 ? w('host.group1') : w('host.groups', { n: g.needs[n] })))))] : []),
      ...(g.wants.length ? [el('h2', {}, w('host.bring')), el('ul', { class: 'to-totals' }, g.wants.map((want, i) => el('li', {}, el('span', { dir: 'auto' }, want.what), el('b', {}, w('host.brought', { n: g.brought[i], of: want.many })))))] : []));
  };
  const invite = linkTo(id);
  $('page').replaceChildren(
    el('p', { class: 'to-kind' }, w('host.title')), el('h1', { dir: 'auto' }, g.title), approval, el('p', { class: 'to-when' }, whenText(g)), el('p', { class: 'to-where', dir: 'auto' }, icon('pin'), g.place), homeLine(g.station, g.date, g.begin) ?? '', lost,
    el('div', { class: 'to-host' }, live, el('div', { class: 'to-side' },
      el('section', { class: 'to-invite' }, el('h2', {}, w('host.invite')), qrSvg(invite, w('host.scan')), el('p', {}, w('host.scan')),
        el('div', { class: 'to-buttons' }, plain(w('host.copy'), () => copy(invite), 'share'), plain(w('host.print'), () => window.print(), 'print'), plain(w('host.guest'), () => { location.hash = `g=${id}`; }, 'go')),
      ),
      el('section', { class: 'to-tell' }, el('h2', {}, w('host.news')), chips(STATUSES.map(s => [s, w(`statuses.${s}`)]), status, w('host.news'), s => { status = s; }),
        el('label', { class: 'to-field' }, el('span', {}, w('host.say')), line),
        plain(w('host.tell'), async () => { try { await them.say(id, key, status, line.value.trim()); say(w('host.told')); } catch (error) { failed(error); } }, 'bell')),
      !isDemo && el('section', { class: 'to-keep' }, el('h2', {}, w('host.keep')), el('p', {}, w('host.keepWhy')),
        el('div', { class: 'to-buttons' }, plain(w('host.keepCopy'), () => copy(linkTo(id, key))),
          plain(w('host.remove'), async () => {
            if (!confirm(w('host.removeSure'))) return;
            try { await them.remove(id, key); keep('hosted', kept('hosted').filter(x => x.id !== id)); location.hash = ''; } catch (error) { failed(error); }
          }))))));
  sayApproval();
  draw();
  const again = async () => {
    if (mine !== visit) return;
    if (!document.hidden) {
      try { const fresh = await them.screen(id, key); if (mine !== visit) return; g = fresh; lost.textContent = ''; sayApproval(); draw(); }
      catch (error) { if (mine !== visit) return; if (error.why === 'gone' || error.why === 'key') { gone(error); return; } lost.textContent = w('host.lost'); }
    }
    timer = setTimeout(again, LOOK_AGAIN);
  };
  timer = setTimeout(again, LOOK_AGAIN);
}

function draw() {
  clearTimeout(timer);
  const mine = ++visit, html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${w('title')} · ${t('appName')}`;
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('example').hidden = !isDemo;
  $('example').replaceChildren(el('strong', {}, w('example')), ' ', w('exampleWhy'));
  say('');
  const at = readHash(location.hash), inside = !!at || location.hash === '#new';
  drawBack($('brand').parentNode, './');
  if (inside) { // inside this page, Back goes to its own front
    const back = $('back'), front = back.cloneNode(true);
    Object.assign(front, { href: '#' });
    back.replaceWith(front);
  }
  if (at?.key) host(at.id, at.key, mine);
  else if (at) guest(at.id, mine);
  else if (inside) form();
  else hub(mine);
}

async function start() {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  buildScene($('view'));
  setHour($('view'), 16.5);
  data = await loadData().catch(() => null);
  const makeExample = () => {
    const s = k => w(`sample.${k}`);
    return example({ title: s('title'), kind: 'help', place: s('place'), note: s('note'), wants: [{ what: s('bags'), many: 40 }, { what: s('gloves'), many: 40 }] },
      data ? timetable(data.trains, 'liwa', exampleDay(Date.now())).arrive : []);
  };
  if (isDemo) them = makeExample();
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); if (isDemo && !demoHosted.length && !demoGoing.length) them = makeExample(); draw(); });
  addEventListener('hashchange', () => { draw(); scrollTo(0, 0); });
  draw();
  started();
}
start();
