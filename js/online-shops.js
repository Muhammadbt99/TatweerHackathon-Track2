// Al Dhafra businesses that are too far from a station to visit between trains, but deliver.
// Each one sent us its own words, photos and prices and asked to be added. They show on "Food near the station"
// with a link to their own website: no directions, and the planner never sees them, so we send nobody on a long drive.
// `agreed`: the day it confirmed in writing (evidence/al-dhafra-honey.md).
// Sold and delivered by the shop itself: Qadimoon takes no order and no payment.
import { el, icon } from './dom.js';
import { t, pick } from './words.js';

const photo = name => `photos/al-dhafra-honey-${name}.jpg`;

export const ONLINE_SHOPS = [
  {
    id: 'al-dhafra-honey', kind: 'shop', asked: '2026-12-20', agreed: '2026-12-25', website: 'https://aldhafrahoney.ae/',
    name: { en: 'Al Dhafra Honey', ar: 'عسل الظفرة' },
    place: { en: 'Al Sila’, Al Dhafra', ar: 'السلع، الظفرة' },
    about: { en: 'Emirati Sidr honey, in three sizes.', ar: 'عسل سدر إماراتي بثلاثة أحجام.' },
    delivery: { en: 'Free delivery on orders of Dh 100 or more.', ar: 'توصيل مجاني للطلبات من 100 درهم فأكثر.' },
    cover: photo('cover'), logo: photo('logo'),
    // weights, as on the bottles and the shop's website
    menu: [
      { name: { en: 'Sidr honey, 1 kg', ar: 'عسل سدر، 1 كجم' }, price: 264, picture: photo('1kg') },
      { name: { en: 'Sidr honey, 500 g', ar: 'عسل سدر، 500 جم' }, price: 132, picture: photo('500g') },
      { name: { en: 'Sidr honey, 300 g', ar: 'عسل سدر، 300 جم' }, price: 79.2, picture: photo('300g') },
    ],
  },
];

// `price` writes dirhams in the page's language (food-page.js). `more` are other local businesses' cards
// (js/joined.js), shown first: you can go to them.
export function onlineSection(list, price, more = []) {
  if (!list.length && !more.length) return [];
  return [
    el('h2', { class: 'food-more' }, t('online.title')),
    el('ul', { class: 'food-list' }, ...more, ...list.map(p => onlineCard(p, price))),
  ];
}

export function onlineCard(p, price) {
  return el('li', { class: 'food-card online-shop', id: p.id, 'data-online': p.id },
      el('img', { class: 'food-cover', src: p.cover, alt: '', loading: 'lazy' }),
      el('div', { class: 'food-body' },
        el('div', { class: 'online-head' },
          el('img', { src: p.logo, alt: '', width: 52, height: 52, loading: 'lazy' }),
          el('div', {}, el('h3', {}, pick(p.name)), el('p', { class: 'food-kind' }, `${t(`food.kind.${p.kind}`)} · ${pick(p.place)}`))),
        el('p', { class: 'food-about' }, pick(p.about)),
        el('ul', { class: 'menu' }, p.menu.map(item => el('li', {},
          el('img', { src: item.picture, alt: '', width: 56, height: 56, loading: 'lazy' }),
          el('span', { class: 'menu-name' }, pick(item.name), el('span', { class: 'menu-price' }, price(item.price)))))),
        el('p', { class: 'online-delivery' }, icon('check'), el('span', {}, pick(p.delivery))),
        el('div', { class: 'food-go' },
          el('a', { class: 'food-btn main', href: p.website, target: '_blank', rel: 'noopener' }, icon('shop'), t('online.order')))));
}
