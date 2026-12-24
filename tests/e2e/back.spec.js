// Back, on every page outside the planner: to exactly where you were, or to the page above if you opened a link.
import { expect, test } from "@playwright/test";

const ABOVE = { "food.html": /\/(\?.*)?(#home)?$/, "ask.html": /\/(\?.*)?(#home)?$/, "business.html": /\/(\?.*)?(#home)?$/, "trip.html": /\/(\?.*)?(#home)?$/, "try.html": /\/(\?.*)?(#home)?$/,
	"mine.html": /business\.html/, "door.html": /business\.html/, "numbers.html": /\/(\?.*)?(#home)?$/, "stage.html?demo=1": /\/(\?.*)?(#home)?$/, "board.html?demo=1": /demo=1/, "join.html?demo=1": /demo=1/ };

test("from home to food and back, and the browser's history does not grow", async ({ page }) => {
	await page.goto("/?lang=en#home");
	await page.locator('a[href^="food.html"]').first().click();
	await expect(page).toHaveURL(/food\.html/);
	await expect(page.locator("#back")).toHaveText("Back");
	await page.reload(); // the way back survives a reload
	await page.locator("#back").click();
	await expect(page).toHaveURL(/#home$/);
	await page.goForward();
	await expect(page).toHaveURL(/food\.html/);
});

test("from your day to food and back to your day", async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: new Date(Date.now() + 864e5).toISOString().slice(0, 10), arrive: "09:20", depart: "21:20", people: 2, backBefore: 30 })));
	await page.goto("/?lang=en#day");
	await expect(page.locator("main .ticket")).toBeVisible();
	await page.evaluate(() => { const a = document.createElement("a"); a.href = "food.html?station=liwa&lang=en"; a.id = "go-food"; a.textContent = "food"; a.style.cssText = "position:fixed;top:0;left:0;z-index:99999;background:#fff"; document.body.append(a); });
	await page.locator("#go-food").click();
	await expect(page).toHaveURL(/food\.html/);
	await page.locator("#back").click();
	await expect(page).toHaveURL(/#day$/);
	await expect(page.locator("main .ticket")).toBeVisible();
});

test("two pages deep, Back goes one step at a time", async ({ page }) => {
	await page.goto("/?lang=en#home");
	await page.locator('a[href^="business.html"]').first().click();
	await page.locator("#list").click();
	await expect(page).toHaveURL(/mine\.html/);
	await page.locator("#back").click();
	await expect(page).toHaveURL(/business\.html/);
	await page.locator("#back").click();
	await expect(page).toHaveURL(/#home$/);
});

test("a language chosen on the way stays when you go back", async ({ page }) => {
	await page.goto("/?lang=en#home");
	await page.locator('a[href^="food.html"]').first().click();
	await page.locator("#lang").click();
	await expect(page.locator("#back")).toHaveText("رجوع");
	await page.locator("#back").click();
	await expect(page).toHaveURL(/#home$/);
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: opened from a link, every page has a Back that fits and leads to the page above`, async ({ page }) => {
		test.setTimeout(150_000);
		for (const [address, above] of Object.entries(ABOVE)) {
			await page.goto("about:blank");
			await page.goto(`/${address}${address.includes("?") ? "&" : "?"}lang=${lang}`);
			const back = page.locator("#back");
			await expect(back, address).toBeVisible();
			await expect(back).toHaveAccessibleName(lang === "en" ? "Back" : "رجوع");
			const box = await back.boundingBox();
			expect(box.height, address).toBeGreaterThanOrEqual(44);
			expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth), `${address} scrolls sideways`).toBeLessThanOrEqual(0);
			await back.click();
			await expect(page, address).toHaveURL(above);
		}
	});
}
