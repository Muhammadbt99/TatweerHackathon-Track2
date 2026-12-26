// "No tour yet?": a few real day tours to Liwa (data/tours.json), for people who tap Tour before they have one.
// We only say what each tour's own page says. Booking and paying happen there.
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';

// One tour's facts, in the order people ask: how long, how it's priced, who picks you up, what's in it.
export function tourFacts(tour) {
  return [
    tour.hours && t('tours.hours', { n: tour.hours }),
    tour.upTo && t('tours.upTo', { n: tour.upTo }),
    t(tour.pickup ? 'tours.pickup' : 'tours.noPickup'),
    ...tour.has.map(x => t(`tours.has.${x}`)),
  ].filter(Boolean);
}

export const tourPrice = tour => (!tour.price ? t('tours.askPrice')
  : t(tour.upTo ? 'tours.perCar' : 'tours.from', { n: tour.price.toLocaleString('en') }));

function toursSheet(app) {
  app.redoSheet = () => toursSheet(app); // in the other language, if it changes while open
  app.sheet(t('tours.title'), el('p', { class: 'tours-lede' }, t('tours.lede')),
    el('ul', { class: 'tours' }, app.data.tours.map(tour => el('li', {},
      el('h3', {}, pick(tour.name)), el('p', { class: 'tour-by' }, el('bdi', {}, tour.by)),
      el('p', { class: 'tour-price' }, tourPrice(tour)),
      el('p', { class: 'tour-facts' }, tourFacts(tour).join(' · ')),
      el('a', { class: 'tour-book', href: tour.url, target: '_blank', rel: 'noopener', 'aria-label': `${t('tours.book')}: ${pick(tour.name)}` }, t('tours.book'), icon('go'))))),
    el('a', { class: 'link', href: `mine.html?lang=${language()}` }, t('tours.yours')));
}

// The line under the ways, only when they come by tour and we have tours to show.
export const toursLink = app => app.form.by === 'tour' && app.data.tours.length > 0
  && el('button', { type: 'button', class: 'tours-open', onclick: () => toursSheet(app) }, el('span', {}, t('tours.open', { n: app.data.tours.length })), icon('go'));
