// A few small sounds, made here in code: no sound files, so they work offline and weigh nothing.
//   tap      a soft click, when a button is pressed
//   ding     two notes and the rattle of the flaps: a new visitor on the cafe's board
//   chime    three notes, like a station announcement: the demo starts again
//   whoosh   a breath of air: the demo moves to the next scene
//   success  two rising notes: "I'm coming" was sent
//
// Browsers only allow sound after somebody taps, and we never try before that: nothing plays, and no
// AudioContext is even made, until a real tap or key press on this page (unlock). A page shown inside
// another page (the demo's frames) stays silent, so a sound is never heard twice.
// Whether sound is wanted is remembered on this device, one choice per place (the demo, the board, the app).

const KEY = 'liwa.sound.';

// One page's sound. Everything it touches comes in from outside, so a test can give it a fake.
//   name      which choice to remember ('demo', 'board', 'app')
//   start     wanted before anybody chooses
//   storage   where the choice is kept (null: kept for this visit only)
//   audio     makes the AudioContext, only ever inside a tap
//   framed    true inside another page: never a sound
export function makeSound({ name, start = true, storage = globalThis.localStorage ?? null, audio = () => new AudioContext(), framed = false } = {}) {
	let choice = read(storage, name); // true, false, or null when nobody has chosen
	let unlocked = false, context = null, out = null;
	const watchers = new Set();

	const wanted = () => choice ?? start;
	const audible = () => unlocked && wanted() && !framed;
	const tell = () => watchers.forEach(fn => fn(audible()));

	function wake() {
		if (!context) {
			try { context = audio(); } catch { return null; } // a browser with no Web Audio: just no sound
			out = context.createGain();
			out.gain.value = 0.55; // quiet: a stall is noisy, but these are cues, not music
			out.connect(context.destination);
		}
		if (context.state === 'suspended') context.resume?.();
		return context;
	}

	function set(on) {
		choice = Boolean(on);
		try { storage?.setItem(KEY + name, choice ? 'on' : 'off'); } catch { /* private mode: kept for this visit */ }
		tell();
	}

	const sound = {
		audible,
		wanted,
		// Call from inside a real tap or key press. Only then may sound start. Returns true if it just woke up.
		unlock() {
			if (unlocked || framed) return false;
			unlocked = true;
			if (wanted()) wake();
			tell();
			return audible();
		},
		// The sound button, pressed: whatever you hear now, the other. Its press is the tap that unlocks.
		toggle() {
			const next = !audible();
			unlocked = !framed;
			set(next);
			if (audible()) { wake(); sound.play('tap'); }
			return audible();
		},
		set,
		// Play one sound, if sound is on and allowed. Returns true if it played.
		play(kind) {
			if (!audible() || !SOUNDS[kind] || !wake()) return false;
			try { SOUNDS[kind](context, out, context.currentTime + 0.02); } catch { return false; }
			return true;
		},
		onChange(fn) { watchers.add(fn); return () => watchers.delete(fn); },
		// Unlock at the first real tap or key press anywhere on the page, except on the sound button itself
		// (its own press decides, or it would turn on and straight off). Only trusted events: a script's
		// click is not somebody tapping.
		listen(page = globalThis.document, skip = '[data-sound]') {
			const first = event => {
				if (!event.isTrusted || event.target?.closest?.(skip)) return;
				sound.unlock();
				for (const type of TYPES) page.removeEventListener(type, first, true);
			};
			for (const type of TYPES) page?.addEventListener(type, first, true);
		},
	};
	return sound;
}

const TYPES = ['pointerdown', 'keydown'];

function read(storage, name) {
	try {
		const text = storage?.getItem(KEY + name);
		return text === 'on' ? true : text === 'off' ? false : null;
	} catch { return null; }
}

// ---------- the sounds ----------

// One note that fades away.
function note(c, out, pitch, start, length, loud, type = 'sine') {
	const tone = c.createOscillator(), volume = c.createGain();
	tone.type = type;
	tone.frequency.value = pitch;
	volume.gain.setValueAtTime(0, start);
	volume.gain.linearRampToValueAtTime(loud, start + 0.012);
	volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
	tone.connect(volume).connect(out);
	tone.start(start);
	tone.stop(start + length + 0.05);
}

// A bell: the note, and a quieter one an octave up.
function bell(c, out, pitch, start, length, loud) {
	note(c, out, pitch, start, length, loud);
	note(c, out, pitch * 2, start, length * 0.5, loud * 0.25);
}

// A short burst of noise, shaped by a filter: a flap landing, or air going by.
function noise(c, out, start, length, { pitch, to = pitch, loud, peak = 0, q = 1 }) {
	const size = Math.max(1, Math.floor(c.sampleRate * length));
	const buffer = c.createBuffer(1, size, c.sampleRate), data = buffer.getChannelData(0);
	for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
	const source = c.createBufferSource(), filter = c.createBiquadFilter(), volume = c.createGain();
	source.buffer = buffer;
	filter.type = 'bandpass';
	filter.Q.value = q;
	filter.frequency.setValueAtTime(pitch, start);
	if (to !== pitch) filter.frequency.exponentialRampToValueAtTime(to, start + length);
	volume.gain.setValueAtTime(0.0001, start);
	volume.gain.linearRampToValueAtTime(loud, start + Math.max(0.002, length * peak));
	volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
	source.connect(filter).connect(volume).connect(out);
	source.start(start);
	source.stop(start + length);
}

export const SOUNDS = {
	tap: (c, out, t) => {
		note(c, out, 1320, t, 0.07, 0.05, 'triangle');
		noise(c, out, t, 0.02, { pitch: 2600, loud: 0.05 });
	},
	ding: (c, out, t) => {
		for (let i = 0; i < 12; i++) noise(c, out, t + i * 0.06, 0.02, { pitch: 1900, loud: 0.12 }); // the flaps
		note(c, out, 659.3, t + 0.1, 1.1, 0.09);
		note(c, out, 523.3, t + 0.42, 1.5, 0.09);
	},
	chime: (c, out, t) => [523.3, 659.3, 784].forEach((pitch, i) => bell(c, out, pitch, t + i * 0.34, 1.6, 0.07)),
	whoosh: (c, out, t) => noise(c, out, t, 0.45, { pitch: 350, to: 1700, loud: 0.05, peak: 0.35, q: 1.4 }),
	success: (c, out, t) => {
		note(c, out, 659.3, t, 0.35, 0.06, 'triangle');
		note(c, out, 987.8, t + 0.11, 0.6, 0.06, 'triangle');
	},
};
