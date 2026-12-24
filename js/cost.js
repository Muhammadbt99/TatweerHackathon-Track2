// The cost of the day, from what we can back up: the train there and back at the lowest published fare
// (data/fares.json), the taxis (js/rides.js, Abu Dhabi's published taxi fares), and entry where it has a price.
// Food is not counted; neither are discounts. The train fare is a "from": it goes up on busy trains.
import { taxiEstimate } from './rides.js';

// → { people, train, taxi: { low, high } | null, entry, low, high } or null when we have no fare for the station
export function dayCost(trip, plan, data) {
  const fare = data.fares?.fromAbuDhabi?.[trip.station]?.comfort;
  if (!fare || !plan?.ok || trip.by) return null; // the fares are the train's
  const people = Math.max(1, trip.people ?? 1);
  const train = fare * 2 * people; // there and back
  const taxi = taxiEstimate(trip, plan, data.rides, data.drives.km);
  const entry = plan.stops.reduce((sum, s) => sum + (data.fares.entry?.[s.id] ?? 0), 0) * people;
  return { people, fare, train, taxi, entry, low: train + entry + (taxi?.low ?? 0), high: train + entry + (taxi?.high ?? 0) };
}
