// Small things people ran into while using the app, so they stay fixed.
import { expect, test } from "@playwright/test";
import { LANGS, chooseTrain, openApp, waitForScreen, walkToNow, words } from "./helpers.js";

for (const lang of LANGS) {
	const w = words(lang);

	test(`running late shows on My day too, and going back to Now keeps it (${lang})`, async ({ page }) => {
		await walkToNow(page, lang);
		await page.getByRole("button", { name: w("runLate") }).click();
		await expect(page.getByRole("button", { name: w("undoLate") })).toBeVisible();
		await page.locator("#nav").getByRole("button", { name: w("myDay"), exact: true }).click();
		await waitForScreen(page, lang, "day");
		await expect(page.locator(".day-on")).toBeVisible();
		const moved = await page.locator(".stop.place .at").first().textContent();
		await page.getByRole("button", { name: w("backToNow"), exact: true }).click();
		await waitForScreen(page, lang, "now");
		await page.getByRole("button", { name: w("undoLate") }).click(); // pressed by mistake: the times from before
		await expect(page.getByRole("button", { name: w("undoLate") })).toHaveCount(0);
		await page.locator("#nav").getByRole("button", { name: w("myDay"), exact: true }).click();
		await expect(page.locator(".stop.place .at").first()).not.toHaveText(moved);
	});
}

test("My train says why there is no time for the festival; My day says it short", async ({ page }) => {
	await openApp(page, "en");
	await expect(page.locator(".notice.fest")).toContainText(/It takes about .+, with the drive/);
	await chooseTrain(page, "en");
	await waitForScreen(page, "en", "day");
	await expect(page.locator(".notice.fest")).toContainText("No time for the festival");
	await expect(page.locator(".notice.fest")).not.toContainText("It takes about");
});

test("changing the language keeps a food order", async ({ page }) => {
	await page.goto("/food.html?demo=1&lang=en");
	const card = page.locator("#examples .food-card").first();
	await card.locator("[aria-haspopup]").click();
	await card.locator(".stepper button").nth(1).click();
	await card.locator(".stepper button").nth(1).click();
	await expect(card.locator(".step-n").first()).toHaveText("2");
	await page.evaluate(() => postMessage({ type: "lang", lang: "ar" }, "*")); // the demo changes language while the menu is open
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	await expect(card.locator(".menu-sheet")).toBeVisible();
	await expect(card.locator(".step-n").first()).toHaveText("2");
	await expect(card.locator(".basket")).toBeVisible();
});

test("the link of a business that is not open to visitors yet says so", async ({ page }) => {
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: '{"ok":true,"listings":[]}' }));
	await page.goto("/food.html?lang=en#0123456789abcdef");
	await expect(page.locator("#status")).toHaveText(/isn’t open to visitors yet/);
});

test("a wrong answer in the business form goes away once you type", async ({ page }) => {
	await page.goto("/mine.html?lang=en");
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page.locator("#status")).not.toBeEmpty();
	await page.getByLabel("Business name").fill("Test Kitchen");
	await expect(page.locator("#status")).toBeEmpty();
});

test("home has a way in for drivers", async ({ page }) => {
	await openApp(page, "en", "home");
	await page.locator(".home-fold summary").click();
	await expect(page.getByRole("link", { name: "I drive a taxi" })).toHaveAttribute("href", /drivers\.html\?lang=en/);
});

test("the land fills a wide window right to its edge, with nothing cut off", async ({ page }) => {
	await page.setViewportSize({ width: 1600, height: 900 });
	await openApp(page, "en", "day").catch(() => {});
	const short = await page.evaluate(() => {
		const view = document.getElementById("view").getBoundingClientRect();
		return [...document.querySelectorAll("#view .strip svg")].filter((svg) => {
			const tile = svg.getBoundingClientRect().width / 2; // four tiles stay on the right when it has moved one
			return tile * 4 < view.width || getComputedStyle(svg).overflow !== "visible";
		}).length;
	});
	expect(short).toBe(0);
});
