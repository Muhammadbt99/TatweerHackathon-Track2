// Ask about Liwa: the server (guide.py) sends the question to Claude with our data and answers from it only.
// Nothing is kept on the server or here. Without a key on the server, or offline, the app simply has no Ask.
import { isDemo } from './store.js';

export const QUESTION_MOST = 300; // guide.py QUESTION_MOST
export const BEFORE_MOST = 2; // earlier questions sent along for a follow-up; guide.py BEFORE_MOST

const problem = why => Object.assign(new Error(why), { why });

// Is Ask working on this server? Asked once a visit: Home and Now show their link only if it is.
let checked = null;
export function askAvailable() {
  if (navigator.onLine === false) return Promise.resolve(false); // no signal: no Ask, and no failed request
  if (isDemo) return Promise.resolve(false); // the example talks to no server
  checked ??= fetch('api/ask', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    .then(r => (r.ok ? r.json() : null)).then(a => a?.available === true).catch(() => false);
  return checked;
}

export async function askQuestion(question, lang, before = []) {
  let response;
  try {
    response = await fetch('api/ask', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, lang, before: before.slice(-BEFORE_MOST) }),
    });
  } catch { throw problem('offline'); }
  if (!response.ok) throw problem({ 400: 'wrong', 429: 'busy', 503: 'none' }[response.status] ?? 'none');
  const answer = await response.json().catch(() => null);
  if (answer?.ok !== true) throw problem('none');
  return answer.answer; // null: it would not answer that one
}
