// A phone set to large text (half as big again) on a small screen: nothing may run off the side.
import { expect, test } from "@playwright/test";
import { LANGS } from "./helpers.js";

test.use({ viewport: { width: 360, height: 740 } });

for (const lang of LANGS) {
	test(`[${lang}] every main page fits with large text`, async ({ page }) => {
		const phone = await page.context().newCDPSession(page);
		await phone.send("Page.setFontSizes", { fontSizes: { standard: 24, fixed: 20 } });
		for (const url of ["/?", "/?demo=1&", "/join.html?demo=1&", "/car.html?demo=1&", "/food.html?", "/business.html?", "/mine.html?", "/together.html?", "/board.html?demo=1&"]) {
			await page.goto(`${url}lang=${lang}`);
			await expect(page.locator("h1").first()).toBeVisible();
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0);
		}
	});
}
