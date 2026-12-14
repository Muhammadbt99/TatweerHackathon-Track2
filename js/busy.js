// What makes today busier or quieter than a usual day in Liwa: the weekend, a public holiday, the school
// break, the festival, and the weather. These are reasons, not a count: nobody publishes how many people come,
// so the board never turns them into a number. The only number on the board is the taps it really got.

// "2026-12-19" → 6 (Saturday), whatever time zone the screen is in
const weekday = date => new Date(`${date}T12:00:00Z`).getUTCDay();
const within = (date, from, to) => date >= from && date <= to;

// { date, calendar, festival: { from, to }, weather: { max, rain } | null } → [{ key, up, name? }]
export function dayReasons({ date, calendar, festival = null, weather = null }) {
  const reasons = [];
  const holiday = calendar.holidays.find(h => h.date === date);
  if (holiday) reasons.push({ key: 'holiday', up: true, name: holiday.name });
  else if (calendar.weekend.includes(weekday(date))) reasons.push({ key: 'weekend', up: true });
  else reasons.push({ key: 'workday', up: false });
  const school = calendar.schoolBreaks.find(b => within(date, b.from, b.to));
  if (school) reasons.push({ key: 'school', up: true, name: school.name });
  if (festival && within(date, festival.from, festival.to)) reasons.push({ key: 'festival', up: true });
  if (weather) {
    const { hot, pleasant } = calendar.weather;
    if (weather.rain >= 1) reasons.push({ key: 'rain', up: false, max: weather.max });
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

// Today's top temperature and rain in Liwa, from Open-Meteo (free, no key, nothing about you is sent).
// Any failure gives null: the board simply leaves the weather out.
export async function liwaWeather(calendar, fetcher = globalThis.fetch) {
  try {
    const { latitude, longitude } = calendar.weather;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}`
      + '&daily=temperature_2m_max,precipitation_sum&timezone=Asia%2FDubai&forecast_days=1';
    const reply = await fetcher(url);
    if (!reply.ok) return null;
    const daily = (await reply.json())?.daily;
    const max = daily?.temperature_2m_max?.[0], rain = daily?.precipitation_sum?.[0];
    return Number.isFinite(max) ? { max: Math.round(max), rain: Number.isFinite(rain) ? rain : 0 } : null;
  } catch {
    return null;
  }
}
