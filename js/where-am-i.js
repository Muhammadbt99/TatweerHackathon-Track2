// "Send where I am", in the emergency card on Now: for whoever is stuck, or can't find the place. The phone works out where
// it is and puts it in a message they send themselves. It goes into that message and nowhere else: we never get it, and
// we do not keep it. The page may ask for the location only because serve.py allows it here (end_headers).
import { el, icon } from './dom.js';
import { language, pick } from './words.js';
import { dubaiDate, dubaiMinutes, time } from './time.js';
import { now } from './clock.js';
import { whatsappLink } from './messages.js';
import { smsLink } from './send-words.js';
import { mapLink } from './eat.js';

export const WHERE_WORDS = {
  en: { button: 'Send where I am', finding: 'Finding where you are…', here: 'I’m here at {time}: {point}{about}\n{link}', about: ' (within about {n} m)', near: 'I’m near {place}, at {time}.\n{link}',
    pick: 'We couldn’t get your location. What are you near?', whatsapp: 'WhatsApp', sms: 'Text message', message: 'Your message', note: 'It goes only in your message, never to us.', again: 'Try again' },
  ar: { button: 'أرسل موقعي', finding: 'جارٍ تحديد موقعك…', here: 'أنا هنا الساعة {time}: {point}{about}\n{link}', about: ' (بدقة نحو {n} متر)', near: 'أنا قرب {place}، الساعة {time}.\n{link}',
    pick: 'لم نتمكن من تحديد موقعك. ما أقرب مكان إليك؟', whatsapp: 'واتساب', sms: 'رسالة نصية', message: 'رسالتك', note: 'يُرسل في رسالتك فقط، ولا يصل إلينا أبدًا.', again: 'حاول مرة أخرى' },
};
const say = (key, vars = {}, lang = language()) => WHERE_WORDS[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const plain = text => text.replace(/[\u2060\u2066-\u2069]/g, ''); // a text message shows no invisible marks

// The message for a point: the numbers too, for whoever gets it with no internet or reads it out to the police.
export function hereText({ latitude, longitude, accuracy }, clock, lang = language()) {
  const lat = latitude.toFixed(5), lon = longitude.toFixed(5);
  return plain(say('here', { time: clock, point: `${lat}, ${lon}`, about: accuracy > 50 ? say('about', { n: Math.ceil(accuracy / 50) * 50 }, lang) : '', link: mapLink({ lat, lon }) }, lang));
}
export const nearText = (place, clock, lang = language()) => plain(say('near', { place: pick(place.name, lang), time: clock, link: mapLink(place) }, lang));

// What they may be near: today's places first, then the others around the same station.
export function nearPlaces({ places }, trip, stops, most = 8) {
  const on = p => typeof p.lat === 'number' && !p.example, today = stops.map(s => places.find(p => p.id === s.id)).filter(p => p && on(p));
  return [...today, ...places.filter(p => on(p) && p.status !== 'closed' && p.nearestStation === trip.station && !today.includes(p))].slice(0, most);
}

const clock = () => time(Math.floor(dubaiMinutes(now(), dubaiDate(now()))));

export const whereButton = app => el('button', { class: 'plain where-button', type: 'button', onclick: () => whereSheet(app) }, icon('pin'), say('button'));

function whereSheet(app) {
  const body = el('div', { class: 'where-sheet' });
  let redraw = finding, asked = 0;
  app.redoSheet = () => { app.sheet(say('button'), body); redraw(); }; // in the other language, if it changes while open
  app.sheet(say('button'), body);
  const note = () => el('p', { class: 'quiet' }, say('note'));

  function finding() { body.replaceChildren(el('p', { role: 'status' }, say('finding'))); }
  function message(words) { // `words`: () => the text, so it can be written again in the other language
    redraw = () => {
      const text = words(), link = (key, href, cls, more) => el('a', { class: cls, href, ...more }, say(key));
      const chat = cls => link('whatsapp', whatsappLink('', text), cls, { target: '_blank', rel: 'noopener' }), sms = cls => link('sms', smsLink(text), cls);
      body.replaceChildren(el('textarea', { readOnly: true, rows: 4, dir: 'auto', 'aria-label': say('message'), value: text, onfocus: e => e.target.select() }),
        ...(navigator.onLine === false ? [sms('big'), chat('link wide')] : [chat('big'), sms('link wide')]), note()); // with no internet a text message may still go
    };
    redraw();
    body.querySelector('a').focus({ preventScroll: true });
  }
  function choose() {
    redraw = () => body.replaceChildren(el('p', { role: 'status' }, say('pick')),
      el('ul', { class: 'where-near' }, nearPlaces(app.data, app.day.trip, app.day.stops).map(p => el('li', {},
        el('button', { type: 'button', onclick: () => { const at = clock(); message(() => nearText(p, at)); } }, icon(p.kind), pick(p.name))))),
      el('button', { type: 'button', class: 'link wide', onclick: look }, say('again')));
    redraw();
  }
  function look() {
    const mine = ++asked, open = () => mine === asked && body.isConnected && document.getElementById('sheet').open;
    redraw = finding;
    finding();
    if (!navigator.geolocation) { choose(); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => { if (open()) { const at = clock(); message(() => hereText(coords, at)); } },
      () => { if (open()) choose(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
  }
  look();
}
