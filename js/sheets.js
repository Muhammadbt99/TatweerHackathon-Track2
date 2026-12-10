// The short lists that slide up over a screen.
import { el } from './dom.js';
import { t, dateText } from './words.js';
import { RULES } from './rules.js';

// Where our facts come from, and when we checked them.
export function factsSheet(app) {
  const { checked, drives } = app.data;
  const row = (word, date, extra) => el('li', {}, el('strong', {}, t(word)), ' ', t('checkedOn', { date: dateText(date) }), extra && el('small', {}, extra));
  app.sheet(t('factsTitle'),
    el('ul', { class: 'facts' },
      row('factTrains', checked.trains), row('factPlaces', checked.places),
      row('factRides', checked.rides), row('factDrives', checked.drives, drives.method)),
    el('p', {}, t('ourChoices', { pct: Math.round((drives.safetyFactor - 1) * 100), n: RULES.backBefore })));
}
