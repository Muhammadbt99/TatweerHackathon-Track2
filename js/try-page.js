// Every side of Qadimoon in one place (try.html): one tap opens it as a visitor, a cafe, a driver, an owner, a host or a class.
// Each link is the demo, so the people and the cafes are made up, and nothing typed there is sent. The passport is the real one: it sends nothing at all.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language } from './words.js';
import { keepLang, load, started } from './store.js';
import { EXAMPLE } from './together.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);

export const SIDES = [
  { key: 'visitor', icon: 'car', page: lang => `./?demo=1&by=car&lang=${lang}#day` },
  { key: 'cafe', icon: 'cafe', page: lang => `stage.html?demo=1&lang=${lang}` },
  { key: 'driver', icon: 'taxi', page: lang => `business.html?demo=1&lang=${lang}#rides` },
  { key: 'owner', icon: 'shop', page: lang => `business.html?demo=1&lang=${lang}` },
  { key: 'host', icon: 'board', page: lang => `together.html?demo=1&lang=${lang}#g=${EXAMPLE.id}&key=${EXAMPLE.key}` },
  { key: 'learn', icon: 'check', page: lang => `passport.html?lang=${lang}` },
];

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('sides.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('title').textContent = t('sides.title');
  $('lede').textContent = t('sides.lede');
  $('sides').replaceChildren(...SIDES.map(s => el('li', {}, el('a', { class: `side-card ${s.key}`, href: s.page(language()) },
    el('span', { class: 'side-icon' }, icon(s.icon)),
    el('span', {}, el('strong', {}, t(`sides.${s.key}`)), el('small', {}, t(`sides.${s.key}Try`))),
    icon('go')))));
  $('demo').textContent = t('sides.demo');
  Object.assign($('fresh'), { textContent: t('proof.fresh.open'), href: `numbers.html?lang=${language()}#proof-fresh` });
  Object.assign($('numbers'), { textContent: t('numbers.link'), href: `numbers.html?lang=${language()}` });
}

if (globalThis.document) {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
  buildScene($('view'));
  setHour($('view'), 16.5);
  draw();
  started();
}
