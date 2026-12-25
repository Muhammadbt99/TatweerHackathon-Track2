// Tour: people who have no tour yet can see a few real ones and go to book them.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { WORDS } from "../../js/words.js";

for (const lang of ["en", "ar"]) {
	test(`by tour: the tours open in a sheet, each with a link to book (${lang})`, async ({ page }) => {
		await page.goto(`/?by=tour&lang=${lang}#train`);
		await page.locator(".tours-open").click();
		await expect(page.locator(".tours li")).toHaveCount(3);
		for (const link of await page.locator(".tour-book").all()) await expect(link).toHaveAttribute("href", /^https:/);
		await expect(page.locator("#sheet")).not.toContainText("undefined");
		await expect(page.locator("#sheet")).toContainText(WORDS[lang].tours.lede);
		expect((await new AxeBuilder({ page }).include("#sheet").analyze()).violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("only a tour shows the line, and a day by tour still gets planned", async ({ page }) => {
	await page.goto("/?by=car&lang=en#train");
	await expect(page.locator(".ways")).toBeVisible();
	await expect(page.locator(".tours-open")).toHaveCount(0);
	await page.locator(".ways [data-way=tour]").click();
	await expect(page.locator(".tours-open")).toBeVisible();
});
