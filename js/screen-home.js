// Home: what Qadimoon is, and three doors in. A visitor plans a day, an owner sees who is coming,
// and a young local looks for the hours where a stall would sell.
import { el, icon } from './dom.js';
import { t, language } from './words.js';
import { factsSheet } from './sheets.js';
import { finjan } from './screen-train.js';

// The words in the sky: the Arabic name and what it means, then what it does.
export function homeSky() {
  return [el('p', { class: 'sky-small' }, el('span', { lang: 'ar' }, t('appName', {}, 'ar')), ' ', t('brandMeans')),
    el('p', { class: 'sky-big sky-tag in' }, t('tagline'))];
}

// One door: a big link with an icon, a name and one plain sentence.
const door = (kind, href, node, word, why) => el('a', { class: `door ${kind}`, href },
  el('span', { class: 'door-node' }, icon(node)),
  el('span', { class: 'door-words' }, el('strong', {}, t(word)), el('small', {}, t(why))),
  icon('go'));

export function homeScreen(app) {
  const lang = `lang=${language()}`;
  return el('div', { class: 'tray home' },
    finjan(),
    el('h1', { class: 'sr' }, `${t('appName')}: ${t('tagline')}`),
    el('h2', { class: 'sr' }, t('doorsTitle')),
    el('ul', { class: 'doors' },
      el('li', {}, door('visit', '#train', 'train', 'doorVisit', 'doorVisitWhy')),
      // A real board needs its own secret link, so the door opens the made-up example board.
      el('li', {}, door('owner', `board.html?demo=1&${lang}`, 'board', 'doorOwner', 'doorOwnerWhy'),
        el('p', { class: 'door-note' }, t('ownerHow'))),
      el('li', {}, door('gaps', `gaps.html?${lang}`, 'stall', 'doorGaps', 'doorGapsWhy'))),
    el('section', { class: 'how', 'aria-labelledby': 'how-title' },
      el('h2', { id: 'how-title' }, t('howTitle')),
      el('ol', {}, [['train', 'how1'], ['bell', 'how2'], ['board', 'how3']].map(([node, word]) =>
        el('li', {}, el('span', { class: 'how-node' }, icon(node)), el('p', {}, t(word)))))),
    el('div', { class: 'small' },
      el('p', {}, el('a', { class: 'link', href: `demo/?${lang}` }, t('watchDemo'))), // the app playing itself, for judges
      el('p', {}, t('small')),
      el('button', { class: 'link', type: 'button', onclick: () => factsSheet(app) }, t('sources'))));
}
