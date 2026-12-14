// The weather for a trip day and what to bring for it: the forecast for Liwa (the same one the business
// pages use, js/busy.js), kept on the phone for three hours. Only days the forecast covers (about two
// weeks ahead) get a line; further out, and offline with nothing kept, there is simply no line.
import { el, icon } from './dom.js';
import { t } from './words.js';
import { load, save } from './store.js';
import { liwaWeather } from './busy.js';

const FRESH = 3 * 3600 * 1000;
const WINDY = 30; // km/h: enough to blow sand about
const COOL = 16; // °C at night: a warm layer for the train home
const WARM = 30;

let asked = null;
export function forecast() {
  const kept = load('forecast');
  if (kept && Date.now() - kept.at < FRESH) return Promise.resolve(kept.days);
  if (navigator.onLine === false) return Promise.resolve(kept?.days ?? {});
  asked ??= fetch('data/calendar.json').then(r => r.json()).then(liwaWeather).then(days => {
    if (Object.keys(days).length) save('forecast', { at: Date.now(), days });
    return Object.keys(days).length ? days : kept?.days ?? {};
  }).catch(() => kept?.days ?? {});
  return asked;
}

// What to bring, most important first, as word keys. `hot` comes from data/calendar.json (38 °C).
export function bring(day, hot = 38) {
  const out = [];
  if (day.max >= hot) out.push('weather.hot');
  else if (day.max >= WARM) out.push('weather.warm');
  if (day.min !== undefined && day.min <= COOL) out.push('weather.cool');
  if (day.wind !== undefined && day.wind >= WINDY) out.push('weather.windy');
  if (day.rain >= 1) out.push('weather.rain');
  if (!out.length) out.push('weather.mild');
  return out;
}

// A box that fills itself in once the forecast is here, or stays empty and hidden.
export function weatherBox(date) {
  const box = el('section', { class: 'weather', hidden: true, 'aria-labelledby': 'weather-title' });
  forecast().then(days => {
    const day = days[date];
    if (!day) return;
    const temps = day.min === undefined ? t('weather.day', { max: day.max }) : t('weather.dayNight', { max: day.max, min: day.min });
    box.replaceChildren(
      el('h2', { id: 'weather-title' }, icon('sun'), t('weather.title')),
      el('p', { class: 'weather-temps' }, temps),
      el('ul', {}, bring(day).map(key => el('li', {}, t(key)))));
    box.hidden = false;
  });
  return box;
}
