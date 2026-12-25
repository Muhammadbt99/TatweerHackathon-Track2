// What might the taxis cost? Pure functions, and always only an estimate.
import { RULES, startOf } from './rules.js';
import { DAY, toMinutes } from './time.js';

export const taxiOf = (rides, station) =>
  rides.find(r => r.kind === 'taxi' && r.price?.perKm && r.stations.includes(station)) ?? null;

export const carsFor = (people, seats) => Math.max(1, Math.ceil(people / seats));

const kmBetween = (km, a, b) => km?.[`${a}|${b}`] ?? km?.[`${b}|${a}`] ?? null;

function fare(price, km, at) {
  const t = ((at % DAY) + DAY) % DAY;
  const day = t >= toMinutes(price.dayFrom ?? '00:00') && t < toMinutes(price.dayTo ?? '23:59');
  const start = (day ? price.flagfallDay : price.flagfallNight) ?? 0;
  const booking = (day ? price.bookingFeeDay : price.bookingFeeNight) ?? 0;
  return Math.max(price.minimum ?? 0, start + km * price.perKm) + booking;
}

// A price range. The top is the official fare with the booking fee. The bottom is a quarter less,
// because drivers quoted about Dh50 for a trip where the official fare comes to Dh59.
const range = total => ({ low: Math.max(5, Math.floor(total * 0.75 / 5) * 5), high: Math.ceil(total / 5) * 5 });

// One booked taxi for every drive, times the number of cars.
// null if we are missing any distance or price: we would rather say nothing than guess.
export function taxiEstimate(trip, plan, rides, km) {
  const taxi = taxiOf(rides, trip.station);
  if (!taxi || !plan.stops.length || (trip.by && trip.by !== 'bus')) return null; // they have a car already
  const route = [startOf(trip), ...plan.stops.map(s => s.id), startOf(trip)];
  const times = [plan.start, ...plan.stops.map(s => s.leave)];
  let total = 0;
  for (let i = 0; i < times.length; i++) {
    if (route[i] === route[i + 1]) continue; // they start at that place
    const d = kmBetween(km, route[i], route[i + 1]);
    if (d === null) return null;
    total += fare(taxi.price, d, times[i]);
  }
  if (!total) return null; // nowhere to ride to
  const cars = carsFor(trip.people, taxi.seats ?? RULES.taxiSeats);
  return { cars, ...range(total * cars) };
}

// The same for one drive, with one car.
export function driveEstimate(trip, rides, km, a, b, at) {
  const taxi = taxiOf(rides, trip.station), d = kmBetween(km, a, b);
  return taxi && d ? range(fare(taxi.price, d, at)) : null;
}
