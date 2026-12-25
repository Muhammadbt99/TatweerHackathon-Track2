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
  return { meter: Math.max(price.minimum ?? 0, start + km * price.perKm), booking };
}

// A price range for one or more drives. The bottom is the meter alone, a tenth less, because drivers quoted about Dh50
// for a trip where the meter comes to Dh55. The top adds the booking fee and slow traffic, at the published price
// of a minute's wait.
// It never goes under the published minimum for that many taxis.
const range = ({ low, high }, least = 5) => ({ low: Math.max(least, Math.round(low * 0.9 / 5) * 5), high: Math.ceil(high / 5) * 5 });

// Minutes for a drive: on a clear road, and with the traffic the planner allows for (safetyFactor in drive-times.json).
export function driveTime(drives, a, b) {
  const clear = kmBetween(drives?.minutes, a, b);
  return clear === null ? null : { clear, slow: Math.ceil(clear * (drives.safetyFactor ?? 1)) };
}

function oneDrive(price, drives, a, b, at) {
  const d = kmBetween(drives?.km, a, b), time = driveTime(drives, a, b);
  if (d === null) return null;
  if (d === 0) return { low: 0, high: 0 }; // side by side: they walk
  const { meter, booking } = fare(price, d, at);
  return { low: meter, high: meter + booking + (time ? (time.slow - time.clear) * (price.waitingPerMinute ?? 0) : 0) };
}

// One booked taxi for every drive, times the number of cars.
// null if we are missing any distance or price: we would rather say nothing than guess.
export function taxiEstimate(trip, plan, rides, drives) {
  const taxi = taxiOf(rides, trip.station);
  if (!taxi || !plan.stops.length || (trip.by && trip.by !== 'bus')) return null; // they have a car already
  const route = [startOf(trip), ...plan.stops.map(s => s.id), startOf(trip)];
  const times = [plan.start, ...plan.stops.map(s => s.leave)];
  const total = { low: 0, high: 0 };
  for (let i = 0; i < times.length; i++) {
    if (route[i] === route[i + 1]) continue; // they start at that place
    const one = oneDrive(taxi.price, drives, route[i], route[i + 1], times[i]);
    if (!one) return null;
    total.low += one.low;
    total.high += one.high;
  }
  if (!total.high) return null; // nowhere to ride to
  const cars = carsFor(trip.people, taxi.seats ?? RULES.taxiSeats);
  return { cars, ...range({ low: total.low * cars, high: total.high * cars }, taxi.price.minimum * cars) };
}

// The same for one drive, with one car.
export function driveEstimate(trip, rides, drives, a, b, at) {
  const taxi = taxiOf(rides, trip.station), one = taxi && oneDrive(taxi.price, drives, a, b, at);
  return one?.high ? range(one, taxi.price.minimum) : null;
}
