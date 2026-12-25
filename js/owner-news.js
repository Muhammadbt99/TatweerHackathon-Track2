// What owners said about today on their boards (Open, Busy or Closed today, and one short line), on the
// visitor's phone. Heard from our server, or in the demo from the board in the same browser. The last
// answer is kept with its time, so with no signal we can still show it, and say how old it is.
// A status from an earlier cafe day is no status, and we never make one up.
import { now } from './clock.js';
import { isDemo, load, save } from './store.js';
import { post } from './post.js';
import { cafeNow, todaysSays, withOwnerSays } from './visits.js';

const KEY = 'ownerSays';
let heard = load(KEY) ?? { says: {}, at: 0 }; // `at`: when we last heard, on the app's clock
let live = null;    // did the last ask get an answer? null: not asked yet, so no "no signal" either
let base = null;    // the planner's data as our files have it
let closedKey = null;

const today = () => cafeNow(now()).date;
const saysToday = () => todaysSays(heard.says, today());

// What this place's owner said, only for a trip today: for any other day nobody has said anything.
export function ownerSays(app, id) {
  const trip = app.trip();
  return trip?.date === today() ? saysToday()[id] ?? null : null;
}

// Minutes since we last heard, when the last ask got no answer. null while we are hearing.
export const newsAge = () => (live === false && heard.at ? Math.max(0, Math.round((now() - heard.at) / 60000)) : null);

// The planner sees "Closed today" as closed. New data only when the closed places change, because the
// planner remembers its answers for each set of data.
function apply(app) {
  base ??= app.data.plain ?? app.data.plan; // without a sunset in it (js/sunset-day.js)
  const says = saysToday(), key = `${today()}|${Object.keys(says).filter(id => says[id].status === 'closed').sort()}`;
  if (key === closedKey) return false;
  closedKey = key;
  app.data.plan = withOwnerSays(base, says, today());
  return true;
}

let following = false;
export function followOwners(app) { // again whenever a new board is found (js/coming.js): it only starts once
  if (following || !post.ownerNews) return;
  apply(app);
  // On our server, only once an owner has agreed: before that there is no board to hear from, and
  // many hosts of this app have no server at all.
  if (!isDemo && !app.data.places.some(p => p.ownerAgreed === true)) return;
  following = true;
  post.ownerNews(says => {
    const before = JSON.stringify([saysToday(), live]);
    if (says === null) live = false;
    else {
      heard = { says, at: now() };
      live = true;
      save(KEY, heard);
    }
    const planChanged = apply(app);
    if ((planChanged || before !== JSON.stringify([saysToday(), live])) && app.screen === 'day') app.redraw();
  });
}
