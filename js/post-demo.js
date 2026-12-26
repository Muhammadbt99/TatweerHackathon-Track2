// The demo's way: two pages in the same browser talk to each other. Nothing is saved and nothing
// leaves this computer, so it needs no internet. When the pages close, it is all gone.
import { isVisit, newId, ownerSay, readyKey, trainArrived } from './visits.js';

const PATIENCE = 1500; // how long a phone waits for a board to answer, in milliseconds

// A phone that scanned the code on the stage (stage.html): its tap goes through our server's memory to that
// one screen. Same calls as below, for js/join.js. The stage asks the server and passes the taps on to its board.
export function roomPost(room, fetcher = (...a) => fetch(...a)) {
  const ask = async (method, id, body) => {
    const answer = await fetcher(`api/rooms/${room}/${id}`, { method, cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => { throw problem('offline'); });
    if (!answer.ok) throw problem({ 404: 'gone', 410: 'again', 429: 'busy' }[answer.status] ?? 'refused');
    return answer.json?.();
  };
  return {
    // 'again': the demo started again. 'gone': our server did, so the phone gets back on (js/join.js).
    // how far the demo is: { step: 'boarding' | 'left' | 'ready', people: on the train with you }
    journey: id => ask('GET', id),
    send: ({ id, ...visit }) => ask('PUT', id, visit),
    cancel: ({ id }) => ask('DELETE', id),
    boards: async () => [], follow() {}, keepTime() {}, tick() {},
  };
}

const problem = why => Object.assign(new Error(why), { why });

// `alone`: the example opened by itself, with no cafe's screen beside it. The visit is kept here, and a board opened later gets it.
export function demoPost(channel, patience = PATIENCE, alone = false) {
  const hear = {};            // what to do with each type of message
  const mine = new Map();     // on a phone: the visits on the board, and whether the cafe marked them here
  const waiting = new Map();  // on a phone: what to do when a board answers
  const say = message => channel.postMessage(message);
  let tellTime = null, follow = null;

  channel.onmessage = ({ data }) => { if (Object.hasOwn(hear, data?.type)) hear[data.type](data); };

  function tell(message, id) {
    return new Promise((done, fail) => {
      const timer = setTimeout(() => { waiting.delete(id); if (alone) done(); else fail(problem('nobody')); }, patience);
      waiting.set(id, why => { clearTimeout(timer); waiting.delete(id); if (why) fail(problem(why)); else done(); });
      say(message);
    });
  }
  hear.got = ({ id, why }) => waiting.get(id)?.(why);

  // a board has just opened: tell it the time and everything we have sent
  hear.hello = () => {
    if (tellTime) say({ type: 'clock', ms: tellTime() });
    for (const { visit } of mine.values()) if (visit) say({ type: 'visit', visit });
  };

  // the cafe pressed "They came" (or undid it): the phone must show the same thing
  hear.came = ({ id, came }) => {
    const entry = mine.get(id);
    if (entry?.came === came) return;
    if (entry) entry.came = came;
    else mine.set(id, { visit: null, came }); // the answer can arrive while a send is still in flight
    follow?.({ id, came, ready: entry?.ready ?? false });
  };
  // the cafe pressed "We're ready" beside a train: everyone on that train is told
  hear.ready = ({ date, train, ready }) => {
    for (const [id, entry] of mine) {
      if (entry.visit?.date !== date || readyKey(entry.visit) !== train || !!entry.ready === ready) continue;
      entry.ready = ready;
      follow?.({ id, came: entry.came, ready });
    }
  };

  return {
    // --- on the phone ---
    async boards() { return []; },
    async send(visit) {
      const entry = mine.get(visit.id), was = entry?.came ?? false;
      await tell({ type: 'visit', visit }, visit.id);
      mine.set(visit.id, { visit, came: entry?.came ?? was });
    },
    async cancel(visit) { await tell({ type: 'cancel', id: visit.id }, visit.id); mine.delete(visit.id); },
    follow(callback) { follow = callback; },
    // what owners said about today: Open, Busy or Closed. Ask any board that is already open, then listen.
    ownerNews(callback) {
      const known = {};
      hear.says = ({ says }) => { Object.assign(known, says); callback({ ...known }); };
      say({ type: 'asksays' });
    },
    // the demo has a pretend clock, and the board follows it
    keepTime(now) { tellTime = now; },
    tick() { if (tellTime) say({ type: 'clock', ms: tellTime() }); },

    // --- on the board ---
    watch({ place, show, clock, said: heardSay }) {
      const visits = new Map(), ready = new Map(); // ready: the train's minute → its date
      const update = () => show([...visits.values()], [...ready.keys()]);
      const answer = (id, change) => {
        const why = visits.get(id)?.came ? 'came' : undefined; // too late to change it: they are here
        if (!why) { change(); update(); }
        say({ type: 'got', id, why });
      };
      hear.visit = ({ visit }) => {
        if (!isVisit(visit) || !visit.demo) return;
        answer(visit.id, () => visits.set(visit.id, { ...visit, key: visit.id, came: false, cameAt: null }));
      };
      // a whole hall at once (js/hall.js): one drawing, not a hundred
      hear.visits = ({ visits: all }) => {
        for (const visit of all) if (isVisit(visit) && visit.demo && !visits.has(visit.id)) visits.set(visit.id, { ...visit, key: visit.id, came: false, cameAt: null });
        update();
      };
      const setReady = ({ date, train, ready: on }) => { if (on) ready.set(train, date); else ready.delete(train); update(); };
      hear.ready = setReady; // the stage pressed it for the cafe
      this.ready = async (train, on) => {
        const date = [...visits.values()].find(v => readyKey(v) === train)?.date;
        if (!date) throw problem('gone');
        setReady({ date, train, ready: on });
        say({ type: 'ready', date, train, ready: on });
      };
      hear.cancel = ({ id }) => answer(id, () => {
        const key = visits.has(id) && readyKey(visits.get(id));
        visits.delete(id);
        if (![...visits.values()].some(v => readyKey(v) === key)) ready.delete(key); // the next group waits for its own answer
      });
      hear.clock = ({ ms }) => clock?.(ms);
      // the owner says how today is; a phone that opens later asks for it. `at` is the board's (pretend) clock.
      let said = null;
      const tellAll = () => { if (said) say({ type: 'says', says: { [place]: said } }); };
      // the stage's "Start again": a fresh demo, with nobody on the board and nothing said
      hear.reset = () => { visits.clear(); ready.clear(); said = null; heardSay?.(null); update(); };
      hear.asksays = tellAll;
      this.tell = async (status, note, at) => {
        const good = ownerSay({ status, note });
        if (!good) throw problem('refused');
        said = { ...good, at };
        tellAll();
        return said;
      };
      // `at`: the board's cafe minutes, so the demo can show who came on time (our server uses its own clock)
      this.mark = async (key, came, at = null) => {
        const visit = visits.get(key);
        if (!visit || visit.came === came) return;
        visit.came = came;
        visit.cameAt = came ? at : null;
        if (!came) visit.scanned = false; // our server does the same
        update();
        say({ type: 'came', id: visit.id, came });
      };
      // the example's changing code. It is made up here and opens nothing: on our server it is proof.py's
      const EVERY = 30000;
      let made = null;
      this.code = async () => {
        const at = Math.floor(Date.now() / EVERY);
        if (made?.at !== at) made = { at, code: newId().slice(0, 16) };
        return { code: made.code, left: (at + 1) * EVERY - Date.now(), every: EVERY };
      };
      // "Scan it as the guest": the next group today checks itself in, by the same rules
      this.scan = async ({ date, minutes }) => {
        const next = [...visits.values()].filter(v => v.date === date && !v.came).sort((a, b) => a.expected - b.expected)[0];
        if (!next) throw problem('gone');
        if (!trainArrived(next, minutes)) throw Object.assign(problem('early'), { visit: next });
        visits.set(next.id, { ...next, came: true, cameAt: Math.floor(minutes), scanned: true });
        update();
        say({ type: 'came', id: next.id, came: true });
      };
      this.add = visit => hear.visit({ visit }); // the example an owner is sent starts with somebody on it (js/board.js)
      update();
      say({ type: 'hello' });
      return () => { for (const type of ['visit', 'visits', 'ready', 'cancel', 'reset', 'clock', 'asksays']) delete hear[type]; };
    },
  };
}
