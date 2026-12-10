// Remembers your trip on this phone only. In the demo nothing is written,
// so showing the app to someone can never touch your real plan.
export const isDemo = new URLSearchParams(location.search).get('demo') === '1';

const memory = new Map();

export function load(key) {
  try {
    const text = isDemo ? memory.get(key) : localStorage.getItem(`liwa.${key}`);
    return text ? JSON.parse(text) : null;
  } catch { return null; } // blocked or damaged storage: start fresh
}

export function save(key, value) {
  const text = JSON.stringify(value);
  if (isDemo) { memory.set(key, text); return; }
  try { localStorage.setItem(`liwa.${key}`, text); } catch { /* private mode: the app still works */ }
}
