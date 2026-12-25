// Going to another page: its files are fetched before the tap, so it opens at once (sw.js does the fetching; css/base.css
// has the fade). Quiet everywhere else: with no service worker, or when the phone is saving data, nothing happens.
const page = a => a?.href && a.origin === location.origin && a.pathname !== location.pathname && !a.target && a.pathname.endsWith('.html') && a.href.split(/[?#]/)[0];

export function warm(links, sw = navigator.serviceWorker) {
  const pages = [...new Set([...links].map(page).filter(Boolean))];
  if (pages.length && !navigator.connection?.saveData) sw?.controller?.postMessage({ type: 'warm', pages });
}

if (globalThis.document?.addEventListener && globalThis.navigator?.serviceWorker) {
  const soon = globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 200));
  // what is on the screen a moment after it opens, then whatever a finger or a mouse comes near
  addEventListener('load', () => setTimeout(() => soon(() => warm([...document.links].filter(a => a.getClientRects().length))), 1200));
  for (const type of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(type, e => { const a = e.target.closest?.('a'); if (a) warm([a]); }, { passive: true });
}
