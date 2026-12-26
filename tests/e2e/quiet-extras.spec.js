// The quiet extras for a visitor: same as last time, saved places, the sunset, "Send where I am", and "Come back".
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow } from "./helpers.js";
import { SAME_WORDS } from "../../js/same-again.js";
import { SAVED_WORDS } from "../../js/saved.js";
import { SUNSET_WORDS } from "../../js/sunset-day.js";
import { WHERE_WORDS } from "../../js/where-am-i.js";
import { COME_WORDS } from "../../js/come-back.js";
import { t } from "../../js/words.js";

test.slow();
const DATE = "2026-12-26";
const at = (page, when, date = DATE) => page.clock.setFixedTime(new Date(`${date}T${when}:00+04:00`));
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${page.viewportSize().width}.png`, fullPage: true }); };
const start = (text) => text.split("{")[0].trim();
const tidy = async (page) => expect((await horizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);
const big = async (locator) => { const box = await locator.boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.99); }; // a hair for rounding

// Open the app with these things kept on the phone.
async function withKept(page, lang, screen, kept) {
	await page.goto(`/?lang=${lang}#home`);
	await page.evaluate((all) => { for (const [key, value] of Object.entries(all)) localStorage.setItem(`liwa.${key}`, JSON.stringify(value)); }, kept);
	await page.goto("about:blank");
	await page.goto(`/?lang=${lang}#${screen}`);
}
const form = (more) => ({ station: "liwa", date: DATE, arrive: "12:00", depart: "20:00", people: 2, by: "car", start: "town-liwa", ...more });
const trip = { station: "liwa", date: DATE, people: 2, backBefore: 0, arrive: 720, depart: 1200, by: "car", start: "town-liwa" };
const day = (ids) => ({ trip, stops: ids.map((id, i) => ({ id, arrive: 740 + i * 100, begin: 740 + i * 100, leave: 820 + i * 100 })), leaveBy: 1100, leaveStation: 720, back: 1140, left: 0, skipped: [] });

for (const lang of LANGS) {
	test(`${lang}: same as last time: one tap, the nearest trains, and a word about the change`, async ({ page }) => {
		await at(page, "10:00", "2026-12-27"); // a Sunday; last time was a Saturday
		await withKept(page, lang, "way", { trips: [{ station: "liwa", date: "2026-12-19", arrive: 560, depart: 1160, people: 5, order: ["almaha-cafe"] }] });
		const same = page.getByRole("button", { name: SAME_WORDS[lang].title });
		await expect(same).toBeVisible();
		await tidy(page);
		await shot(page, `same-way-${lang}`);
		await same.click();
		await expect(page.locator("#time-arrive")).not.toHaveValue("");
		await expect(page.locator("#time-depart")).not.toHaveValue("");
		await expect(page.locator(".stepper output")).toHaveText("5");
		await expect(page.locator(".same-note")).toContainText(/\d\d:\d\d/); // 09:20 only runs on Saturdays
		await expect(same).toHaveCount(0);
		await shot(page, `same-train-${lang}`);
	});

	test(`${lang}: a heart keeps a place, Home lists it, and the next plan has it`, async ({ page }) => {
		const words = SAVED_WORDS[lang];
		await at(page, "09:00");
		await withKept(page, lang, "day", { form: form() });
		await page.locator(".ticket").getByRole("button", { name: t("add", {}, lang) }).click();
		const row = page.locator("#sheet .picks li").filter({ has: page.locator("button.pick") }).first(), name = await row.locator("strong").innerText();
		await big(row.locator(".heart"));
		await shot(page, `saved-add-${lang}`);
		await row.locator(".heart").click();
		await expect(row.locator(".heart")).toHaveAttribute("aria-pressed", "true");
		await page.keyboard.press("Escape");
		const first = page.locator(".stop.place .heart").first();
		await big(first);
		await first.click();
		await expect(first).toHaveAttribute("aria-pressed", "true");
		await tidy(page);
		await shot(page, `saved-day-${lang}`);
		await page.goto(`/?lang=${lang}#home`);
		await page.getByRole("button", { name: words.title }).click();
		await expect(page.locator("#sheet .saved-list li")).toHaveCount(2);
		await expect(page.locator("#sheet .saved-list")).toContainText(name);
		await tidy(page);
		await shot(page, `saved-list-${lang}`);
		await page.locator("#sheet .saved-list li").filter({ hasNotText: name }).locator(".heart").click(); // taken out again
		await page.keyboard.press("Escape");
		// another day: planned anew, with the saved place in it
		await page.evaluate(() => { const kept = JSON.parse(localStorage.getItem("liwa.form")); localStorage.setItem("liwa.form", JSON.stringify({ ...kept, arrive: "10:00", depart: "20:00", date: "2027-01-10" })); });
		await page.goto("about:blank");
		await page.goto(`/?lang=${lang}#day`);
		await expect(page.locator(".ticket")).toContainText(name);
	});

	test(`${lang}: the sunset at the dune: one tap puts it in, and one takes it out`, async ({ page }) => {
		const words = SUNSET_WORDS[lang];
		await at(page, "09:00");
		await withKept(page, lang, "day", { form: form() });
		const button = page.locator(".sunset-button"), stops = page.locator(".stop.place h2");
		const before = await stops.allInnerTexts();
		await expect(button).toContainText("17:4");
		await shot(page, `sunset-before-${lang}`);
		await button.click();
		await expect(button).toHaveAttribute("aria-pressed", "true");
		await expect(page.locator(".ticket")).toContainText(start(words.at));
		await tidy(page);
		await shot(page, `sunset-${lang}`);
		await page.reload();
		await expect(button).toHaveAttribute("aria-pressed", "true"); // it survives a reload
		await button.click();
		await expect(button).toHaveAttribute("aria-pressed", "false");
		expect(await stops.allInnerTexts()).toEqual(before);
	});

	test(`${lang}: home before the sunset: no button`, async ({ page }) => {
		await at(page, "09:00");
		await withKept(page, lang, "day", { form: form({ depart: "16:30" }) });
		await expect(page.locator(".stop.place").first()).toBeVisible();
		await expect(page.locator(".sunset-button")).toHaveCount(0);
	});

	test(`${lang}: where I am goes into their own message, and to nobody else`, async ({ page, context }) => {
		const words = WHERE_WORDS[lang], asked = [];
		await at(page, "13:00");
		await context.grantPermissions(["geolocation"]);
		await context.setGeolocation({ latitude: 22.98051, longitude: 53.7866, accuracy: 20 });
		await withKept(page, lang, "now", { form: form(), order: ["tal-moreeb"], planFor: JSON.stringify(["liwa", DATE, 720, 1200, "car", "town-liwa"]), day: day(["tal-moreeb"]) });
		page.on("request", (r) => asked.push(r.url() + (r.postData() ?? "")));
		const button = page.locator(".emergency .where-button");
		await shot(page, `where-now-${lang}`);
		await big(button);
		await button.click();
		const sheet = page.locator("#sheet");
		await expect(sheet.locator("textarea")).toHaveValue(/13:00.*22\.98051, 53\.78660/);
		await expect(sheet.locator('a[href^="https://wa.me/?text="]')).toHaveAttribute("href", /22\.98051/);
		await expect(sheet.locator('a[href^="sms:"]')).toHaveAttribute("href", /22\.98051/);
		await tidy(page);
		await shot(page, `where-${lang}`);
		expect(asked.filter((x) => /22\.98|53\.78/.test(x))).toEqual([]);
		expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("22.98051"); // and it is not kept
	});

	test(`${lang}: refused: they say what they are near instead`, async ({ page, context }) => {
		const words = WHERE_WORDS[lang];
		await context.clearPermissions(); // a browser with nobody to ask says no
		await at(page, "13:00");
		await withKept(page, lang, "now", { form: form(), order: ["tal-moreeb"], planFor: JSON.stringify(["liwa", DATE, 720, 1200, "car", "town-liwa"]), day: day(["tal-moreeb"]) });
		await page.evaluate(() => { navigator.geolocation.watchPosition = (ok, no) => { no({ code: 1 }); return 1; }; });
		await page.locator(".where-button").click();
		await expect(page.locator("#sheet")).toContainText(words.pick);
		await shot(page, `where-refused-${lang}`);
		await page.locator("#sheet .where-near button").first().click();
		await expect(page.locator("#sheet textarea")).toHaveValue(/13:00/);
	});

	test(`${lang}: only a rough guess, 25 km wide: it is never put in the message`, async ({ page }) => {
		await at(page, "13:00");
		await withKept(page, lang, "now", { form: form(), order: ["tal-moreeb"], planFor: JSON.stringify(["liwa", DATE, 720, 1200, "car", "town-liwa"]), day: day(["tal-moreeb"]) });
		await page.evaluate(() => { navigator.geolocation.watchPosition = (ok) => { ok({ coords: { latitude: 25.1, longitude: 55.1, accuracy: 25000 } }); return 1; }; });
		await page.clock.install({ time: new Date(await page.evaluate(() => Date.now())) });
		await page.locator(".where-button").click();
		await page.clock.fastForward(16000);
		await expect(page.locator("#sheet")).toContainText(WHERE_WORDS[lang].rough);
		await expect(page.locator("#sheet textarea")).toHaveCount(0);
	});

	test(`${lang}: when the day is over: the places, a message, and the next holiday`, async ({ page }) => {
		const words = COME_WORDS[lang];
		await at(page, "20:10");
		await withKept(page, lang, "now", { form: form(), order: ["al-artaa"], planFor: JSON.stringify(["liwa", DATE, 720, 1200, "car", "town-liwa"]), day: day(["al-artaa", "tal-moreeb"]),
			orders: [{ id: "al-artaa", name: "Al Artaa", item: "TESTITEM", whatsapp: "+971501351118", date: DATE }] });
		const card = page.locator(".come-back");
		await expect(card.locator("li")).toHaveCount(2);
		await expect(card.locator("li a")).toHaveCount(1); // only the one with WhatsApp
		await expect(card.locator("li a")).toHaveText(words.order);
		await expect(card.locator("li a")).toHaveAttribute("href", /wa\.me\/971501351118\?text=.*TESTITEM/);
		await expect(card.locator(".come-next")).toContainText(lang === "en" ? "New Year’s Day" : "رأس السنة");
		await tidy(page);
		await shot(page, `come-back-${lang}`);
		await at(page, "13:00");
		await expect(card).toHaveCount(0); // only once the day is over
	});
}

test("a shared day with the sunset has the same times for a friend", async ({ page }) => {
	await at(page, "09:00");
	await withKept(page, "en", "day", { form: form() });
	await page.locator(".sunset-button").click();
	const dune = page.locator(".stop.place").filter({ hasText: "Tal Moreeb" }), begins = await dune.locator(".at").innerText();
	const link = await page.evaluate(async () => {
		const [{ app }, { tripLink, tripOf }, { sunsetStay }] = await Promise.all([import("./js/app.js"), import("./js/trips.js"), import("./js/sunset-day.js")]);
		return tripLink(tripOf(app.trip(), app.order, sunsetStay(app)));
	});
	await page.goto(link);
	await expect(page.locator("#line li").filter({ hasText: "Tal Moreeb" }).locator(".trip-time")).toHaveText(begins.replace(/[\u2066\u2069]/g, ""));
});
