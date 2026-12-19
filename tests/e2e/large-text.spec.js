// People who set larger text in their browser get larger text here, and nothing falls off the side.
import { expect, test } from "@playwright/test";

const PAGES = ["/?demo=1#home", "/?demo=1#train", "/?demo=1#day", "/food.html?demo=1", "/board.html?demo=1", "/business.html?demo=1", "/mine.html", "/ask.html",
	"/trip.html", "/join.html", "/numbers.html", "/try.html", "/door.html", "/stage.html?demo=1"];

for (const lang of ["en", "ar"]) {
	test(`${lang}: text half as large again fits every page`, async ({ page }) => {
		test.setTimeout(180_000);
		for (const address of PAGES) {
			const [path, hash] = address.split("#");
			await page.goto("about:blank");
			await page.goto(`${path}${path.includes("?") ? "&" : "?"}lang=${lang}${hash ? `#${hash}` : ""}`);
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
			const size = () => page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
			const before = await size();
			await page.evaluate(() => { document.documentElement.style.fontSize = "150%"; });
			expect(await size(), address).toBeCloseTo(before * 1.5, 1);
			expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth), `${address} scrolls sideways`).toBeLessThanOrEqual(0);
		}
	});
}
