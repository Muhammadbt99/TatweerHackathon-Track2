// The guest checks in (js/proof.js): the link in the code, which visit this phone holds, and what the owner is told.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heldVisits, hereLink, PROOF_WORDS, readHere, scanCount } from "../js/proof.js";
import { demoPost } from "../js/post-demo.js";
import { boardFor, trainArrived } from "../js/visits.js";
import { codewords } from "../js/qr.js";
import { setLanguage } from "../js/words.js";
import { scorePlace, readDays } from "../scripts/claim1.js";

const { good } = JSON.parse(readFileSync(new URL("./fixtures/visits.json", import.meta.url), "utf8"));
const CODE = "AbC-_123456789xY";

test("the link reads back, keeps the code out of any server log, and stays easy to scan", () => {
	const link = hereLink("https://track2.technebula.org/board.html?lang=ar#place=x&key=secret", "almaha-cafe", CODE);
	assert.deepEqual(readHere(new URL(link).hash), { place: "almaha-cafe", code: CODE });
	assert.equal(new URL(link).search, "");
	assert.ok(!link.includes("secret"));
	assert.ok(codewords(link).version <= 6);
	for (const bad of ["", "#place=almaha-cafe", `#place=../x&code=${CODE}`, "#place=almaha-cafe&code=short"]) assert.equal(readHere(bad), null, bad);
});

test("only this phone's visits to that place on that day", () => {
	const sent = { [good.place]: { id: good.id, visit: good } }, car = { id: good.id, visit: good };
	const from = (stores, place = good.place, date = good.date) => heldVisits(stores, place, date).map((v) => v.from);
	assert.deepEqual(from({ sent, car, join: null }), ["sent", "car"]);
	assert.deepEqual(from({ sent }, "other-cafe"), []);
	assert.deepEqual(from({ sent }, "constructor"), []);
	assert.deepEqual(from({ sent }, good.place, "2027-01-01"), []);
	assert.deepEqual(from({ sent: { [good.place]: { id: good.id, visit: null, maybe: good } } }), ["sent"], "the answer was lost: the cafe may have it");
	assert.deepEqual(from({ sent: { [good.place]: { visit: good, cancel: true } } }), []);
	assert.deepEqual(from({ sent: null, car: { visit: { place: good.place } }, join: null }), [], "a broken entry");
});

test("the example's scan: the next group checks itself in by the same rules, and Undo takes it back", async () => {
	const heard = [], post = demoPost({ postMessage: (m) => heard.push(m) });
	let visits = [];
	post.watch({ place: good.place, show: (list) => { visits = list; } });
	const at = (minutes) => ({ date: good.date, minutes });
	await assert.rejects(post.scan(at(960)), { why: "gone" });
	post.add({ ...good, demo: true });
	assert.equal(trainArrived(good, good.trainIn - 1), false);
	await assert.rejects(post.scan(at(good.trainIn - 1)), { why: "early" });
	await post.scan(at(good.trainIn + 5));
	assert.deepEqual([visits[0].came, visits[0].scanned, visits[0].cameAt], [true, true, good.trainIn + 5]);
	assert.deepEqual(heard.at(-1), { type: "came", id: good.id, came: true });
	assert.equal(boardFor(visits, at(960)).scanned, 1);
	await post.mark(good.id, false);
	await post.mark(good.id, true, 960);
	assert.deepEqual([boardFor(visits, at(960)).arrived, boardFor(visits, at(960)).scanned], [1, 0]);
	const { code, left, every } = await post.code();
	assert.match(code, /^[0-9a-f]{16}$/);
	assert.ok(left > 0 && left <= every);
});

test("what the owner reads: nothing until somebody has scanned, and never that it is proof", () => {
	setLanguage("en");
	assert.equal(scanCount({ scanned: 0, arrived: 3 }), "");
	assert.equal(scanCount({ scanned: 2, arrived: 5 }), "Groups who scanned your code: 2 of 5. The others: your tap only. A scan is stronger than a tap, but not absolute proof.");
	assert.ok(!scanCount({ scanned: 5, arrived: 5 }).includes("others"));
	assert.deepEqual(Object.keys(PROOF_WORDS.en), Object.keys(PROOF_WORDS.ar));
	for (const key of Object.keys(PROOF_WORDS.en)) assert.deepEqual(PROOF_WORDS.en[key].match(/\{\w+\}/g)?.sort(), PROOF_WORDS.ar[key].match(/\{\w+\}/g)?.sort(), key);
});

test("claim 1 tells the scans and never scores them, and still reads a sheet from before", () => {
	const head = "date,place,expected,people,came,arrived,on_time,on_time_first,cancelled", row = "2026-12-20,palm-cafe,10,20,10,5,4,4,0";
	const read = (text) => readDays([{ name: "x", text }]);
	const before = read(`${head}\n${row}\n`), after = read(`${head},scanned\n${row},3\n`);
	assert.deepEqual([before.problems, after.problems], [[], []]);
	const [a, b] = [before, after].map((d) => scorePlace(d.days, "palm-cafe"));
	assert.deepEqual([a.scanned, b.scanned, a.result], [0, 3, b.result]);
	assert.match(read(`${head},scanned\n${row},6\n`).problems.join(), /more scanned/);
});
