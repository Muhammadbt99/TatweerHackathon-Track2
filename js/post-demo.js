// The demo's way: two pages in the same browser talk to each other. Nothing is saved and nothing
// leaves this computer, so it needs no internet. When the pages close, it is all gone.
import { isVisit } from './visits.js';

const PATIENCE = 1500; // how long a phone waits for a board to answer, in milliseconds

const problem = why => Object.assign(new Error(why), { why });

export function demoPost(channel, patience = PATIENCE) {
  const hear = {};            // what to do with each type of message
  const mine = new Map();     // on a phone: the visits on the board
  const waiting = new Map();  // on a phone: what to do when a board answers
  const say = message => channel.postMessage(message);
  let tellTime = null;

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
    for (const visit of mine.values()) say({ type: 'visit', visit });
  };

  return {
    // --- on the phone ---
    async boards() { return []; },
    async send(visit) { await tell({ type: 'visit', visit }, visit.id); mine.set(visit.id, visit); },
    async cancel(visit) { await tell({ type: 'cancel', id: visit.id }, visit.id); mine.delete(visit.id); },
    // the demo has a pretend clock, and the board follows it
    keepTime(now) { tellTime = now; },
    tick() { if (tellTime) say({ type: 'clock', ms: tellTime() }); },

    // --- on the board ---
    watch({ show, clock }) {
      const visits = new Map();
      const update = () => show([...visits.values()]);
      const answer = (id, change) => {
        const why = visits.get(id)?.came ? 'came' : undefined; // too late to change it: they are here
        if (!why) { change(); update(); }
        say({ type: 'got', id, why });
      };
      hear.visit = ({ visit }) => {
        if (!isVisit(visit) || !visit.demo) return;
        answer(visit.id, () => visits.set(visit.id, { ...visit, key: visit.id, came: false }));
      };
      hear.cancel = ({ id }) => answer(id, () => visits.delete(id));
      hear.reset = () => { visits.clear(); update(); };
      hear.clock = ({ ms }) => clock?.(ms);
      this.mark = async (key, came) => { if (visits.has(key)) { visits.get(key).came = came; update(); } };
      update();
      say({ type: 'hello' });
      return () => { for (const type of ['visit', 'cancel', 'reset', 'clock']) delete hear[type]; };
    },
  };
}
