// Where the phone is, asked once. A phone's first answer is often a guess from the internet connection, kilometres
// out, and GPS sharpens it over the next seconds. So we wait for a good one, and never pass on a bad guess.
export const GOOD = 50; // metres: good enough to stop waiting

// → coords ({ latitude, longitude, accuracy }), the best we got within `wait`. Fails with an Error whose `why` is
// 'none' (refused, or no answer) or 'rough' (only a guess wider than `most` metres).
export function locate({ most = 1000, wait = 15000, geo = globalThis.navigator?.geolocation } = {}) {
  const fail = why => Object.assign(new Error(why), { why });
  return new Promise((resolve, reject) => {
    if (!geo) { reject(fail('none')); return; }
    let best = null, over = false, watch = null;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      if (watch !== null) geo.clearWatch(watch);
      if (best && best.accuracy <= most) resolve(best); else reject(fail(best ? 'rough' : 'none'));
    };
    const timer = setTimeout(end, wait);
    watch = geo.watchPosition(({ coords }) => {
      if (!best || coords.accuracy < best.accuracy) best = coords;
      if (best.accuracy <= GOOD) end();
    }, error => { if (error.code === 1 || !best) end(); }, { enableHighAccuracy: true, timeout: wait, maximumAge: 0 });
    if (over) geo.clearWatch(watch); // it answered before we had its number
  });
}
