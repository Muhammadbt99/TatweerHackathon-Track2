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
