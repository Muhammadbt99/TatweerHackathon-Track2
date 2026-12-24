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

	test(`[${lang}] a host who asked to be public waits for our approval, and sees it arrive`, async ({ page }) => {
		const id = "a".repeat(16), key = "b".repeat(32);
		let listed = false;
		const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
		await page.route(`**/api/gatherings/${id}/screen`, (route) => route.fulfill({ json: { ok: true, gathering: {
			id, title: "Farm morning", kind: "farm", place: "The farm gate", date, begin: 600, station: "liwa", seats: 0, note: "", wants: [], open: true,
			status: "on", say: "", coming: 0, brought: [], groups: [], needs: {}, listed } } }));
		await page.goto(`/together.html?lang=${lang}#g=${id}&key=${key}`);
		await expect(page.locator(".to-approval")).toHaveText(w("together.host.waiting"));
		listed = true;
		await expect(page.locator(".to-approval")).toHaveText(w("together.host.listed"), { timeout: 9000 });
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
