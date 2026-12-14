// Beside the phone, on a wide screen: what Qadimoon is, the screen's big number, the self-playing demo,
// a QR code that opens this page on a real phone, and the three doors. On a phone this is hidden (css/desk.css).
import { el, icon } from './dom.js';
import { t, language } from './words.js';
import { qrSvg } from './qr.js';
import { now } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';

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

const $ = id => document.getElementById(id);

// The phone's clock in its status bar: the app's own time, so the demo's pretend day shows there too.
function statusTime() {
	const ms = now();
	$('status-time').textContent = clockText(dubaiMinutes(ms, dubaiDate(ms)));
}

// The words in the sky, again, as big as the space allows. aria-hidden: the phone already says them.
// Their own class names, so nothing styled or looked for as the sky's words finds these too.
export function deskSky(nodes) {
	const sky = $('desk-sky');
	if (!sky) return;
	for (const node of nodes) node.className = node.className.replace(/\bin\b/, '').replace(/\bsky-/g, 'desk-sky-').trim();
	sky.replaceChildren(...nodes);
	sky.hidden = !nodes.length;
}

// Drawn again with every screen and language: the QR code's link follows both.
export const wide = globalThis.matchMedia?.('(min-width: 900px)'); // none in the unit tests

export function drawDesk() {
	const box = $('desk');
	if (!box) return;
	if (!wide?.matches) { clearInterval(drawDesk.timer); box.replaceChildren(); delete box.dataset.key; return; } // a phone: nothing beside it
	statusTime();
	clearInterval(drawDesk.timer);
	drawDesk.timer = setInterval(statusTime, 15_000);

	const lang = `lang=${language()}`;
	const link = phoneLink(location.href, language());
	// Only rebuilt when the language or the link changes: leaving a time box redraws the screen, and a link
	// replaced between press and release would never get the click (the same reason as drawBar in js/app.js).
	if (box.dataset.key === link) return;
	box.dataset.key = link;
	let code = null;
	try { code = qrSvg(link, t('desk.code')); } catch { /* an address too long for a code: no code, the words still say it */ }
	const shown = new URL(link);
	box.setAttribute('aria-label', t('desk.label'));
	box.replaceChildren(
		el('p', { class: 'desk-brand' }, icon('train'), t('appName')),
		el('p', { class: 'desk-means' }, el('span', { lang: 'ar' }, t('appName', {}, 'ar')), ' ', t('brandMeans')),
		el('h2', { class: 'desk-tag' }, t('tagline')),
		el('div', { class: 'desk-sky', id: 'desk-sky', 'aria-hidden': 'true', hidden: true }),
		el('div', { class: 'desk-go' },
			el('a', { class: 'desk-watch', href: `demo/?${lang}` },
				el('span', { class: 'desk-play' }, icon('play')),
				el('span', {}, el('strong', {}, t('desk.watch')), el('small', {}, t('desk.watchWhy')))),
			el('figure', { class: 'desk-qr' }, code,
				el('figcaption', {}, el('strong', {}, t('desk.phone')), el('small', {}, t('desk.scan')),
					el('small', { class: 'desk-url', dir: 'ltr' }, shown.host + shown.pathname.replace(/\/$/, '')))),
			el('div', { class: 'desk-doors' },
			el('p', { id: 'desk-doors' }, t('desk.doors')),
			el('ul', { 'aria-labelledby': 'desk-doors' },
				el('li', {}, el('a', { href: '#train' }, icon('train'), t('desk.visitors'))),
				el('li', {}, el('a', { href: `board.html?demo=1&${lang}` }, icon('board'), t('desk.owners'))),
				el('li', {}, el('a', { href: `gaps.html?${lang}` }, icon('stall'), t('desk.locals')))))));
}
