// The Back button on every page outside the planner. A phone that keeps Qadimoon on its home screen has no
// browser button of its own. If you came here from another of our pages, Back returns you to exactly where
// you were (your day, your list, your place on the page). If you opened a link, it goes to the page above this one.
import { el, svgEl } from './dom.js';
import { t, language } from './words.js';
import { isDemo, load } from './store.js';

const KEY = 'liwa.going'; // the page a tapped link leads to: this tab only, gone as soon as that page opens

// Our server sends no referrer, so a link tells the next page itself. The mark then stays with that step in the history.
try {
  if (sessionStorage.getItem(KEY) === location.pathname) history.replaceState({ ...history.state, inside: true }, '');
  sessionStorage.removeItem(KEY);
} catch { /* storage blocked: Back goes to the page above */ }

globalThis.addEventListener?.('click', e => {
  const link = e.target.closest?.('a[href]');
  if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || link.target || link.origin !== location.origin || link.pathname === location.pathname) return;
  try { sessionStorage.setItem(KEY, link.pathname); } catch { /* the same */ }
});

// A page you come back to speaks the language you chose since: first its address, then, if it was kept whole, itself.
const followLang = () => {
  const lang = load('lang'), url = new URL(location.href);
  if (!lang || !url.searchParams.has('lang')) return;
  url.searchParams.set('lang', lang);
  history.replaceState(history.state, '', url);
};
if (globalThis.performance?.getEntriesByType?.('navigation')[0]?.type === 'back_forward') followLang();
globalThis.addEventListener?.('pageshow', e => {
  if (e.persisted && (load('lang') ?? language()) !== language()) { followLang(); location.reload(); }
});

const arrow = () => svgEl('svg', { class: 'icon back-arrow', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svgEl('path', { d: 'M20 12H5M11 6l-6 6 6 6' }));

// above: the page to go to when there is nothing of ours behind this one. small: only the arrow, where room is short.
export function backLink(above = './', small = false) {
  const href = `${above}?${isDemo ? 'demo=1&' : ''}lang=${language()}`;
  return el('a', { class: small ? 'go-back small' : 'go-back', id: 'back', href, title: small ? t('back') : null, 'aria-label': small ? t('back') : null,
    onclick: e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !history.state?.inside) return;
      e.preventDefault();
      history.back();
    } }, arrow(), !small && el('span', {}, t('back')));
}

// Puts Back first in a row, or draws it again in the language just chosen.
export function drawBack(row, above, small) {
  const link = backLink(above, small), old = row.querySelector('#back');
  if (old) old.replaceWith(link); else row.prepend(link);
}
