// The real way: through serve.py. Many hosts have no such server, so everything here expects
// to be let down, and says so.
const LOOK_AGAIN = 2000;  // the board asks for news this often, in milliseconds
const PATIENCE = 6000;

const problem = why => Object.assign(new Error(why), { why });
const WHY = { 403: 'key', 409: 'came' };

async function ask(method, path, { body, key } = {}) {
  let response;
  try {
    response = await fetch(`api/${path}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(PATIENCE),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Board-Key': key }) },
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
  return {
    // --- on the phone ---
    async boards() {
      const answer = await ask('GET', 'boards').catch(() => null);
      return Array.isArray(answer?.boards) ? answer.boards : [];
    },
    async send({ id, ...visit }) { await ask('PUT', `visits/${id}`, { body: visit }); },
    async cancel({ id }) { await ask('DELETE', `visits/${id}`); },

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
      const wake = () => { if (!document.hidden) look(); };
      document.addEventListener('visibilitychange', wake);
      look();
      return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
    },
  };
}
