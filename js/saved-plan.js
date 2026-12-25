// Saved places (js/saved.js) in the day and on Home: preferred when a new day is planned, and one short list.
import { el, icon } from './dom.js';
import { language, pick } from './words.js';
import { comfyPlan, inTheDark, runsOn } from './planner.js';
import { withGoal } from './goal.js';
import { mapLink } from './eat.js';
import { heart, savedPlaces, savedWord } from './saved.js';
import { isDemo } from './store.js';

// The order with as many saved places in it as fit. A saved place takes the turn of one nobody asked for, but never of
// another saved place or the festival, and no fort or dune is put in the dark for it.
export function withSaved(trip, order, ids, data) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  let out = order;
  for (const id of ids) {
    const place = byId.get(id);
    if (!place || out.includes(id) || place.status === 'closed' || place.closedOn === trip.date || !runsOn(place, trip.date)) continue;
    const got = withGoal(trip, out, id, data);
    if (!got || got.dropped.some(x => ids.includes(x) || byId.get(x)?.kind === 'festival')) continue;
    if (inTheDark(comfyPlan(trip, got.order, data), byId, trip.date).includes(id)) continue;
    out = got.order;
  }
  return out;
}

// On Home, once something is saved: one small link, and the list behind it.
export const savedLink = app => savedPlaces().length > 0 && el('li', {}, el('button', { type: 'button', class: 'link-button saved-link', onclick: () => savedSheet(app) }, savedWord('title')));

export function savedSheet(app) {
  app.redoSheet = () => savedSheet(app); // in the other language, if it changes while open
  const note = el('p', { class: 'quiet' }, savedWord('note'));
  const rows = savedPlaces().map(({ id, name }) => {
    const place = app.data.places.find(p => p.id === id), shown = pick(place?.name ?? name), map = place && mapLink(place);
    const href = map || `food.html?lang=${language()}${isDemo ? '&demo=1' : ''}#${encodeURIComponent(id)}`;
    return el('li', {}, icon(place?.kind ?? 'shop'), el('strong', { dir: 'auto' }, shown),
      el('a', { class: 'link', href, target: map ? '_blank' : null, rel: map ? 'noopener' : null, 'aria-label': `${savedWord(map ? 'map' : 'see')}: ${shown}` }, savedWord(map ? 'map' : 'see')), heart(id, place?.name ?? name));
  });
  const box = app.sheet(savedWord('title'), rows.length ? el('ul', { class: 'saved-list' }, rows) : el('p', { class: 'quiet' }, savedWord('none')), note);
  box.addEventListener('close', () => app.redraw(), { once: true }); // the hearts and the link behind it may have changed
}
