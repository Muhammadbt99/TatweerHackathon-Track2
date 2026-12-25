// Speaking to the app, finding a shop again, answers to what visitors couldn't find, and where visitors came from.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ID = "0123456789abcdef";
const SHOP = { id: ID, name: "Umm Saeed Kitchen", nameAr: null, kind: "stall", about: "Fresh every evening", facts: [], lat: 23.1401, lon: 53.7712, station: "liwa", cover: null,
	phone: "+971501234567", whatsapp: "+971501234567", menu: [{ name: "Luqaimat", nameAr: "لقيمات", price: 10, photo: null }], today: { status: null, soldOut: [] } };
const WISHES = { ok: true, days: 14, have: [{ station: "liwa", what: "sweets", id: ID, name: SHOP.name }],
	wishes: [{ station: "liwa", what: "coffee", n: 14, days: 5, answers: 2, hours: { 12: 14 } }, { station: "madinat-zayed", what: "meal", n: 3, days: 1, answers: 0, hours: { 12: 3 } }] };
const count = (n) => ({ today: 0, days14: n });
const OWN = { ok: true, listing: { ...SHOP, screen: false }, shown: true, wishes: {}, counts: { view: count(40), scan: count(12), link: count(7), app: count(5), menu: count(9), directions: count(3), share: count(1), order: count(2) } };

const json = (page, url, body) => page.route(url, (route) => route.fulfill({ json: body }));
const noSpread = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
const axe = async (page, part) => expect((await new AxeBuilder({ page }).include(part).analyze()).violations).toEqual([]);

// A phone's own speech service, played: it "hears" the words given
const ear = (page, words, error = null) => page.addInitScript(([words, error]) => {
	class Heard {
		start() { window.heardIn = this.lang; setTimeout(() => {
			if (error) this.onerror({ error });
			else this.onresult({ results: [[{ transcript: words }]] });
			this.onend();
		}, 60); }
		stop() {}
		abort() {}
	}
	window.SpeechRecognition = window.webkitSpeechRecognition = Heard;
}, [words, error]);
const noEar = (page) => page.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; });

test("an owner says it, the form fills in marked, and nothing is sent", async ({ page }) => {
	await ear(page, "palm cafe coffee twelve dirhams karak five open eight to eleven at night");
	const sent = [];
	page.on("request", (r) => { if (r.method() !== "GET") sent.push(r.url()); });
	await page.goto("/mine.html?lang=en");
	await expect(page.locator(".say-note")).toContainText("speech service hears you, not us");
	await page.getByRole("button", { name: "Say it, we fill in the form" }).click();
	await expect(page.locator("#status")).toHaveText("Filled in. Check what is marked, then save.");
	await expect(page.getByLabel("Business name")).toHaveValue("Palm Cafe");
	await expect(page.getByRole("radio", { name: "Cafe" })).toHaveAttribute("aria-checked", "true");
	await expect(page.getByLabel("Item 1", { exact: true })).toHaveValue("Coffee");
	await expect(page.getByLabel(/^Price.* 2$/)).toHaveValue("5");
	await expect(page.locator(".heard-tag")).toHaveCount(5); // name, kind, two items, the line about them
	await axe(page, "#mine");
	await noSpread(page);
	await page.getByLabel("Business name").fill("Palm Cafe Liwa"); // checked: its mark goes
	await expect(page.locator(".heard-tag")).toHaveCount(4);
	expect(sent).toEqual([]);
	expect(await page.evaluate(() => window.heardIn)).toBe("en-US");
});

test("in Arabic it listens in Arabic; a blocked microphone says to type", async ({ page }) => {
	await ear(page, "", "not-allowed");
	await page.goto("/mine.html?lang=ar");
	await page.locator(".mic").click();
	await expect(page.locator("#status")).toContainText("الميكروفون محظور");
	expect(await page.evaluate(() => window.heardIn)).toBe("ar-AE");
	await page.locator(".say-type textarea").fill("مقهى النخلة، قهوة ١٢، كرك خمسة");
	await page.getByRole("button", { name: "املأ النموذج" }).click();
	await expect(page.locator(".own-item.heard")).toHaveCount(2);
	await expect(page.locator(".own-item").first().locator("input[lang=ar]")).toHaveValue("قهوة");
});

test("a browser that cannot listen has no microphone, and pasting still works", async ({ page }) => {
	await noEar(page);
	await page.goto("/mine.html?lang=en");
	await expect(page.locator(".mic")).toHaveCount(0);
	await page.getByRole("button", { name: "Paste it, we fill in the form" }).click();
	await page.locator(".say-type textarea").fill("Desert Rose Farm\nDates 40\nHoney 60");
	await page.getByRole("button", { name: "Fill in the form", exact: true }).click();
	await expect(page.getByLabel("Business name")).toHaveValue("Desert Rose Farm");
	await expect(page.getByRole("radio", { name: "Farm" })).toHaveAttribute("aria-checked", "true");
});

test("with a key the server reads it, without the phone number; when it fails, the phone's own reading is there", async ({ page }) => {
	await noEar(page);
	await json(page, "**/api/ask", { ok: true, available: true });
	let asked = null, works = true;
	await page.route("**/api/read-listing", (route) => {
		asked = route.request().postDataJSON();
		return works ? route.fulfill({ json: { ok: true, fields: { name: "Palm Café", kind: "cafe", about: null, opens: null, closes: null, menu: [{ name: "Flat white", nameAr: null, price: 18 }] } } }) : route.fulfill({ status: 503, json: { ok: false } });
	});
	await page.goto("/mine.html?lang=en");
	await expect(page.locator(".say-note")).toContainText("Claude, an AI service");
	await page.getByRole("button", { name: "Paste it, we fill in the form" }).click();
	const box = page.locator(".say-type textarea"), fill = page.getByRole("button", { name: "Fill in the form", exact: true });
	await box.fill("Palm Cafe flat white 18 call 050 123 4567");
	await fill.click();
	await expect(page.getByLabel("Item 1", { exact: true })).toHaveValue("Flat white");
	await expect(page.getByLabel("Phone (optional)")).toHaveValue("050 123 4567");
	expect(asked.text).not.toContain("4567");
	works = false;
	await box.fill("Palm Cafe, karak 5");
	await fill.click();
	await expect(page.getByLabel("Item 1", { exact: true })).toHaveValue("Karak");
});

test("an owner answers a wish and sees how visitors opened the listing", async ({ page }) => {
	await page.addInitScript((id) => localStorage.setItem("liwa.listing", JSON.stringify({ id, key: "k" })), ID);
	await json(page, `**/api/listings/${ID}`, OWN);
	await json(page, "**/api/wishes", WISHES);
	const answers = [];
	await page.route(`**/api/listings/${ID}/wish`, (route) => { answers.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
	await page.goto("/mine.html?lang=en#wishes");
	const box = page.locator(".own-wishes");
	await expect(box).toContainText("on 5 days · 2 businesses answered");
	await expect(box).toContainText("These are requests, not people");
	await expect(box.locator("li")).toHaveCount(1); // only their own station
	await box.getByRole("button", { name: "I have this" }).click();
	await expect(page.locator("#status")).toHaveText("Visitors see your business there now.");
	await box.getByRole("button", { name: "I have this" }).click(); // taken back
	await expect(page.locator("#status")).toHaveText("Taken back.");
	expect(answers).toEqual([{ what: "coffee", answer: "have" }, { what: "coffee", answer: null }]);
	await expect(page.locator(".own-from dd")).toHaveText(["12", "7", "5"]);
	await expect(page.locator("#mine")).not.toContainText(/\b(false|null|undefined)\b/);
	await axe(page, "#mine");
	await noSpread(page);
});

test("visitors see who has it now, linked to the listing; the demo's is labelled", async ({ page }) => {
	await json(page, "**/api/listings", { ok: true, listings: [SHOP] });
	await json(page, "**/api/wishes", WISHES);
	await page.goto("/food.html?lang=en&station=liwa");
	await page.locator("#wishes summary").click();
	const now = page.locator(".now-at");
	await expect(now).toContainText(`Now at: ${SHOP.name}`);
	await now.getByRole("link", { name: SHOP.name }).click();
	await expect(page.locator(`#menu-${ID}`)).toBeVisible();
	await page.goto("/food.html?demo=1&lang=en&station=liwa");
	await page.locator("#wishes summary").click();
	await expect(now).toContainText("Sadu Corner");
	await expect(now.locator(".demo-tag")).toBeVisible();
	await page.goto("/business.html?demo=1&lang=en");
	await page.locator(".wish-list").getByRole("button", { name: "I have this" }).first().click();
	await expect(page.locator(".biz-wishes .wish-said")).toHaveText("An example: nothing was sent.");
	await noSpread(page);
});

for (const [src, first] of [["qr", "scan"], ["share", "link"], ["", "app"], ["own", null]])
	test(`a listing opened with "${src}" is counted as ${first}`, async ({ page }) => {
		await json(page, "**/api/listings", { ok: true, listings: [SHOP] });
		const seen = [];
		await page.route("**/seen", (route) => { seen.push(route.request().postDataJSON().what); return route.fulfill({ json: { ok: true } }); });
		await page.goto(`/food.html?lang=en&station=liwa${src && `&src=${src}`}#${ID}`);
		await expect(page.locator(`#menu-${ID}`)).toBeVisible();
		await page.waitForTimeout(300);
		expect(seen.filter((w) => ["scan", "link", "app"].includes(w))).toEqual(first ? [first] : []);
		if (!first) expect(seen).toEqual([]);
	});

test("what did you buy: the shop, why, and a message naming it; several ask for the station; none is said", async ({ page }) => {
	await json(page, "**/api/listings", { ok: true, listings: [SHOP] });
	await page.goto("/food.html?lang=en&station=madinat-zayed");
	const box = page.locator("#find-again");
	await box.locator("summary").click();
	const look = async (words) => { await box.getByLabel("What you bought").fill(words); await box.getByRole("button", { name: "Find", exact: true }).click(); };
	await look("lugaimat");
	await expect(box.locator(".find-said")).toHaveText("It might be");
	await expect(box.locator(".found li")).toHaveCount(1);
	await expect(box.locator(".find-why")).toContainText("On their menu: Luqaimat");
	const link = new URL(await box.getByRole("link", { name: /^Ask them/ }).getAttribute("href"));
	expect(link.searchParams.get("text")).toContain("lugaimat");
	await expect(box.locator(".find-photo")).toBeHidden(); // no key, no photo
	await axe(page, "#find");
	await look("dates");
	await expect(box.locator(".find-said")).toContainText("Which station were you near?");
	await noSpread(page);
	await box.getByRole("button", { name: "Liwa", exact: true }).click();
	await expect(box.locator('[data-found="liwa-dates-mz"]')).toHaveCount(0);
	await look("a red bicycle");
	await expect(box.locator(".find-said")).toContainText("Nothing we know fits");
	await page.locator("#lang").click();
	await expect(box.locator(".find-said")).toContainText("لا شيء مما نعرفه يطابق");
});

test("with a key, a photo of the label finds places from our list only", async ({ page }) => {
	await json(page, "**/api/ask", { ok: true, available: true });
	await json(page, "**/api/listings", { ok: true, listings: [SHOP] });
	await json(page, "**/api/find-photo", { ok: true, ids: [ID, "not-ours"] });
	await page.goto("/food.html?lang=en&station=liwa");
	const box = page.locator("#find-again");
	await box.locator("summary").click();
	await expect(box).toContainText("The photo goes to Claude, an AI service. We don’t keep it.");
	const sent = page.waitForRequest("**/api/find-photo");
	await box.locator("input[type=file]").setInputFiles("photos/karak.jpg");
	expect((await sent).postDataBuffer().subarray(0, 2).toString("hex")).toBe("ffd8");
	await expect(box.locator(".found li")).toHaveCount(1);
	await expect(box.locator(".find-why")).toContainText("Fits your photo");
});

test("ask aloud: the words land in the box, and the answer can be heard", async ({ page }) => {
	await ear(page, "when is the next train");
	await page.addInitScript(() => {
		window.said = [];
		window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
		Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => [{ lang: "en-GB", localService: true }], speak: (u) => window.said.push([u.text, u.lang]), cancel: () => window.said.push("stop"), addEventListener() {} } });
	});
	await page.route("**/api/ask", (route) => route.fulfill({ json: route.request().method() === "GET" ? { ok: true, available: true } : { ok: true, answer: "At 14:10. Trust your ticket." } }));
	await page.goto("/ask.html?lang=en");
	await page.getByRole("button", { name: "Ask aloud" }).click();
	await expect(page.locator("#question")).toHaveValue("when is the next train");
	await expect(page.locator("#talk li")).toHaveCount(0); // not sent until they press Ask
	await page.locator("#send").click();
	await page.getByRole("button", { name: "Listen" }).click();
	expect(await page.evaluate(() => window.said)).toEqual([["At 14:10.", "en-GB"], ["Trust your ticket.", "en-GB"]]);
	await axe(page, "#main");
	await page.getByRole("button", { name: "Stop" }).click();
	expect(await page.evaluate(() => window.said.at(-1))).toBe("stop");
	await noSpread(page);
	await page.locator("#lang").click(); // the answer is in English and an English voice is there: still offered
	await expect(page.locator(".hear")).toBeVisible();
});

test("no voice and no speech service: neither button is there", async ({ page }) => {
	await noEar(page);
	await page.addInitScript(() => Object.defineProperty(window, "speechSynthesis", { value: undefined }));
	await page.route("**/api/ask", (route) => route.fulfill({ json: route.request().method() === "GET" ? { ok: true, available: true } : { ok: true, answer: "Yes." } }));
	await page.goto("/ask.html?lang=en");
	await page.locator("#question").fill("Is there a train?");
	await page.locator("#send").click();
	await expect(page.locator(".ask-a")).toContainText("Yes.");
	await expect(page.locator(".mic")).toHaveCount(0);
	await expect(page.locator(".hear")).toBeHidden();
	await expect(page.locator("#hears")).toBeHidden();
});
