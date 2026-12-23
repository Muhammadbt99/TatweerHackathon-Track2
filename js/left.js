// "Food left today": before closing, an owner says what food is left, how many portions, the price (or free) and
// until what time (mine.html). Visitors see it at the top of food.html, and it goes by itself at that time.
// The server keeps it with the listing (listings.py set_left).
import { el, icon } from './dom.js';
import { t, language } from './words.js';
import { now } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes, tidyTime, toMinutes } from './time.js';
import { MOST, chatLink, clearLeft, directionsLink, latinDigits, phoneLink, setLeft } from './listing.js';
import { readPrice } from './worth.js';

export const LEFT_MOST = { what: 60, n: 99 }; // listings.py checks the same

const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');

// Still there to buy? Only on its own day, and before its time: a page left open overnight shows nothing old.
export function isLeft(left, ms) {
  if (!left) return false;
  return left.date === dubaiDate(ms) && dubaiMinutes(ms, left.date) < toMinutes(left.until);
}

// "4 portions". Arabic changes the word with the number: حصة واحدة، حصتان، 4 حصص، 11 حصة.
export function portionsText(n) {
  return t(`left.portions.${n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'}`, { n: number(n) });
}

export const leftPrice = left => (left.price === 0 ? t('left.free') : t('left.each', { price: t('food.price', { n: number(left.price) }) }));

// What an owner typed, made ready to send, or the first thing that is wrong.
export function checkLeft(form, ms) {
  const what = form.what.trim();
  if (!what || what.length > LEFT_MOST.what) return { wrong: 'what' };
  const typed = latinDigits(form.n).trim(), n = /^\d{1,2}$/.test(typed) ? Number(typed) : 0;
  if (n < 1) return { wrong: 'n' };
  const price = form.free ? 0 : readPrice(form.price, 0, MOST.price);
  if (price === null || Number.isNaN(price)) return { wrong: 'price' };
  const until = form.until.trim() ? tidyTime(form.until) : null;
  if (!until || toMinutes(until) <= dubaiMinutes(ms, dubaiDate(ms))) return { wrong: 'until' };
  return { body: { what, n, price: Math.round(price * 100) / 100, until } };
}

// ---------- for visitors (food.html) ----------

function leftCard(p, counted) {
  const { left } = p;
  return el('li', { class: 'left-card', 'data-id': p.id },
    el('h3', { dir: 'auto' }, left.what),
    el('p', { class: 'left-from', dir: 'auto' }, p.name),
    p.example && el('p', { class: 'demo-tag' }, t('sample.tag')),
    el('ul', { class: 'left-facts' }, el('li', { class: 'left-price' }, leftPrice(left)), el('li', {}, portionsText(left.n)),
      el('li', { class: 'left-until' }, icon('clock'), t('left.until', { time: left.until }))),
    p.checkFirst && el('p', { class: 'food-check' }, t('food.checkFirst')),
    // an example has nobody to go to or write to
    !p.example && el('div', { class: 'left-go' },
      p.whatsapp && el('a', { class: 'food-btn main', href: chatLink(p.whatsapp, t('left.hello', { name: p.name, what: left.what })), target: '_blank', rel: 'noopener',
        'aria-label': `${t('food.whatsapp')}: ${p.name}` }, icon('chat'), t('food.whatsapp')),
      el('a', { class: 'food-btn', href: directionsLink(p), target: '_blank', rel: 'noopener', 'aria-label': `${t('food.directions')}: ${p.name}`,
        onclick: () => counted(p.id, 'directions') }, icon('go'), t('food.directions')),
      p.phone && !p.whatsapp && el('a', { class: 'food-btn', href: phoneLink(p.phone), 'aria-label': `${t('food.call')}: ${p.name}` }, icon('phone'), t('food.call'))));
}

// The places here with food left now, the soonest to end first. Nothing at all when there is none.
export function leftSection(places, counted) {
  const some = places.filter(p => isLeft(p.left, now())).sort((a, b) => toMinutes(a.left.until) - toMinutes(b.left.until));
  if (!some.length) return [];
  return [el('h2', { class: 'food-more', id: 'leftTitle' }, t('left.title')), el('p', { class: 'quiet' }, t('left.lede')),
    el('ul', { class: 'left-list' }, some.map(p => leftCard(p, counted)))];
}

// ---------- for the owner (mine.html) ----------

const typed = { what: '', n: '', price: '', free: false, until: '' }; // kept through a change of language
let ending = null; // the timer that takes the box back to its form

// own: what the server said about the listing. say(text, wrong) writes the page's status line.
export function leftBox({ mine, own, say }) {
  const box = el('section', { class: 'own-today-box own-left', 'aria-labelledby': 'own-left-title' });
  const l = own.listing;
  let last = Promise.resolve(); // one after another, so an older number never lands after a newer one
  const queue = job => { last = last.then(job, job); return last; };
  const failed = error => say(t({ offline: 'own.wrong.offline', key: 'own.wrong.key', wrong: 'left.wrong.until' }[error.why] ?? 'own.wrong.refused'), true);
  const shownNow = () => say(t(own.shown ? 'own.todaySaved' : 'left.waiting'));
  const title = () => el('h3', { id: 'own-left-title', tabIndex: -1 }, t('left.title'));

  function draw(moveFocus = false) {
    clearTimeout(ending);
    if (isLeft(l.left, now())) {
      drawSaid();
      const wait = (toMinutes(l.left.until) - dubaiMinutes(now(), l.left.date)) * 60000;
      ending = setTimeout(() => { if (box.isConnected) draw(box.contains(document.activeElement)); }, wait + 500);
    } else { l.left = null; drawForm(); }
    if (moveFocus) box.querySelector('h3').focus(); // the button that was tapped is gone
  }

  function drawSaid() {
    let wanted = l.left.n;
    const shown = el('strong', { class: 'left-n', 'aria-live': 'polite' }, portionsText(wanted));
    const step = by => el('button', { type: 'button', class: 'step', 'aria-label': t(by > 0 ? 'left.more' : 'left.less'), onclick: () => {
      wanted = Math.max(1, Math.min(LEFT_MOST.n, wanted + by));
      shown.textContent = portionsText(wanted);
      queue(async () => {
        if (!l.left || l.left.n === wanted) return;
        const { what, price, until } = l.left;
        try { l.left = await setLeft(mine.id, mine.key, { what, n: wanted, price, until }); shownNow(); } catch (error) {
          if (!l.left) return; // its time passed meanwhile
          wanted = l.left.n;
          shown.textContent = portionsText(wanted);
          failed(error);
        }
      });
    } }, icon(by > 0 ? 'plus' : 'minus'));
    box.replaceChildren(title(),
      el('p', { class: 'left-what', dir: 'auto' }, l.left.what),
      el('p', { class: 'left-line' }, `${leftPrice(l.left)} · ${t('left.until', { time: l.left.until })}`),
      el('div', { class: 'left-steps' }, step(-1), shown, step(1)),
      el('button', { type: 'button', class: 'own-btn', onclick: () => queue(async () => {
        if (!l.left) return;
        try { await clearLeft(mine.id, mine.key); l.left = null; draw(true); say(t('left.gone')); } catch (error) { failed(error); }
      }) }, icon('check'), t('left.allGone')));
  }

  function drawForm() {
    const input = (key, props) => {
      const node = el('input', { type: 'text', value: typed[key], autocomplete: 'off', oninput: () => { typed[key] = node.value; }, ...props });
      return node;
    };
    const field = (label, node) => el('label', { class: 'own-field' }, el('span', {}, label), node);
    const fields = {
      what: input('what', { maxLength: LEFT_MOST.what, dir: 'auto' }), n: input('n', { inputMode: 'numeric', maxLength: 2 }),
      price: input('price', { inputMode: 'decimal', maxLength: 12, disabled: typed.free }), until: input('until', { type: 'time' }),
    };
    const free = el('input', { type: 'checkbox', checked: typed.free, onchange: () => { typed.free = free.checked; fields.price.disabled = free.checked; } });
    const send = el('button', { type: 'submit', class: 'own-btn main' }, t('left.send'));
    box.replaceChildren(title(), el('p', { class: 'quiet' }, t('left.ownLede')),
      el('form', { class: 'left-form', novalidate: true, onsubmit: async e => {
        e.preventDefault();
        if (send.disabled) return;
        for (const node of Object.values(fields)) node.removeAttribute('aria-invalid');
        const { wrong, body } = checkLeft(typed, now());
        if (wrong) { say(t(`left.wrong.${wrong}`), true); fields[wrong].setAttribute('aria-invalid', 'true'); fields[wrong].focus(); return; }
        send.disabled = true;
        try {
          l.left = await setLeft(mine.id, mine.key, body);
          Object.assign(typed, { what: '', n: '', price: '', free: false, until: '' });
          draw(true);
          shownNow();
        } catch (error) { failed(error); send.disabled = false; }
      } },
      field(t('left.what'), fields.what),
      el('div', { class: 'left-two' }, field(t('left.n'), fields.n), field(t('left.untilLabel'), fields.until)),
      field(t('left.price'), fields.price),
      el('label', { class: 'own-check' }, free, el('span', {}, t('left.free'))), send));
  }

  draw();
  return box;
}

// For the made-up examples: a time one to two hours from now, on the hour, and never past midnight.
export const exampleUntil = ms => { const h = Math.floor(dubaiMinutes(ms, dubaiDate(ms)) / 60); return clockText(h < 8 ? 1320 : Math.min(1439, (h + 2) * 60)); }; // at night: this evening
