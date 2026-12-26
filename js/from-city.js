// The road from Abu Dhabi and back, for "My trip": bus X60's own times to tap, and when a driver should set off.
import { language } from './words.js';
import { clockText, toMinutes } from './time.js';

// Minutes to allow by car between Abu Dhabi Bus Station and each town. Google Maps said up to 2 h 14 and 1 h 39
// on the festival evening of 25 December 2026 (docs/sources.md: gmaps-city). The rest is our own margin.
export const DRIVE = { liwa: 150, 'madinat-zayed': 115 };

export const FROM_CITY = {
  en: {
    busIn: 'Leaves Abu Dhabi {time}', busOut: 'Reaches Abu Dhabi {time}', carIn: 'From Abu Dhabi? Set off by {time}', carOut: 'Back in Abu Dhabi about {time}',
    bus: 'Bus X60 from Abu Dhabi, AED {fare}. Another bus? Type its times.',
  },
  ar: {
    busIn: 'تغادر أبوظبي {time}', busOut: 'تصل أبوظبي {time}', carIn: 'من أبوظبي؟ انطلق قبل {time}', carOut: 'تصل أبوظبي نحو {time}',
    bus: 'حافلة X60 من أبوظبي، {fare} درهمًا. حافلة أخرى؟ اكتب وقتيها.',
  },
};
const say = (key, vars) => FROM_CITY[language()][key].replace(/\{(\w+)\}/g, (_, name) => vars[name]);
const shown = time => (language() === 'ar' ? `\u2066${time}\u2069` : time); // a time reads left to right, in Arabic too

// Bus X60 between Abu Dhabi and the town this day starts in: { fare, in: [{ city, town }], out: [{ town, city }] }, or null.
// Somebody who starts at one of our places came some other way.
export function busFor(rides, start) {
  const bus = rides.find(r => r.id === 'bus-x60'), at = bus?.times?.[start];
  return at ? { fare: bus.price.flat, in: at.in.map(([city, town]) => ({ city, town })), out: at.out.map(([town, city]) => ({ town, city })) } : null;
}

// The times to tap. No bus that has gone, none that comes too late for a bus home the same day, and none home within the hour.
export function busChips(bus, key, arrive, minute) {
  const least = key === 'arrive' ? minute + 1 : Math.max(arrive ?? 0, minute) + 60;
  const last = toMinutes(bus.out.at(-1).town) - 60;
  return (key === 'arrive' ? bus.in : bus.out).map(x => x.town).filter(x => toMinutes(x) >= least && (key === 'depart' || toMinutes(x) <= last));
}

// The small line under a time: the other end of that bus, or the drive.
export function cityNote(form, key, bus) {
  const time = form[key];
  if (!time) return '';
  if (form.by === 'bus') {
    const run = bus?.[key === 'arrive' ? 'in' : 'out'].find(x => x.town === time);
    return run ? say(key === 'arrive' ? 'busIn' : 'busOut', { time: shown(run.city) }) : '';
  }
  const drive = form.by === 'car' && DRIVE[form.station];
  if (!drive) return '';
  const at = toMinutes(time) + (key === 'arrive' ? -drive : drive);
  return at < 0 ? '' : say(key === 'arrive' ? 'carIn' : 'carOut', { time: shown(clockText(at)) });
}

export const busAdvice = bus => say('bus', { fare: bus.fare });
