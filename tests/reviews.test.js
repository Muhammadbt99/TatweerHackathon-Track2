// Cafe reviews: the same short list on the phone and the server, words in both languages, and a true summary.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ABOUT, EXAMPLE_REVIEWS, FROM, reviewText, sendReview } from "../js/reviews.js";
import { WORDS } from "../js/words.js";

test("the phone and the server have the same list and the same smallest number", () => {
	const server = readFileSync(new URL("../visits.py", import.meta.url), "utf8");
	assert.deepEqual(ABOUT, [...server.match(/^REVIEW_ABOUT = \(([^)]*)\)/m)[1].matchAll(/"([a-z]+)"/g)].map(m => m[1]));
	assert.equal(FROM, Number(server.match(/^REVIEWS_FROM = (\d+)/m)[1]));
	for (const lang of ["en", "ar"]) for (const what of ABOUT) assert.ok(WORDS[lang].review.what[what], `${lang} ${what}`);
});

test("a visitor reads what was good; only the cafe reads what could be better", () => {
	assert.equal(reviewText(EXAMPLE_REVIEWS), "11 of 12 guests liked it. Best: Food and drink, Welcome.");
	assert.equal(reviewText(EXAMPLE_REVIEWS, true), "11 of 12 guests liked it. Best: Food and drink, Welcome. Could be better: Finding it.");
	assert.equal(reviewText(null), "");
	assert.equal(reviewText({ n: 3, liked: 0, good: {} }), "0 of 3 guests liked it.");
});

test("a review sends the taps and nothing else; one that is in already counts as sent", async () => {
	const real = globalThis.fetch, sent = [];
	try {
		globalThis.fetch = async (url, o) => { sent.push([url, JSON.parse(o.body)]); return new Response('{"ok":true}'); };
		assert.equal(await sendReview("a".repeat(32), { liked: true, about: ["food"] }), true);
		assert.deepEqual(sent, [[`api/reviews/${"a".repeat(32)}`, { liked: true, about: ["food"] }]]);
		globalThis.fetch = async () => new Response("{}", { status: 409 });
		assert.equal(await sendReview("a", { liked: true, about: [] }), true);
		globalThis.fetch = async () => new Response("{}", { status: 404 });
		assert.equal(await sendReview("a", { liked: true, about: [] }), "closed");
		globalThis.fetch = async () => { throw new Error("no signal"); };
		assert.equal(await sendReview("a", { liked: true, about: [] }), false);
	} finally { globalThis.fetch = real; }
});
