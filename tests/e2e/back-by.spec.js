// "Back by": sent once, the phone counts down with "I'm back" and "One more hour", and the friend's page says what to do.
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow } from "./helpers.js";
import { BACK_WORDS } from "../../js/back-by.js";
import { SAND_WORDS } from "../../js/before-sand.js";
import { WATCH_WORDS } from "../../js/watch-page.js";
import { stamp } from "../../js/watch-link.js";

const at = (page, when) => page.clock.setFixedTime(new Date(`2026-12-26T${when}:00+04:00`));
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${page.viewportSize().width}.png`, fullPage: true }); };

// a driver's day at the dune, under way
async function onTheSand(page, lang) {
	await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
	await at(page, "13:00");
	await page.goto(`/?lang=${lang}#home`);
	await page.evaluate(() => {
		const trip = { station: "liwa", date: "2026-12-26", people: 2, backBefore: 0, arrive: 540, depart: 1200, by: "car", start: "town-liwa" };
		localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: trip.date, arrive: "09:00", depart: "20:00", people: 2, by: "car", start: "town-liwa" }));
		localStorage.setItem("liwa.order", '["tal-moreeb"]');
		localStorage.setItem("liwa.planFor", JSON.stringify(JSON.stringify(["liwa", trip.date, 540, 1200, "car", "town-liwa"])));
		localStorage.setItem("liwa.day", JSON.stringify({ trip, stops: [{ id: "tal-moreeb", arrive: 580, begin: 580, leave: 1000 }], leaveBy: 1000, leaveStation: 540, back: 1040, left: 0, skipped: [] }));
	});
	await page.goto("about:blank");
	await page.goto(`/?lang=${lang}#day`);
}

for (const lang of LANGS) {
	const say = BACK_WORDS[lang], watch = WATCH_WORDS[lang];
	test(`${lang}: telling someone starts a countdown that stays, asks for one more hour, and ends with "I'm back"`, async ({ page }) => {
		test.slow(); // a whole evening, screen by screen
		await onTheSand(page, lang);
		const sand = page.locator(".sand");
		await sand.locator("select").selectOption("1080"); // 18:00
		await expect(sand.locator(".back-by")).toHaveCount(0); // nothing until it is sent
		await sand.getByRole("button", { name: SAND_WORDS[lang].tell }).click();
		await expect(sand.locator("textarea")).toHaveValue(new RegExp(`watch\\.html\\?lang=${lang}#p=tal-moreeb&b=\\d{8}&c=\\d{8}$`));
		await sand.getByRole("link").filter({ hasText: /WhatsApp|واتساب/ }).evaluate((a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); });
		await expect(sand.locator(".back-by")).toContainText("18:00");
		await shot(page, `back-day-${lang}`);

		await page.goto(`/?lang=${lang}#now`);
		await page.reload();
		const card = page.locator("#main .back-by");
		await expect(card).toContainText("18:00");
		await expect(card.locator(".back-by-left")).toHaveText(/5/);
		await shot(page, `back-now-${lang}`);
		await card.getByRole("button", { name: say.more }).click();
		await expect(card).toContainText("19:00");
		expect(await page.evaluate(() => JSON.parse(localStorage.getItem("liwa.backBy")).back)).toBe(stamp("2026-12-26", 1080)); // not until it is sent
		await card.locator("button.main").click();
		await expect(card.locator("textarea")).toHaveValue(/19:00.*20:00/);
		await card.getByRole("link").evaluate((a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); });
		await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("liwa.backBy")).back)).toBe(stamp("2026-12-26", 1140));

		await at(page, "19:05");
		await expect(card).toHaveClass(/due/);
		await expect(card.getByRole("alert")).toContainText("20:00");
		await shot(page, `back-due-${lang}`);
		await at(page, "20:05");
		await expect(card).toHaveClass(/late/);
		for (const button of await card.getByRole("button").all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
		expect((await horizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);

		await card.getByRole("button", { name: say.home }).click();
		await expect(card).toContainText(say.good);
		await card.getByRole("button", { name: say.tell }).click();
		await expect(card.locator("textarea")).toHaveValue(say.safe);
		await card.getByRole("button", { name: say.close }).click();
		await expect(card).toHaveCount(0);
		await page.reload();
		await expect(page.locator("#main .now")).toBeVisible();
		await expect(card).toHaveCount(0);
	});

	test(`${lang}: the friend's page counts down, then says what to do, and sends us nothing`, async ({ page }) => {
		const back = stamp("2026-12-26", 1080), asked = [];
		page.on("request", (r) => asked.push(r.url()));
		await at(page, "16:00");
		await page.goto(`/watch.html?lang=${lang}#p=tal-moreeb&b=${back}&c=${back + 60}`);
		await expect(page.locator("#title")).toContainText("18:00");
		await expect(page.locator("#left")).toHaveText(/2/);
		await expect(page.locator("#truth")).toContainText(watch.truth);
		await shot(page, `watch-wait-${lang}`);
		await at(page, "18:10");
		await expect(page.locator("#watch")).toContainText(watch.due);
		await shot(page, `watch-due-${lang}`);
		await at(page, "19:01");
		await expect(page.locator("#watch")).toContainText(watch.late);
		await expect(page.locator("#watch ol li")).toHaveCount(3);
		await expect(page.locator('#watch a[href="tel:999"]')).toBeVisible();
		await expect(page.locator("#truth")).toContainText(watch.truth);
		expect((await horizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);
		await shot(page, `watch-late-${lang}`);
		expect(asked.filter((url) => url.includes("tal-moreeb") || url.includes(String(back)) || url.includes("/api"))).toEqual([]);
	});
}

test("a link we did not write, or an old one, asks nobody to call", async ({ page }) => {
	const back = stamp("2026-12-26", 1080);
	await at(page, "19:30");
	for (const [hash, title] of [["", "none"], [`p=<b>x</b>&b=${back}&c=${back + 60}`, "none"], [`p=toString&b=${back}&c=${back + 60}`, "none"], [`p=sand&b=${back}&c=${back - 1}`, "none"], [`p=sand&b=${back - 9000}&c=${back - 8940}`, "old"]]) {
		await page.goto("about:blank");
		await page.goto(`/watch.html?lang=en#${hash}`);
		await expect(page.locator("#title")).toHaveText(WATCH_WORDS.en[title]);
		await expect(page.locator('a[href="tel:999"]')).toHaveCount(0);
	}
});
