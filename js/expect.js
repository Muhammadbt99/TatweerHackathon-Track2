// About how many visitors come by train on a date: the estimate business.html shows for two weeks, and a
// business's own page shows for today. The numbers and where they come from: js/visitors.js.
import { addDays } from './time.js';
import { dayShare, dayVisitors } from './visitors.js';
import { dayReasons } from './busy.js';

const worked = new Map();

// { data, riders, calendar, weather, date, station } → { date, reasons, visitors }
export function expectDay({ data, riders, calendar, weather = {}, date, station = 'liwa' }) {
  const fest = data.places.find(p => p.kind === 'festival' && p.validFrom && p.validTo);
  const reasons = dayReasons({ date, calendar, festival: fest && { from: fest.validFrom, to: fest.validTo }, weather: weather[date] ?? null });
  reasons.before = weather[addDays(date, -1)] ?? null; // yesterday's rain sends some people today
  const peak = reasons.some(r => r.key === 'weekend' || r.key === 'holiday');
  const share = dayShare(reasons, riders);
  const heat = weather[date]?.max ?? null;
  const key = `${station}|${date}|${share}|${heat}`; // worked out once: tapping a day only redraws
  if (!worked.has(key)) worked.set(key, dayVisitors({ trains: data.trains, date, riders, station, peak, share, heat }));
  return { date, reasons, visitors: worked.get(key) };
}
