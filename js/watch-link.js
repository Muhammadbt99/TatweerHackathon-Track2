// "Back by": the time somebody said they would be back from the sand. Kept on their phone, and put in the link they send
// to a friend (watch.html), after the #, which browsers never send to a server. This file has no page in it.
import { load, save } from './store.js';

export const WAIT = 60; // minutes after "back by" before the friend should call
const HOUR = 60, DAY = 24 * HOUR;
const KEEP = 12 * HOUR; // the phone forgets it this long after the friend was asked to call
const OLD = 3 * DAY; // and an old link stops asking anybody to call 999
const AHEAD = 400 * DAY;

// The only places a link can name. A link is something anybody can write, so it carries an id from this list, never words.
export const WATCH_PLACES = {
  sand: { en: 'the sand near Liwa', ar: 'الرمال قرب ليوا' },
  'tal-moreeb': { en: 'Tal Moreeb dune', ar: 'تل مرعب' },
};
export const placeKey = id => (Object.hasOwn(WATCH_PLACES, id ?? '') ? id : 'sand');

// Times here are whole minutes since 1970, so they mean the same in every time zone.
export const stamp = (date, minutes) => Math.floor(Date.parse(`${date}T00:00:00+04:00`) / 60000) + Math.floor(minutes);

// What the friend's link says: { place, back, call }.
export const watchCode = ({ place, back }) => `p=${placeKey(place)}&b=${back}&c=${back + WAIT}`;
export const watchLink = (kept, lang, base = location.href) => new URL(`watch.html?lang=${lang}#${watchCode(kept)}`, base).href;

// The other way. null for anything we did not write; `old` for a day long gone.
export function readWatch(hash, nowMs) {
  const found = /^#?p=([a-z-]{1,40})&b=(\d{8})&c=(\d{8})$/.exec(String(hash ?? ''));
  if (!found || !Object.hasOwn(WATCH_PLACES, found[1])) return null;
  const back = Number(found[2]), call = Number(found[3]), at = nowMs / 60000;
  if (call <= back || call - back > DAY || back > at + AHEAD) return null;
  return { place: found[1], back, call, old: at > call + OLD };
}

// Where the friend stands: 'wait' until the time, 'due' when they should be back, 'late' when it is time to call.
export const watchPhase = ({ back, call }, nowMs) => (nowMs >= call * 60000 ? 'late' : nowMs >= back * 60000 ? 'due' : 'wait');

// ---------- on the phone of whoever goes ----------
// { place, back, rang }: `rang` is how often it has called out: 0, 1 when the time came, 2 when the friend may call 999

export function keptBackBy(nowMs) {
  const kept = load('backBy');
  if (kept && nowMs / 60000 > kept.back + WAIT + KEEP) { save('backBy', null); return null; }
  return kept;
}
export const keepBackBy = (place, back) => save('backBy', { place: placeKey(place), back, rang: 0 });
export const dropBackBy = () => save('backBy', null);
