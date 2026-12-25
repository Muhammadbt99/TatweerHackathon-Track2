// The board's voice (js/speak.js): one short sentence after the ding, a sum when several come, and silence whenever sound is off.
import { test } from "node:test";
import assert from "node:assert/strict";
import { arrivalWords, findVoice, makeVoice, SPEAK_WORDS, spokenTime } from "../js/speak.js";
import { setLanguage } from "../js/words.js";

const DAY = "2026-12-26";
const group = (key, people, expected, date = DAY) => ({ key, people, expected, date, came: false });
const EN = { lang: "en-GB", localService: true, name: "en" }, AR = { lang: "ar_AE", localService: true, name: "ar" };

function setup({ voices = [EN, AR], audible = true, items = new Map() } = {}) {
	const state = { said: [], audible, timers: [], items, cancelled: 0 };
	const speech = { getVoices: () => voices, speak: (u) => state.said.push(u), cancel: () => state.cancelled++ };
	state.voice = makeVoice({
		sound: { audible: () => state.audible }, speech, make: (text) => ({ text }),
		storage: { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) },
		wait: (fn) => { state.timers.push(fn); return fn; }, stop: (fn) => { state.timers = state.timers.filter((x) => x !== fn); },
	});
	state.run = () => { const all = state.timers; state.timers = []; all.forEach((fn) => fn()); };
	state.words = () => state.said.filter((u) => u.volume).map((u) => u.text);
	return state;
}

test("one group, several groups, and another day, in both languages", () => {
	setLanguage("en");
	assert.equal(arrivalWords([group(1, 4, 955)], DAY, "en"), "4 people, around 3:55");
	assert.equal(arrivalWords([group(1, 4, 990), group(2, 3, 955), group(3, 9, 1000, "2026-12-27")], DAY, "en"), "7 people in 2 groups, the first around 3:55");
	assert.equal(arrivalWords([group(1, 4, 955, "2026-12-27")], DAY, "en"), "4 people, on another day");
	assert.match(arrivalWords([group(1, 4, 955)], DAY, "ar"), /^4 .+، حوالي الساعة 3:55$/);
	assert.match(arrivalWords([group(1, 4, 955), group(2, 4, 955)], DAY, "ar"), /في مجموعتين،/);
	assert.match(arrivalWords([1, 2, 3].map((k) => group(k, 4, 955)), DAY, "ar"), /في 3 مجموعات،/);
	assert.match(arrivalWords(Array.from({ length: 11 }, (_, k) => group(k, 4, 955)), DAY, "ar"), /في 11 مجموعة،/);
	assert.equal(arrivalWords([], DAY, "en"), "");
	assert.deepEqual(["en", "ar"].map((l) => Object.keys(SPEAK_WORDS[l])), [Object.keys(SPEAK_WORDS.en), Object.keys(SPEAK_WORDS.en)]);
});

test("times as people say them", () => assert.deepEqual([0, 545, 720, 955, 1470].map(spokenTime), ["12:00", "9:05", "12:00", "3:55", "12:30"]));

test("only a voice of that language, and only the device's own", () => {
	assert.equal(findVoice([EN, AR], "ar"), AR);
	assert.equal(findVoice([EN], "ar"), null);
	assert.equal(findVoice([{ lang: "en-US", localService: false }], "en"), null);
	assert.equal(findVoice([EN, { ...EN, name: "best", default: true }], "en").name, "best");
	assert.equal(findVoice([{ lang: "arn", localService: true }], "ar"), null);
});

test("groups that come together are one sentence, and those that come meanwhile wait for the next", () => {
	setLanguage("en");
	const s = setup(), a = group(1, 4, 955), b = group(2, 2, 960), c = group(3, 1, 965), d = group(4, 5, 970);
	s.voice.arrived([a], [a], DAY);
	s.voice.arrived([b], [a, b], DAY);
	assert.deepEqual(s.words(), [], "the ding first");
	s.run();
	assert.deepEqual(s.words(), ["6 people in 2 groups, the first around 3:55"]);
	s.voice.arrived([c], [a, b, c], DAY);
	s.voice.arrived([d], [a, b, c, d], DAY);
	assert.equal(s.words().length, 1, "it never talks over itself");
	s.said[0].onend();
	assert.equal(s.words().length, 1, "then some quiet");
	s.run();
	assert.deepEqual(s.words().slice(1), ["6 people in 2 groups, the first around 4:05"]);
});

test("a group that cancelled before we spoke is not said", () => {
	const s = setup(), a = group(1, 4, 955);
	s.voice.arrived([a], [a], DAY);
	s.voice.arrived([], [], DAY);
	s.run();
	assert.deepEqual(s.words(), []);
});

test("sound off, no voice for the language, or no speech at all: nothing is said", () => {
	setLanguage("ar");
	for (const s of [setup({ audible: false }), setup({ voices: [EN] })]) {
		s.voice.arrived([group(1, 4, 955)], [group(1, 4, 955)], DAY);
		s.run();
		assert.deepEqual(s.said, []);
		assert.equal(s.voice.ready(), false);
	}
	setLanguage("en");
	const none = makeVoice({ sound: { audible: () => true }, speech: undefined });
	assert.equal(none.ready(), false);
	none.prime();
	none.toggle();
});

test("its own button: off keeps the ding, and is remembered", () => {
	setLanguage("en");
	const s = setup(), a = group(1, 4, 955);
	assert.equal(s.voice.on(), true);
	assert.equal(s.voice.toggle(), false);
	s.voice.arrived([a], [a], DAY);
	s.run();
	assert.deepEqual(s.words(), []);
	assert.equal(setup({ items: s.items }).voice.on(), false);
	assert.equal(s.voice.toggle(), true);
	assert.deepEqual(s.words(), ["Voice on"]);
});

test("a silent word inside the first tap, once, so an iPhone lets it speak later", () => {
	const s = setup();
	s.voice.prime();
	s.voice.prime();
	assert.deepEqual(s.said.map((u) => u.volume), [0]);
});
