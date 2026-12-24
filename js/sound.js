// A few small sounds, made here in code: no sound files, so they work offline and weigh nothing.
//   tap      a soft click, when a button is pressed
//   ding     two notes and the rattle of the flaps: a new visitor on the cafe's board
//   chime    three notes, like a station announcement: the demo starts again
//   whoosh   a breath of air: the demo moves to the next scene
//   success  two rising notes: "I'm coming" was sent
//   leave    a soft two-note call, like a station announcement: time to leave for the train (on Now)
//
// Browsers only allow sound after somebody taps, and we never try before that: nothing plays, and no
// AudioContext is even made, until a real tap or key press on this page (unlock). A page shown inside
// another page (the demo's frames) stays silent, so a sound is never heard twice.
// Whether sound is wanted is remembered on this device, one choice per place (the demo, the board, the app).

const KEY = 'liwa.sound.';
// the browser's storage; where it is blocked, even asking for it can throw
const kept = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

// One page's sound. Everything it touches comes in from outside, so a test can give it a fake.
//   name      which choice to remember ('demo', 'board', 'app')
//   start     wanted before anybody chooses
//   storage   where the choice is kept (null: kept for this visit only)
//   audio     makes the AudioContext, only ever inside a tap
//   framed    true inside another page: never a sound
export function makeSound({ name, start = true, storage = kept(), audio = () => new AudioContext(), framed = false } = {}) {
	let choice = read(storage, name); // true, false, or null when nobody has chosen
	let unlocked = false, context = null, out = null;
	const watchers = new Set();

	const wanted = () => choice ?? start;
	const audible = () => unlocked && wanted() && !framed;
	const tell = () => watchers.forEach(fn => fn(audible()));

	function wake() {
		if (!context) {
			try { context = audio(); } catch { return null; } // a browser with no Web Audio: just no sound
			out = room(context); // a gentle compressor and a little room around every sound
		}
		if (context.state !== 'running') context.resume?.()?.catch?.(() => {}); // 'suspended', or an iPhone's 'interrupted' after a call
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

const TYPES = ['click', 'keydown']; // an iPhone lets a click start sound, not the touch before it

function read(storage, name) {
	try {
		const text = storage?.getItem(KEY + name);
		return text === 'on' ? true : text === 'off' ? false : null;
	} catch { return null; }
}

// ---------- the sounds ----------

// Where every sound goes: a little of it into a small room (a short echo made here from noise), then a soft
// compressor so no sound jumps out louder than another, then the speaker. Parts a browser lacks are skipped.
function room(c) {
	const dry = c.createGain();
	dry.gain.value = 0.55; // quiet: a stall is noisy, but these are cues, not music
	let last = dry;
	if (c.createDynamicsCompressor) {
		const squeeze = c.createDynamicsCompressor();
		for (const [k, v] of [['threshold', -18], ['knee', 12], ['ratio', 3], ['attack', 0.004], ['release', 0.2]]) if (squeeze[k]) squeeze[k].value = v;
		last = last.connect(squeeze);
	}
	last.connect(c.destination);
	if (c.createConvolver) {
		const echo = c.createConvolver(), wet = c.createGain();
		const length = Math.floor(c.sampleRate * 0.9), buffer = c.createBuffer(2, length, c.sampleRate);
		for (let ch = 0; ch < 2; ch++) {
			const data = buffer.getChannelData(ch);
			for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
		}
		echo.buffer = buffer;
		wet.gain.value = 0.22;
		dry.connect(echo).connect(wet).connect(c.destination);
	}
	return dry;
}

// Left or right (-1 to 1), where the browser can.
function place(c, out, pan) {
	if (!pan || !c.createStereoPanner) return out;
	const side = c.createStereoPanner();
	side.pan.value = pan;
	side.connect(out);
	return side;
}

// One note that fades away. `bend`: it starts this many times higher and drops to its pitch (a soft pop).
function note(c, out, pitch, start, length, loud, { type = 'sine', bend = 1, pan = 0, attack = 0.008 } = {}) {
	const tone = c.createOscillator(), volume = c.createGain();
	tone.type = type;
	tone.frequency.setValueAtTime(pitch * bend, start);
	if (bend !== 1) tone.frequency.exponentialRampToValueAtTime(pitch, start + Math.min(0.06, length / 2));
	volume.gain.setValueAtTime(0.0001, start);
	volume.gain.linearRampToValueAtTime(loud, start + attack);
	volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
	tone.connect(volume).connect(place(c, out, pan));
	tone.start(start);
	tone.stop(start + length + 0.05);
}

// A bell: the note and the higher, quieter, quicker partials a real bell has (not exact octaves).
function bell(c, out, pitch, start, length, loud, pan = 0) {
	note(c, out, pitch, start, length, loud, { pan, attack: 0.004 });
	note(c, out, pitch * 2.01, start, length * 0.55, loud * 0.32, { pan, attack: 0.003 });
	note(c, out, pitch * 3.02, start, length * 0.3, loud * 0.14, { pan, attack: 0.002 });
	note(c, out, pitch * 0.5, start, length * 0.8, loud * 0.12, { pan, attack: 0.01 }); // a little body underneath
}

// A short burst of noise, shaped by a filter: a flap landing, or air going by.
function noise(c, out, start, length, { pitch, to = pitch, loud, peak = 0, q = 1, pan = 0, panTo = pan }) {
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
	let side = out;
	if ((pan || panTo) && c.createStereoPanner) { // air that moves from one side to the other
		side = c.createStereoPanner();
		side.pan.setValueAtTime(pan, start);
		side.pan.linearRampToValueAtTime(panTo, start + length);
		side.connect(out);
	}
	source.connect(filter).connect(volume).connect(side);
	source.start(start);
	source.stop(start + length);
}

// The flaps of a departures board turning over: quick clicks that slow down as they settle, each a little different.
function flaps(c, out, start, count, loud) {
	let at = start;
	for (let i = 0; i < count; i++) {
		noise(c, out, at, 0.018, { pitch: 1700 + (i % 3) * 260, loud: loud * (1 - i / (count * 1.6)), q: 2.2, pan: ((i % 5) - 2) * 0.08 });
		at += 0.045 + i * 0.004;
	}
	return at;
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, A4 = 440, B5 = 987.77;

export const SOUNDS = {
	// a soft, round press: a tiny pop, not a beep
	tap: (c, out, t) => {
		note(c, out, 520, t, 0.08, 0.09, { bend: 1.9, attack: 0.002 });
		noise(c, out, t, 0.012, { pitch: 3200, loud: 0.025, q: 0.8 });
	},
	// a visitor is coming: the board's flaps turn over, then two warm bell notes
	ding: (c, out, t) => {
		const settled = flaps(c, out, t, 10, 0.11);
		bell(c, out, E5, settled + 0.02, 1.3, 0.085, -0.15);
		bell(c, out, C5, settled + 0.3, 1.7, 0.085, 0.15);
	},
	// the demo starts again: a station announcement's rising chime
	chime: (c, out, t) => [C5, E5, G5, C6].forEach((pitch, i) => bell(c, out, pitch, t + i * 0.26, 1.8 - i * 0.15, 0.065, (i - 1.5) * 0.18)),
	// to the next scene: air that moves left to right, with a quiet low swell under it
	whoosh: (c, out, t) => {
		noise(c, out, t, 0.5, { pitch: 300, to: 2200, loud: 0.05, peak: 0.45, q: 1.2, pan: -0.6, panTo: 0.6 });
		note(c, out, 110, t + 0.05, 0.4, 0.025, { attack: 0.18 });
	},
	// "I'm coming" was sent: two bright rising notes and a sparkle
	success: (c, out, t) => {
		note(c, out, E5, t, 0.32, 0.055, { type: 'triangle' });
		note(c, out, B5, t + 0.1, 0.55, 0.055, { type: 'triangle' });
		bell(c, out, E5 * 2, t + 0.2, 0.5, 0.018, 0.3);
	},
	// time to leave for the train: a calm call that rises then falls, so it is heard without alarm
	leave: (c, out, t) => {
		bell(c, out, G5, t, 1.1, 0.08, -0.1);
		bell(c, out, C6, t + 0.28, 1.1, 0.07, 0.1);
		bell(c, out, A4, t + 0.62, 1.6, 0.08, 0);
	},
};
