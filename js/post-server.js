// The real way: through serve.py. Many hosts have no such server, so everything here expects
// to be let down, and says so.
const LOOK_AGAIN = 1500;  // the board asks for news this often, in milliseconds
const PATIENCE = 6000;

const problem = why => Object.assign(new Error(why), { why });
const WHY = { 403: 'key', 409: 'came', 425: 'early', 429: 'busy' };

async function ask(method, path, { body, key, door } = {}) {
  let response;
  try {
    response = await fetch(`api/${path}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(PATIENCE),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Board-Key': key }), ...(door && { 'X-Join-Door': door }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw problem('offline'); }
  if (!response.ok) throw problem(WHY[response.status] ?? 'refused');
  // some hosts answer every address with a web page and say "OK", so look at what they really said
  const answer = await response.json().catch(() => null);
  if (answer?.ok !== true) throw problem('refused');
  return answer;
}

export function serverPost() {
  const mine = new Map(); // on a phone: id → whether the cafe has marked it here
  let follow = null, timer = null, checking = false;

  // A small poll: the board has no way to push to a phone on another network.
  async function check() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      for (const [id, was] of mine) {
        try {
          const answer = await ask('GET', `visits/${id}`);
          if (typeof answer.came === 'boolean' && answer.came !== was) {
            mine.set(id, answer.came);
            follow?.({ id, came: answer.came });
          }
        } catch { /* a lost connection is not a cancellation; try again next time */ }
      }
    } finally { checking = false; }
  }

  return {
    // --- on the phone ---
    async boards() {
      const answer = await ask('GET', 'boards').catch(() => null);
      return Array.isArray(answer?.boards) ? answer.boards : [];
    },
    // `door` is the code from an owner's audience QR code: only for demo taps from join.html
    async send({ id, ...visit }, door) {
      try { await ask('PUT', `visits/${id}`, { body: visit, door }); mine.set(id, false); }
      catch (error) {
        // a 409 means the cafe already marked them here; tell the phone even if it missed the poll
        if (error.why === 'came') { mine.set(id, true); follow?.({ id, came: true }); }
        throw error;
      }
    },
    async cancel({ id }) { await ask('DELETE', `visits/${id}`); mine.delete(id); },
    follow(callback, known = []) {
      follow = callback;
      for (const { id, came } of known) if (!mine.has(id)) mine.set(id, !!came);
      if (!timer) timer = setInterval(check, 3000);
    },

    // --- on the board ---
    watch({ place, key, show, lost, clock }) {
      const path = `boards/${encodeURIComponent(place)}`;
      let timer, stopped = false, changes = 0;
      const look = async () => {
        clearTimeout(timer);
        const before = changes;
        let wait = LOOK_AGAIN;
        try {
          const answer = await ask('GET', path, { key });
          // if you pressed a button while we were asking, this answer is already out of date
          if (!stopped && before === changes) { clock?.(answer.now); show(answer.visits); }
        } catch (error) {
          if (!stopped) lost(error.why);
          if (error.why === 'key') wait = 30000;
        }
        if (!stopped) timer = setTimeout(look, wait);
      };
      this.mark = async (n, came) => { changes++; await ask('POST', `${path}/came`, { key, body: { key: n, came } }); changes++; await look(); };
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
