// On a wide screen the app is a desktop app (css/desk.css). At the foot of the page, a small card with a
// QR code that opens this same screen, in this language, on a phone. On a phone this is hidden.
import { el } from './dom.js';
import { t, language } from './words.js';
import { qrSvg } from './qr.js';

export const LIVE = 'https://track2.technebula.org/'; // the same address as the demo's QR code (scripts/demo-qr.js)
const LOOPBACK = /^(localhost|127(\.\d{1,3}){3}|\[::1\])$/;

// The address the QR code opens: this page and screen, in this language. A laptop showing the app from
// localhost or its own disk cannot be reached from a phone, so then the code points at the live site.
export function phoneLink(href, lang) {
	const here = new URL(href);
	const url = here.protocol === 'file:' || LOOPBACK.test(here.hostname) ? new URL(here.search + here.hash, LIVE) : here;
	url.searchParams.set('lang', lang);
	return url.href;
}

export const wide = globalThis.matchMedia?.('(min-width: 900px)'); // none in the unit tests

// Drawn again with every screen and language: the QR code's link follows both.
export function drawDesk() {
	const box = document.getElementById('desk');
	if (!box) return;
	if (!wide?.matches) { box.replaceChildren(); delete box.dataset.key; return; } // a phone: already there
	const link = phoneLink(location.href, language());
	if (box.dataset.key === link) return; // only rebuilt when the link changes
	box.dataset.key = link;
	let code = null;
	try { code = qrSvg(link, t('desk.code')); } catch { /* an address too long for a code: no code, the words still say it */ }
	const shown = new URL(link);
	box.setAttribute('aria-label', t('desk.label'));
	box.replaceChildren(
		el('figure', { class: 'desk-qr' }, code,
			el('figcaption', {}, el('strong', {}, t('desk.phone')), el('small', {}, t('desk.scan')),
				el('small', { class: 'desk-url', dir: 'ltr' }, shown.host + shown.pathname.replace(/\/$/, '')))));
}
