// "What would one morning train change?": the hours in Liwa with the trains listed after the festival, and with the
// festival's first morning train as well. Only from the listed trains, our places and our drives: no visitors guessed.
import { comfyPlan, inTheDark, timetable } from './planner.js';
import { addDays } from './time.js';

const AHEAD = 40; // days we look for the change, and look back for the morning train

// { date, now: { arrive, home, stay }, whatIf: { arrive, home, stay }, gained: [places that only then fit] }, or null
// when no such change is listed. Places are tried one at a time, in daylight for the forts and dunes.
export function morningTrain(trains, planData, today, station = 'liwa') {
  const table = d => timetable(trains, station, d);
  let date = today;
  while (!(table(date).arrive.length === 1 && table(date).home.length)) { date = addDays(date, 1); if (date > addDays(today, AHEAD)) return null; }
  const { arrive: [arrive], home } = table(date), last = home.at(-1);
  let before = addDays(date, -1);
  while (table(before).arrive.length < 2) { before = addDays(before, -1); if (before < addDays(date, -AHEAD)) return null; }
  const early = table(before).arrive[0];
  if (early >= arrive || last <= arrive) return null;
  const byId = new Map(planData.places.map(p => [p.id, p]));
  const fits = from => planData.places.filter(p => p.status !== 'closed' && p.kind !== 'festival').filter(p => {
    const plan = comfyPlan({ station, date, arrive: from, depart: last, people: 2 }, [p.id], planData);
    return plan.ok && !inTheDark(plan, byId, date).length;
  });
  const already = new Set(fits(arrive).map(p => p.id)), day = from => ({ arrive: from, home: last, stay: last - from });
  return { date, now: day(arrive), whatIf: day(early), gained: fits(early).filter(p => !already.has(p.id)) };
}
