// By bus the real X60 times are there to tap; by car the form says when to set off from Abu Dhabi.
import { expect, test } from "@playwright/test";

for (const lang of ["en", "ar"]) {
	test(`[${lang}] by bus: tap two real buses and get a day`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-27T04:00:00Z"));
		await page.goto(`/?by=bus&lang=${lang}#train`);
		const chips = page.locator(".time .chips");
		await expect(chips.nth(0).getByRole("button")).toHaveText(["09:45", "11:45", "13:45", "15:45", "17:45"]);
		await chips.nth(0).getByRole("button", { name: "11:45" }).click();
		await expect(page.locator("#note-arrive")).toContainText("08:30");
		await expect(chips.nth(1).getByRole("button")).toHaveText(["14:30", "16:30", "20:30"]);
		await chips.nth(1).getByRole("button", { name: "20:30" }).click();
		await expect(page.locator("#note-depart")).toContainText("23:45");
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
		await page.screenshot({ path: test.info().outputPath("bus.png") });
		await page.locator(".stick .big").click();
		await expect(page.locator("#main")).toContainText("20:30");
	});

	test(`[${lang}] by car: when to set off, and when you are back`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-27T04:00:00Z"));
		await page.goto(`/?by=car&lang=${lang}#train`);
		await page.locator(".time .chips").nth(0).getByRole("button", { name: "12:00" }).click();
		await expect(page.locator("#note-arrive")).toContainText("09:30");
		await page.locator(".time .chips").nth(1).getByRole("button", { name: "20:00" }).click();
		await expect(page.locator("#note-depart")).toContainText("22:30");
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
		await page.screenshot({ path: test.info().outputPath("car.png") });
	});
}
