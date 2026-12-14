// What makes today busier or quieter than a usual day in Liwa: the weekend, a public holiday, the school
// break, the festival, and the weather. On the board these stay reasons, not a count: the only number there is
// the taps it really got. For businesses, js/visitors.js turns them into an estimate, labelled as one.

// "2026-12-19" → 6 (Saturday), whatever time zone the screen is in
const weekday = date => new Date(`${date}T12:00:00Z`).getUTCDay();
const within = (date, from, to) => date >= from && date <= to;

// { date, calendar, festival: { from, to }, weather: { max, rain } for that date, or null } → [{ key, up, name? }]
export function dayReasons({ date, calendar, festival = null, weather = null }) {
  const reasons = [];
  const holiday = calendar.holidays.find(h => h.date === date);
  if (holiday) reasons.push({ key: 'holiday', up: true, name: holiday.name });
  const school = calendar.schoolBreaks.find(b => within(date, b.from, b.to));
  if (!holiday && calendar.weekend.includes(weekday(date))) reasons.push({ key: 'weekend', up: true });
  else if (!holiday && !school) reasons.push({ key: 'workday', up: false }); // in the school break, families are free
  if (school) reasons.push({ key: 'school', up: true, name: school.name });
  const half = calendar.halfDay;
  if (half && !holiday && weekday(date) === half.day) reasons.push({ key: 'halfday', up: true, name: half.name });
  if (festival && within(date, festival.from, festival.to)) reasons.push({ key: 'festival', up: true });
  if (weather) {
    const { hot, pleasant } = calendar.weather;
    reasons.weather = weather; // the numbers themselves, for js/visitors.js
    if (weather.rain >= 1) reasons.push({ key: 'rain', up: false, max: weather.max, rain: weather.rain });
    else if (weather.max >= hot) reasons.push({ key: 'hot', up: false, max: weather.max });
    else if (weather.max <= pleasant) reasons.push({ key: 'mild', up: true, max: weather.max });
  }
  return reasons;
}

// Two more reasons up than down → busier; more down than up → quieter; otherwise a usual day.
export function dayLook(reasons) {
  const score = reasons.reduce((sum, r) => sum + (r.up ? 1 : -1), 0);
  return score >= 2 ? 'busier' : score < 0 ? 'quieter' : 'usual';
}

// The top temperature and rain in Liwa for the next 16 days, from Open-Meteo (free, no key, nothing about
// anyone is sent): { '2026-12-19': { max: 26, rain: 0 }, … }. Any failure gives {}: the weather is simply left out.
export async function liwaWeather(calendar, fetcher = globalThis.fetch) {
  try {
    const { latitude, longitude } = calendar.weather;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}`
      + '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=Asia%2FDubai&past_days=1&forecast_days=16';
    const reply = await fetcher(url);
    if (!reply.ok) return {};
    const daily = (await reply.json())?.daily ?? {};
    const out = {};
    (daily.time ?? []).forEach((date, i) => {
      const max = daily.temperature_2m_max?.[i], rain = daily.precipitation_sum?.[i];
      const min = daily.temperature_2m_min?.[i], wind = daily.wind_speed_10m_max?.[i]; // °C at night, km/h
      if (!Number.isFinite(max)) return;
      out[date] = { max: Math.round(max), rain: Number.isFinite(rain) ? rain : 0 };
      if (Number.isFinite(min)) out[date].min = Math.round(min);
      if (Number.isFinite(wind)) out[date].wind = Math.round(wind);
    });
    return out;
  } catch {
    return {};
  }
}
