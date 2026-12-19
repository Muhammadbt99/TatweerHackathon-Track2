// Live numbers (real counts, zeros included) and the owner's train reminders, in both languages.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: the live numbers come from the server, and fit the screen`, async ({ page }) => {
		const answered = page.waitForResponse("**/api/numbers");
		await page.goto(`/numbers.html?lang=${lang}`);
		expect((await answered).status()).toBe(200);
		await expect(page.locator(".num")).toHaveCount(7); // taps are held back until enough cafes join
		await expect(page.locator(".num").first()).toContainText(say("numbers.agreed"));
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
	});

	test(`${lang}: with no connection it says so and shows no numbers`, async ({ page }) => {
		await page.route("**/api/numbers", (route) => route.abort());
		await page.goto(`/numbers.html?lang=${lang}`);
		await expect(page.locator("#status")).toHaveText(say("wish.offline"));
		await expect(page.locator(".num")).toHaveCount(0);
	});

	test(`${lang}: an owner gets this week's trains as a calendar file`, async ({ page }) => {
		await page.goto(`/business.html?demo=1&lang=${lang}`);
		const file = page.waitForEvent("download");
		await page.getByRole("button", { name: say("trainCal.button") }).click();
		const text = readFileSync(await (await file).path(), "utf8");
		const events = text.match(/BEGIN:VEVENT/g).length;
		expect(events).toBeGreaterThan(7);
		expect(text.match(/TRIGGER:-PT30M/g).length).toBe(events);
		expect(new Set(text.match(/^UID:.*/gm)).size).toBe(events);
		await expect(page.locator(".cal-said")).toHaveText(say("trainCal.made"));
	});

	test(`${lang}: a visitor's calendar alarms: a file on a phone, Google Calendar on a computer`, async ({ page }) => {
		await openApp(page, lang, "now");
		await page.getByRole("button", { name: say("alarms"), exact: true }).click();
		const computer = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
		if (computer) { await expect(page.locator("#sheet").getByRole("button", { name: say("addGoogle") })).toBeVisible(); return; }
		const file = page.waitForEvent("download");
		await page.locator("#sheet").getByRole("button", { name: say("addAlarms") }).click();
		expect(readFileSync(await (await file).path(), "utf8").match(/BEGIN:VALARM/g)).toHaveLength(2);
		await expect(page.locator("#sheet")).toBeHidden();
	});
}
