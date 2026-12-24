// A plan made days early, a slow signal, and the number of people: three things a visitor meets before the trip.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";

const at = (day, hour = "09:00") => new Date(`2026-12-${day}T${hour}:00+04:00`);
test.beforeEach(({ page }) => page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} })));

test("a day started two days early is ready, not started, also with no signal; on the day it has started", async ({ page, context }) => {
	await page.clock.setFixedTime(at(24));
	await page.goto("/?lang=en#train");
	await page.locator(".day-pick").click();
	await page.locator('[data-day="2026-12-26"]').click();
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	await page.waitForTimeout(500); // sooner than this, it is the second half of a double tap
	await page.getByRole("button", { name: "Start my day" }).click();
	await expect(page.locator(".now-words")).toContainText("26 Dec");
	await expect.poll(() => page.evaluate(async () => (await caches.keys()).length && !!(await caches.match("js/words.js")) && !!(await caches.match("js/screen-day.js"))), { timeout: 20000 }).toBe(true);
	await page.waitForTimeout(1500);
	await context.setOffline(true);
	await page.goto("/?lang=en#day");
	await expect(page.locator(".day-on")).toContainText("Your plan is ready. It starts on");
	await expect(page.locator(".day-on")).toContainText("15:30");
	await page.clock.setFixedTime(at(26, "16:00"));
	await page.reload();
	await expect(page.locator(".day-on")).toHaveText(t("dayOn", {}, "en"));
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: the first screen is there before the code, and a tap on it is kept`, async ({ page }) => {
		let go;
		const wait = new Promise((done) => { go = done; });
		await page.route("**/js/words.js", async (route) => { await wait; await route.continue(); });
		await page.goto(`/?lang=${lang}`, { waitUntil: "commit" });
		const door = page.locator("a.door.visit");
		await expect(door).toContainText(t("doorVisit", {}, lang));
		await expect(page.locator("#skyline")).toContainText(t("tagline", {}, lang));
		await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
		await door.click();
		go();
		await expect(page.locator("body")).toHaveAttribute("data-screen", "train");
		await expect(page.locator("a.door.visit")).toHaveCount(0);
	});

	test(`${lang}: the word under the number of people follows it`, async ({ page }) => {
		await page.goto(`/?lang=${lang}#train`);
		const word = page.locator(".stick .stepper > div > span"), more = page.getByRole("button", { name: t("more", {}, lang), exact: true }), fewer = page.getByRole("button", { name: t("fewer", {}, lang), exact: true });
		await expect(word).toHaveText(lang === "ar" ? "شخصان" : "people");
		await fewer.click();
		await expect(word).toHaveText(lang === "ar" ? "شخص" : "person");
		await more.click();
		await more.click();
		await expect(word).toHaveText(lang === "ar" ? "أشخاص" : "people");
	});
}

for (const lang of ["en", "ar"]) {
	test(`${lang}: a new visitor is asked how they are coming, once, and nothing is picked for them`, async ({ page }) => {
		await page.goto(`/?lang=${lang}`);
		await page.locator("a.door.visit").click();
		await expect(page.locator(".ask-way [data-way]")).toHaveCount(5);
		await expect(page.locator("#skyline")).toHaveText(t("ways.title", {}, lang));
		await expect(page.locator(".ask-way [aria-pressed=true]")).toHaveCount(0);
		await page.locator(".ask-way [data-way=car]").click();
		await expect(page.locator(".ways [data-way=car]")).toHaveAttribute("aria-pressed", "true");
		await expect(page.locator("#start-from")).toBeVisible();
		await page.goBack();
		await page.locator("a.door.visit").click();
		await expect(page.locator("form.tray")).toBeVisible();
		await expect(page.locator(".ask-way")).toHaveCount(0);
	});
}
