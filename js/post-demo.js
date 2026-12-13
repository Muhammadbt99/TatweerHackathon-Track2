// The demo's way: two pages in the same browser talk to each other. Nothing is saved and nothing
// leaves this computer, so it needs no internet. When the pages close, it is all gone.
import { isVisit, ownerSay } from './visits.js';

const PATIENCE = 1500; // how long a phone waits for a board to answer, in milliseconds

const problem = why => Object.assign(new Error(why), { why });

export function demoPost(channel, patience = PATIENCE) {
  const hear = {};            // what to do with each type of message
  const mine = new Map();     // on a phone: the visits on the board, and whether the cafe marked them here
  const waiting = new Map();  // on a phone: what to do when a board answers
  const say = message => channel.postMessage(message);
  let tellTime = null, follow = null;

  channel.onmessage = ({ data }) => { if (Object.hasOwn(hear, data?.type)) hear[data.type](data); };

  function tell(message, id) {
    return new Promise((done, fail) => {
      const timer = setTimeout(() => { waiting.delete(id); fail(problem('nobody')); }, patience);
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
    follow?.({ id, came });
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
      const visits = new Map();
      const update = () => show([...visits.values()]);
      const answer = (id, change) => {
        const why = visits.get(id)?.came ? 'came' : undefined; // too late to change it: they are here
        if (!why) { change(); update(); }
        say({ type: 'got', id, why });
      };
      hear.visit = ({ visit }) => {
        if (!isVisit(visit) || !visit.demo) return;
        answer(visit.id, () => visits.set(visit.id, { ...visit, key: visit.id, came: false, cameAt: null }));
      };
      hear.cancel = ({ id }) => answer(id, () => visits.delete(id));
      hear.clock = ({ ms }) => clock?.(ms);
      // the owner says how today is; a phone that opens later asks for it. `at` is the board's (pretend) clock.
      let said = null;
      const tellAll = () => { if (said) say({ type: 'says', says: { [place]: said } }); };
      // the stage's "Start again": a fresh demo, with nobody on the board and nothing said
      hear.reset = () => { visits.clear(); said = null; heardSay?.(null); update(); };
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
        update();
        say({ type: 'came', id: visit.id, came });
      };
      update();
      say({ type: 'hello' });
      return () => { for (const type of ['visit', 'cancel', 'reset', 'clock', 'asksays']) delete hear[type]; };
    },
  };
}
