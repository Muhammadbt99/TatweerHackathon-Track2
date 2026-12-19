// Every side in one place: each card opens the right demo, in both languages.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: each side opens its own example`, async ({ page }) => {
		await page.goto(`/try.html?lang=${lang}`);
		await expect(page.locator(".side-card")).toHaveCount(4);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		for (const [side, there] of [["visitor", ".ticket"], ["cafe", "iframe"], ["driver", "#rides li"], ["owner", "#days .biz-tile"]]) {
			await page.goto(`/try.html?lang=${lang}`);
			await page.getByRole("link", { name: say(`sides.${side}`) }).click();
			await expect(page.locator(there).first()).toBeVisible();
			await expect(page).toHaveURL(/demo=1/);
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
		}
	});
}
