// The cafe game, played to the end by clicking.
import { expect, test } from "@playwright/test";
for (const lang of ["en", "ar"]) test(`run the cafe for six trains (${lang})`, async ({ page }) => {
	const errors = [];
	page.on("pageerror", e => errors.push(e.message));
	await page.goto(`/why.html?lang=${lang}`);
	await expect(page.locator("#game .demo-tag")).toBeVisible();
	for (let i = 0; i < 6; i++) {
		await expect(page.locator(".why-news.known")).toHaveCount(i < 3 ? 0 : 1);
		await page.locator("#meals").fill("9");
		await page.locator(".why-go").click();
		await expect(page.locator(".why-out")).toBeVisible();
		await page.locator(".why-go").click();
	}
	await expect(page.locator(".why-table tbody tr")).toHaveCount(2);
	await page.locator(".why-go").click();
	await expect(page.locator("#meals")).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	expect(errors).toEqual([]);
});
test("home leads to it", async ({ page }) => {
	await page.goto("/?lang=en");
	await page.locator('.home-fold summary').click();
	await page.locator('.home-links a[href^="why.html"]').click();
	await expect(page.locator("#title")).toHaveText("Run the cafe");
});
