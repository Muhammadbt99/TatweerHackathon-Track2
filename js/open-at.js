// Is it open when you get there? Pure functions: a place, a date and a time give open, closed or unknown, and the few
// words to say it with. Unknown is an answer too: we never call a place open on hours nobody has confirmed.
import { DAY, addDays, clockText, closing, toMinutes, weekdayAt } from './time.js';
import { runsOn } from './planner.js';
import { cafeDay } from './visits.js';
import { language } from './words.js';
import { hoursOnGoogle } from './on-google.js';

export const OPEN_WORDS = {
  en: { until: 'Open until {time}', open: 'Open then', always: 'Always open', busy: 'Open, but busy', opens: 'Closed then. Opens {time}', closed: 'Closed then',
    today: 'Closed today', season: 'Not running then', call: 'Call first', check: 'Check first', maps: 'Hours on the map', left: 'Food left until {time}' },
  ar: { until: 'مفتوح حتى {time}', open: 'مفتوح وقتها', always: 'مفتوح دائمًا', busy: 'مفتوح لكنه مزدحم', opens: 'مغلق وقتها. يفتح {time}', closed: 'مغلق وقتها',
    today: 'مغلق اليوم', season: 'لا يعمل في ذلك اليوم', call: 'اتصل أولًا', check: 'تأكد أولًا', maps: 'المواعيد على الخريطة', left: 'طعام متبقٍّ حتى {time}' },
};

export const GROUPS = ['left', 'open', 'unknown', 'closed']; // the order of the list

// Every open period near `minutes`, as minutes since midnight of `date`, joined where they touch. The day a period
// starts decides its weekday and whether the place still runs: Friday's 16:00-02:00 covers Saturday at 01:00, and so
// does a festival's last night. A place that is open all day, every day joins up into one long period.
function periods(place, date, minutes) {
  const day = Math.floor(minutes / DAY), found = [];
  for (let d = day - 1; d <= day + 1; d++) {
    if (!runsOn(place, addDays(date, d))) continue;
    for (const [from, to] of place.hours[weekdayAt(date, d * DAY)] ?? []) {
      const a = toMinutes(from), b = to === '24:00' ? DAY : toMinutes(to);
      if (a === null || b === null) continue;
      found.push([a + d * DAY, (b <= a ? b + DAY : b) + d * DAY]);
    }
  }
  return found.sort((x, y) => x[0] - y[0]).reduce((out, p) => {
    const last = out.at(-1);
    if (last && p[0] <= last[1] + 1) last[1] = Math.max(last[1], p[1]); // 23:59 then 00:00 is one period
    else out.push([...p]);
    return out;
  }, []);
}

// → { state: 'open' | 'closed' | 'unknown', why, until, from, busy, left }
//   until: when it closes, from: when it opens later that same day (until 4 in the morning). Minutes since midnight of
//   `date`, or null. `minutes` may pass 1440 for the night after. why: 'hours', 'always', 'owner', 'season', 'shut' or 'unsure'.
// Owners: `today` is the cafe day it is now, "2026-12-26" (cafeNow(now()).date), and `says` what todaysSays() gives.
// An owner's word, and food left, are for that day only. Without `today` they are left out.
export function openAt(place, date, minutes, { today = null, says = {} } = {}) {
  const answer = (state, why, more = {}) => ({ state, why, until: null, from: null, busy: false, left: null, ...more });
  const day = cafeDay(date, minutes).date, calendar = addDays(date, Math.floor(minutes / DAY));
  if (place.status === 'closed') return answer('closed', 'shut');
  if (place.closedOn === day) return answer('closed', 'owner');
  // a place in our data says it on its board; a business that added itself has it in its listing
  const word = day === today ? says[place.id]?.status ?? place.today?.status ?? null : null;
  if (word === 'closed') return answer('closed', 'owner');
  const busy = word === 'busy';
  const until = place.left && place.left.date === calendar && today !== null ? toMinutes(place.left.until) + Math.floor(minutes / DAY) * DAY : null;
  if (until !== null && minutes < until) return answer('open', 'owner', { until, busy, left: place.left }); // the owner put it up: somebody is there

  const known = place.hours && place.status !== 'check' ? periods(place, date, minutes) : null;
  if (known) {
    const now = known.find(([a, b]) => a <= minutes && minutes < b);
    if (now) return answer('open', 'hours', { until: now[1] - now[0] >= DAY * 1.5 ? null : now[1], busy }); // null: day and night
    if (!runsOn(place, calendar)) return answer('closed', 'season');
    const night = (Math.floor((minutes - 240) / DAY) + 1) * DAY + 240; // 4 in the morning, when the cafe day ends
    return answer('closed', 'hours', { from: known.find(([a]) => a > minutes && a < night)?.[0] ?? null });
  }
  if (!runsOn(place, calendar)) return answer('closed', 'season');
  if (word) return answer('open', 'owner', { busy }); // its owner says Open or Busy, and we know no hours that say otherwise
  if (place.kind === 'dunes') return answer('open', 'always'); // a dune has no door
  return answer('unknown', 'unsure');
}

export const openGroup = answer => (answer.state === 'open' && answer.left ? 'left' : answer.state);

// The places in the order to show them: food left, open, "call first", closed. Inside a group they keep the order they
// came in, so sort by distance first. → [{ place, group, ...openAt }]
export function sortOpen(places, date, minutes, options) {
  return places.map(place => ({ place, ...openAt(place, date, minutes, options) })).map(row => ({ ...row, group: openGroup(row) }))
    .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group));
}

// "Open until 22:00". Only a place with a number can say "Call first".
export function openText(answer, place = {}, lang = language()) {
  const say = (key, minutes) => OPEN_WORDS[lang][key].replace('{time}', minutes === undefined ? '' : key === 'until' || key === 'left' ? closing(minutes, lang) : `\u2066${clockText(minutes)}\u2069`);
  if (answer.state === 'unknown') return say(hoursOnGoogle(place.id) ? 'maps' : place.phone || place.whatsapp ? 'call' : 'check');
  if (answer.state === 'closed') {
    if (answer.why === 'owner') return say('today');
    if (answer.why === 'season') return say('season');
    return answer.from === null ? say('closed') : say('opens', answer.from);
  }
  if (answer.left) return say('left', answer.until);
  if (answer.busy) return say('busy');
  if (answer.until !== null) return say('until', answer.until);
  return say(answer.why === 'owner' ? 'open' : 'always');
}
