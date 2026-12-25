// Every side in one place: each card opens the right demo, in both languages.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: each side opens its own example`, async ({ page }) => {
		await page.goto(`/try.html?lang=${lang}`);
		await expect(page.locator(".side-card")).toHaveCount(6);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		for (const [side, there] of [["visitor", ".ticket"], ["taxi", ".taxi-dh"], ["cafe", "iframe"], ["owner", "#days .biz-tile"], ["host", ".to-total"], ["learn", ".choice"]]) {
			await page.goto(`/try.html?lang=${lang}`);
			await page.getByRole("link", { name: say(`sides.${side}`) }).click();
			await expect(page.locator(there).first()).toBeVisible();
			if (!["learn", "taxi"].includes(side)) await expect(page).toHaveURL(/demo=1/); // these two have no example: they are the real ones
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
		}
	});

	test(`${lang}: change the language, open a side, come Back: your language is kept`, async ({ page }) => {
		const other = lang === "en" ? "ar" : "en";
		await page.goto(`/try.html?lang=${lang}`);
		await page.locator("#lang").click();
		await page.locator(".side-card.owner").click();
		await expect(page.locator("html")).toHaveAttribute("lang", other);
		const day = page.locator("#days button").nth(2);
		await day.press("Enter");
		await expect(page.locator("#days button").nth(2)).toBeFocused(); // the tiles are drawn anew
		await page.goBack();
		await expect(page.locator("html")).toHaveAttribute("lang", other);
	});
}
