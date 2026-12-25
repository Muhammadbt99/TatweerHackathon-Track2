// The front desk's sheet, on screen: today's trains, when to leave, what is open; the drive time changes it and is kept.
import { expect, test } from "@playwright/test";
import { LANGS } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: a hotel's sheet for today follows its own drive time`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-24T10:00:00+04:00"));
		await page.goto(`/today.html?lang=${lang}`);
		const last = page.locator("#paper tbody tr").last();
		await expect(last).toContainText("00:55");
		await expect(last).toContainText("00:10");
		await page.selectOption("#drive", "30");
		await expect(last).toContainText("23:55");
		await expect(page.locator(".today-open li")).toHaveCount(10);
		await page.reload();
		await expect(last).toContainText("23:55");
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}
