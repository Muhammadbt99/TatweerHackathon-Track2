// Where an owner's visitors came from (mine.html): the printed QR code, a shared link, or from inside the app. Three counts for
// the last two weeks, added up by the server with the others (listings.py COUNTED) and never tied to anybody.
import { el, icon } from './dom.js';
import { language, t } from './words.js';

export const FROM_WORDS = {
  en: { title: 'How they opened it', scan: 'Your QR code', link: 'A shared link', app: 'Inside the app' },
  ar: { title: 'كيف فتحوه', scan: 'رمز QR الخاص بك', link: 'رابط تمت مشاركته', app: 'من داخل التطبيق' },
};
const ICONS = { scan: 'print', link: 'share', app: 'restaurant' };

// The mark at the end of a link (food.html?src=...) → what to count for the business it opens. `arrived`: the business the
// address named when the page opened; anything opened after that was found in the app. null: the owner looking at their own.
const MARKS = { qr: 'scan', share: 'link', own: null };
export const sourceOf = (src, arrived, id) => (id === arrived && Object.hasOwn(MARKS, src ?? '') ? MARKS[src] : 'app');

export function cameFrom(counts, number) {
  if (!counts.link || !counts.app) return null; // a server from before we counted these
  const word = key => FROM_WORDS[language()][key];
  return el('section', { class: 'own-from', 'aria-label': word('title') }, el('h3', {}, word('title'), el('small', {}, ` · ${t('own.days14')}`)),
    el('dl', {}, ['scan', 'link', 'app'].map(k => el('div', {}, el('dt', {}, icon(ICONS[k]), el('span', {}, word(k))), el('dd', {}, number(counts[k].days14))))));
}
