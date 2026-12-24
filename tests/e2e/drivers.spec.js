// The drivers' page: every train still to come, when to leave, and old numbers that say they are old.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: a driver sees every train, when to leave for it, and can pass the list on`, async ({ page }) => {
		await page.addInitScript(() => { navigator.share = async ({ text }) => { window.shared = text; }; });
		await page.goto(`/drivers.html?demo=1&lang=${lang}`);
		await expect(page.locator(".driver-trains li")).toHaveCount(4);
		await expect(page.locator(".driver-trains li").first()).toContainText(t("rideAsk.nobody", {}, lang));
		await expect(page.locator(".driver-trains li").nth(1)).toContainText("14:30");
		await page.selectOption("#drive", "90");
		await expect(page.locator(".driver-trains li").nth(1)).toContainText("14:00");
		await page.locator(".driver-share").click();
		const text = await page.evaluate(() => window.shared);
		expect(text).toContain(t("wish.example", {}, lang));
		expect(text).toContain(t("drivers.not", {}, lang));
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("a lost signal keeps the last numbers and says when they are from", async ({ page }) => {
	await page.goto("/drivers.html?lang=en");
	await expect(page.locator(".ride-checked")).toContainText("Checked at");
	await page.route("**/api/rides", route => route.abort());
	await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
	await expect(page.locator(".ride-checked.stale")).toContainText("These numbers are from");
});

for (const lang of LANGS) {
	test(`${lang}: on a day nobody has asked, it says so once, and the list to pass on does too`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-26T08:00:00+04:00"));
		await page.addInitScript(() => { navigator.share = async ({ text }) => { window.shared = text; }; });
		await page.route("**/api/rides**", (r) => r.fulfill({ json: { ok: true, rides: [], trips: [] } }));
		await page.goto(`/drivers.html?lang=${lang}`);
		await expect(page.locator(".driver-trains li")).toHaveCount(4);
		await expect(page.locator("#trains").getByText(t("rideAsk.nobody", {}, lang))).toHaveCount(1);
		await page.locator(".driver-share").click();
		expect((await page.evaluate(() => window.shared)).split(t("rideAsk.nobody", {}, lang)).length).toBe(2);
	});
}
