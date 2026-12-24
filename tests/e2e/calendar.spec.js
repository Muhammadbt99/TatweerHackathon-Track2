import { expect, test } from "@playwright/test";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	const w = words(lang);
	test(`[${lang}] the calendar: 30 days, and a tap picks one and closes it`, async ({ page }) => {
		await openApp(page, lang, "train");
		await page.locator(".day-pick").click();
		await expect(page.getByRole("dialog", { name: w("calendar.title") })).toBeVisible();
		const days = page.locator(".cal-day");
		await expect(days).toHaveCount(30);
		await expect(page.locator(".cal-day[aria-pressed=true]")).toBeFocused();
		const day = days.nth(2), number = await day.locator("b").textContent();
		await day.click();
		await expect(page.getByRole("dialog")).toHaveCount(0);
		await expect(page.locator(".day-shown > span")).toContainText(number);
		await expect(page.locator(".day-pick")).toBeFocused();
	});

	test(`[${lang}] Get the app shows the steps when the browser cannot ask by itself`, async ({ page }) => {
		await openApp(page, lang, "home");
		await page.locator(".home-fold summary").click();
		await page.getByRole("button", { name: w("install.link") }).click();
		await expect(page.getByRole("dialog", { name: w("install.title") }).locator("li").first()).toBeVisible();
	});

	test(`[${lang}] a host who asks to be public is told it waits for approval`, async ({ page }) => {
		await page.goto(`/together.html?demo=1&lang=${lang}`);
		await page.getByText(w("together.host.title")).first().click();
		await expect(page.locator(".to-check")).toHaveText(w("together.host.waiting"));
	});
}

test("the browser's own install question is used when it offers one, once", async ({ page }) => {
	await openApp(page, "en", "home");
	await page.evaluate(() => {
		const offer = new Event("beforeinstallprompt", { cancelable: true });
		offer.prompt = async () => { window.asked = (window.asked ?? 0) + 1; };
		dispatchEvent(offer);
	});
	await page.locator(".home-fold summary").click();
	await page.locator(".get-app button").click();
	expect(await page.evaluate(() => window.asked)).toBe(1);
	await expect(page.getByRole("dialog")).toHaveCount(0);
});
