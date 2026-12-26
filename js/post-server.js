// The real way: through serve.py. Many hosts have no such server, so everything here expects
// to be let down, and says so.
const LOOK_AGAIN = 1500;  // the board asks for news this often, in milliseconds
const PATIENCE = 6000;
const NEWS_AGAIN = 60000;  // a phone asks what owners said about today this often, while you look at it
const NEWS_PATIENCE = 4000; // and waits this long: with a weak signal, the last answer will do

const problem = why => Object.assign(new Error(why), { why });
const WHY = { 403: 'key', 404: 'gone', 409: 'came', 425: 'early', 429: 'busy' };

async function ask(method, path, { body, key, door, patience = PATIENCE } = {}) {
  let response;
  try {
    response = await fetch(`api/${path}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(patience),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Board-Key': key }), ...(door && { 'X-Join-Door': door }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw problem('offline'); }
  // `unsure`: a broken server, or a Wi-Fi login page, answered in its place. That is no signal, not a no.
  if (!response.ok) throw Object.assign(problem(WHY[response.status] ?? 'refused'), { unsure: response.status >= 500 });
  // some hosts answer every address with a web page and say "OK", so look at what they really said
  const answer = await response.json().catch(() => null);
  if (answer?.ok !== true) throw Object.assign(problem('refused'), { unsure: true });
  return answer;
}

export function serverPost() {
  const mine = new Map(); // on a phone: id → { came: the cafe has marked it here, ready: the cafe is ready for its train }
  let follow = null, timer = null, checking = false;

  // A small poll: the board has no way to push to a phone on another network.
  async function check() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      for (const [id, was] of mine) {
        try {
          const answer = await ask('GET', `visits/${id}`);
          const is = { came: answer.came === true, ready: answer.ready === true };
          if (typeof answer.came === 'boolean' && (is.came !== was.came || is.ready !== was.ready)) {
            mine.set(id, is);
            follow?.({ id, ...is });
          }
        } catch { /* a lost connection is not a cancellation; try again next time */ }
      }
    } finally { checking = false; }
  }

  return {
    // --- on the phone ---
    async boards() {
      const answer = await ask('GET', 'boards').catch(() => null);
      return Array.isArray(answer?.boards) ? answer.boards : Object.assign([], { failed: true }); // no answer is not the same as no cafe
    },
    // `door` is the code from an owner's audience QR code: only for demo taps from join.html
    async send({ id, ...visit }, door) {
      try { await ask('PUT', `visits/${id}`, { body: visit, door }); mine.set(id, { came: false, ready: false }); }
      catch (error) {
        // a 409 means the cafe already marked them here; tell the phone even if it missed the poll
        if (error.why === 'came') { mine.set(id, { came: true, ready: false }); follow?.({ id, came: true, ready: false }); }
        throw error;
      }
    },
    // this phone scanned the code on the cafe's screen (js/here-page.js)
    async here(id, code) { await ask('POST', `here/${id}`, { body: { code } }); },
    async cancel({ id }) { await ask('DELETE', `visits/${id}`); mine.delete(id); },
    follow(callback, known = []) {
      follow = callback;
      for (const { id, came, ready } of known) if (!mine.has(id)) mine.set(id, { came: !!came, ready: !!ready });
      if (!timer) timer = setInterval(check, 3000);
    },

    // What owners said about today, for everyone: { place: { status, note, at } }. null: no answer.
    ownerNews(callback) {
      const askNow = async () => {
        if (document.hidden) return;
        const answer = await ask('GET', 'says', { patience: NEWS_PATIENCE }).catch(() => null);
        callback(answer && typeof answer.says === 'object' ? answer.says : null);
      };
      askNow();
      setInterval(askNow, NEWS_AGAIN);
      document.addEventListener('visibilitychange', askNow);
    },

    // --- on the board ---
    // `said` hears what this board told visitors about today, so a reload shows the button still pressed
    watch({ place, key, show, lost, clock, said }) {
      const path = `boards/${encodeURIComponent(place)}`;
      let timer, stopped = false, changes = 0;
      const look = async () => {
        clearTimeout(timer);
        const before = changes;
        let wait = LOOK_AGAIN;
        try {
          const answer = await ask('GET', path, { key });
          // if you pressed a button while we were asking, this answer is already out of date
          if (!stopped && before === changes) { clock?.(answer.now); show(answer.visits, answer.ready ?? [], answer.reviews ?? null); said?.(answer.say ?? null); }
        } catch (error) {
          if (!stopped) lost(error.why);
          if (error.why === 'key') wait = 30000;
        }
        if (!stopped) timer = setTimeout(look, wait);
      };
      this.mark = async (n, came) => { changes++; await ask('POST', `${path}/came`, { key, body: { key: n, came } }); changes++; await look(); };
      // "We're ready", for everyone coming off one of today's trains
      this.ready = async (train, ready) => { changes++; try { await ask('POST', `${path}/ready`, { key, body: { train, ready } }); } finally { changes++; } await look(); };
      // Open, Busy or Closed today, and a short line → { status, note, at }. Our server keeps its own time.
      this.tell = async (status, note) => {
        changes++;
        try { return (await ask('POST', `${path}/status`, { key, body: { status, note } })).say; } finally { changes++; }
      };
      // the changing code guests scan when they arrive (js/proof.js) → { code, left, every }
      this.code = () => ask('GET', `${path}/code`, { key });
      this.counts = async () => (await ask('GET', `${path}/counts`, { key })).counts;
      // audience mode: show (true) or hide (false) the QR code's short code → { door, until } or null
      this.audience = async open => (await ask('POST', `${path}/audience`, { key, body: { open } })).audience;
      const wake = () => { if (!document.hidden) look(); };
      document.addEventListener('visibilitychange', wake);
      look();
      return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
    },
  };
}
