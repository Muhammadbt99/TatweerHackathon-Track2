// The little sounds (js/sound.js): never before a real tap, never inside a frame, the choice remembered,
// and every sound built from Web Audio parts. A fake AudioContext records what would be played.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeSound, SOUNDS } from "../js/sound.js";

// Just enough of an AudioContext to count the notes started.
function fakeAudio() {
	const made = { contexts: 0, started: 0, resumed: 0 };
	const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
	const node = (extra = {}) => ({ connect: (next) => next, ...extra });
	const source = () => node({ frequency: param(), start: () => made.started++, stop() {} });
	const make = () => {
		made.contexts++;
		return {
			state: "suspended", currentTime: 0, sampleRate: 8000, destination: node(),
			resume() { this.state = "running"; made.resumed++; },
			createGain: () => node({ gain: param() }),
			createOscillator: source,
			createBufferSource: source,
			createBiquadFilter: () => node({ frequency: param(), Q: param() }),
			createBuffer: (_, size) => ({ getChannelData: () => new Float32Array(size) }),
		};
	};
	return { made, make };
}

function memoryStorage(start = {}) {
	const items = new Map(Object.entries(start));
	return { items, getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)) };
}

// A page that can be tapped: listeners, and events that are or are not real.
function fakePage() {
	const listeners = new Map();
	return {
		addEventListener: (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
		removeEventListener: (type, fn) => listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)),
		fire: (type, { isTrusted = true, onButton = false } = {}) =>
			(listeners.get(type) ?? []).forEach((fn) => fn({ isTrusted, target: { closest: () => (onButton ? {} : null) } })),
		count: (type) => (listeners.get(type) ?? []).length,
	};
}

describe("sound", () => {
	it("plays nothing, and makes no AudioContext, before a tap", () => {
		const { made, make } = fakeAudio();
		const sound = makeSound({ name: "demo", storage: memoryStorage(), audio: make });
		assert.equal(sound.wanted(), true);
		assert.equal(sound.audible(), false);
		assert.equal(sound.play("ding"), false);
		assert.equal(made.contexts, 0);
	});

	it("wakes at the first real tap anywhere, and only once", () => {
		const { made, make } = fakeAudio();
		const page = fakePage();
		const sound = makeSound({ name: "demo", storage: memoryStorage(), audio: make });
		sound.listen(page);
		page.fire("pointerdown", { isTrusted: false }); // a script's click
		assert.equal(sound.audible(), false);
		page.fire("pointerdown");
		assert.equal(sound.audible(), true);
		assert.equal(made.contexts, 1);
		assert.equal(made.resumed, 1);
		assert.equal(page.count("pointerdown") + page.count("keydown"), 0, "it stops listening");
		assert.equal(sound.play("chime"), true);
		assert.ok(made.started >= 3);
	});

	it("leaves a tap on the sound button to the button, so the first press turns it on, not on and off", () => {
		const { make } = fakeAudio();
		const page = fakePage();
		const sound = makeSound({ name: "demo", storage: memoryStorage(), audio: make });
		sound.listen(page);
		page.fire("pointerdown", { onButton: true });
		assert.equal(sound.audible(), false, "the page left it alone");
		assert.equal(sound.toggle(), true, "the button's press turns it on");
		assert.equal(sound.toggle(), false);
	});

	it("remembers the choice, one per place", () => {
		const storage = memoryStorage();
		const { make } = fakeAudio();
		const demo = makeSound({ name: "demo", storage, audio: make });
		demo.unlock();
		demo.toggle();
		assert.equal(storage.items.get("liwa.sound.demo"), "off");
		const again = makeSound({ name: "demo", storage, audio: make });
		assert.equal(again.wanted(), false);
		again.unlock();
		assert.equal(again.audible(), false, "a tap does not undo a choice of off");
		assert.equal(makeSound({ name: "board", storage, audio: make }).wanted(), true);
	});

	it("starts off where asked to, until switched on", () => {
		const { make } = fakeAudio();
		const sound = makeSound({ name: "x", start: false, storage: memoryStorage(), audio: make });
		sound.unlock();
		assert.equal(sound.audible(), false);
		assert.equal(sound.play("tap"), false);
		sound.set(true);
		assert.equal(sound.play("tap"), true);
	});

	it("tells the page when what you hear changes", () => {
		const { make } = fakeAudio();
		const sound = makeSound({ name: "board", storage: memoryStorage(), audio: make });
		const heard = [];
		sound.onChange((on) => heard.push(on));
		sound.unlock();
		sound.toggle();
		assert.deepEqual(heard, [true, false]);
	});

	it("stays silent inside a frame, whatever is pressed", () => {
		const { made, make } = fakeAudio();
		const sound = makeSound({ name: "board", storage: memoryStorage(), audio: make, framed: true });
		assert.equal(sound.unlock(), false);
		sound.toggle();
		assert.equal(sound.play("ding"), false);
		assert.equal(made.contexts, 0);
	});

	it("keeps working with blocked storage, or no Web Audio at all", () => {
		const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
		const sound = makeSound({ name: "app", storage: blocked, audio: () => { throw new Error("no audio"); } });
		sound.unlock();
		assert.equal(sound.play("success"), false);
		sound.set(false);
		assert.equal(sound.wanted(), false);
	});

	it("plays every sound through the room, the panning and the compressor when the browser has them", () => {
		const { made, make } = fakeAudio();
		const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
		const parts = { convolver: 0, panner: 0, squeeze: 0 };
		const full = () => Object.assign(make(), {
			createConvolver: () => { parts.convolver++; return { connect: (next) => next }; },
			createStereoPanner: () => { parts.panner++; return { pan: param(), connect: (next) => next }; },
			createDynamicsCompressor: () => { parts.squeeze++; return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (next) => next }; },
		});
		const sound = makeSound({ name: "demo", storage: memoryStorage(), audio: full });
		sound.unlock();
		for (const kind of Object.keys(SOUNDS)) assert.equal(sound.play(kind), true, kind);
		assert.deepEqual([made.contexts, parts.convolver, parts.squeeze], [1, 1, 1], "one room and one compressor for the page");
		assert.ok(parts.panner > 0, "some sounds move left and right");
	});

	it("knows its six sounds, and no others", () => {
		assert.deepEqual(Object.keys(SOUNDS).sort(), ["chime", "ding", "leave", "success", "tap", "whoosh"]);
		const { make } = fakeAudio();
		const sound = makeSound({ name: "x", storage: null, audio: make });
		sound.unlock();
		for (const kind of Object.keys(SOUNDS)) assert.equal(sound.play(kind), true, kind);
		assert.equal(sound.play("fanfare"), false);
	});
});
