// On Now: the UAE's emergency numbers, what to do if you miss the train home, and phrases to show a seller.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";

async function startDay(page, lang, plan, start) {
	await page.goto(`/?lang=${lang}#train`);
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: plan }).click();
	await page.waitForTimeout(500); // the app ignores the second half of a double tap
	await page.getByRole("button", { name: start }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "now");
}

test.beforeEach(async ({ page }) => {
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
});

test("Now shows the emergency numbers, each one a call, and phrases in Arabic to show a seller", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-19T06:00:00Z"));
	await startDay(page, "en", "Plan my day", "Start my day");
	const sos = page.locator(".emergency");
	await expect(sos.getByRole("heading", { name: "Emergency in the UAE" })).toBeVisible();
	await expect(sos.getByRole("link", { name: "999 Police" })).toHaveAttribute("href", "tel:999");
	await expect(sos.getByRole("link", { name: "998 Ambulance" })).toHaveAttribute("href", "tel:998");
	await expect(sos.getByRole("link", { name: "997 Fire and civil defence" })).toHaveAttribute("href", "tel:997");
	// if you miss the train: closed while the day goes to plan; the next train is tomorrow morning, and a hotel to call
	const miss = page.locator(".miss-card");
	await expect(miss).not.toHaveAttribute("open", "");
	await miss.locator("summary").click();
	await expect(miss).toContainText(/If you miss the \u2066?21:20\u2069? train/);
	await expect(miss.locator("li").first()).toContainText(/Next train home: \u2066?00:55\u2069?\s*next day/);
	await expect(miss).toContainText("Stay the night at Liwa Hotel.");
	await expect(miss.getByRole("link", { name: "Call to ask for a room" })).toHaveAttribute("href", "tel:+97128948000");
	await page.getByRole("button", { name: /Phrases to show a seller/ }).click();
	const sheet = page.locator("dialog[open]");
	await expect(sheet.locator(".phrases strong").nth(1)).toHaveText("بكم هذا؟");
	await expect(sheet.locator(".phrases strong").nth(1)).toHaveAttribute("dir", "rtl");
	await expect(sheet.locator(".phrases span").nth(1)).toHaveText("How much is this?");
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("[ar] the phrases are in English, large, for a seller who reads English; the card opens itself once the train is missed", async ({ page }) => {
	await page.clock.install({ time: new Date("2026-12-19T06:00:00Z") });
	await startDay(page, "ar", "خطّط يومي", "ابدأ يومي");
	await page.getByRole("button", { name: /عبارات تعرضها على البائع/ }).click();
	await expect(page.locator("dialog[open] .phrases strong").nth(1)).toHaveText("How much is this?");
	await page.locator("dialog[open]").getByRole("button", { name: "إغلاق" }).first().click();
	await page.clock.setSystemTime(new Date("2026-12-19T17:30:00Z")); // 21:30, the 21:20 has gone
	await page.reload();
	await expect(page.locator(".miss-card")).toHaveAttribute("open", "");
	await expect(page.locator(".miss-card")).toContainText(/إذا فاتك قطار \u2066?21:20/);
});

for (const lang of ["en", "ar"]) {
	const say = (key, vars, code = lang) => t(key, vars, code), other = lang === "ar" ? "en" : "ar";
	test(`${lang}: the day to show a driver, in the driver's language, from Get a ride and from Now`, async ({ page }) => {
		await page.goto(`/?demo=1&lang=${lang}#day`);
		const sheet = page.locator("dialog[open]"), card = sheet.locator(".driver-card"), link = page.locator(".driver-link:visible");
		await page.getByRole("button", { name: say("book"), exact: true }).first().click();
		await link.click();
		const stops = await page.locator(".ticket .stop.place h2").allTextContents();
		await expect(card.locator("li strong + span")).toHaveText(stops); // your language, small
		await expect(card.locator("li strong").first()).toHaveAttribute("lang", other);
		const back = (code) => say("driver.back", { station: code === "ar" ? "ليوا" : "Liwa", time: "\u206618:50\u2069" }, code);
		await expect(card.locator(".driver-back strong").first()).toHaveText(back(other));
		await expect(card.locator(".driver-back strong + span").first()).toHaveText(back(lang));
		const { violations } = await new AxeBuilder({ page }).include("#sheet").analyze();
		expect(violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		await page.keyboard.press("Escape");
		await expect(card).toHaveCount(0);
		// on Now, only the places still to come
		await page.getByRole("button", { name: say("start") }).click();
		await link.click();
		await expect(card.locator("li")).toHaveCount(stops.length);
		await page.keyboard.press("Escape");
		await page.locator(".demo input").fill("1135"); // 18:55: every place is behind them
		await page.locator(".demo input").dispatchEvent("input");
		await link.click();
		await expect(card.locator(".driver-back")).toBeVisible();
	});
}

for (const lang of ["en", "ar"]) {
	test(`${lang}: whoever drives sees what to do if the car is stuck; the train does not`, async ({ page }) => {
		await page.goto(`/?demo=1&by=car&lang=${lang}#now`);
		const stuck = page.locator(".stuck-card");
		await stuck.locator("summary").click();
		await expect(stuck).toContainText("999");
		await expect(stuck.getByRole("link")).toHaveAttribute("href", "https://apps.apple.com/ae/app/id1455614366");
		await page.goto("about:blank");
		await page.goto(`/?demo=1&lang=${lang}#now`);
		await expect(page.locator(".emergency")).toBeVisible();
		await expect(stuck).toHaveCount(0);
	});
}
