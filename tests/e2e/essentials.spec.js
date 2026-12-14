// Near the station: toilets, mosques, cash, pharmacies, clinics and fuel from the map, on My day and on Now.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-19T06:00:00Z"));
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
});

for (const [lang, w] of [
	["en", { plan: "Plan my day", start: "Start my day", link: "Near the station", mosques: "Mosques", mosque: "Mosque", map: "Map", close: "Close" }],
	["ar", { plan: "خطّط يومي", start: "ابدأ يومي", link: "قرب المحطة", mosques: "المساجد", mosque: "مسجد", map: "الخريطة", close: "إغلاق" }],
]) {
	test(`[${lang}] My day and Now open what is near the station, nearest first, each with a map link`, async ({ page }) => {
		await page.goto(`/?lang=${lang}#train`);
		const chips = page.locator(".times .chips");
		await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
		await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
		await page.getByRole("button", { name: w.plan }).click();
		await expect(page.locator("body")).toHaveAttribute("data-screen", "day");
		await page.getByRole("button", { name: new RegExp(w.link) }).click();
		const sheet = page.locator("dialog[open]");
		await expect(sheet.getByRole("heading", { level: 2, name: w.link })).toBeVisible();
		// Liwa: the kinds the map has there, in the order a visitor looks for them; never more than three of each
		const kinds = await sheet.locator(".essential h3").allTextContents();
		expect(kinds.length).toBeGreaterThanOrEqual(3);
		expect(kinds).toContain(w.mosques);
		for (const group of await sheet.locator(".essential").all()) {
			const rows = group.locator("li");
			expect(await rows.count()).toBeLessThanOrEqual(3);
			await expect(rows.first().getByRole("link", { name: w.map })).toHaveAttribute("href", /google\.com\/maps\/search\/\?api=1&query=23\.\d+,53\.\d+/);
		}
		const km = await sheet.locator(".essential.mosque li p").allTextContents();
		const n = km.map((x) => Number.parseFloat(x.replace(/[^\d.]/g, "")) || 0);
		expect(n).toEqual([...n].sort((a, b) => a - b));
		expect((await new AxeBuilder({ page }).include("dialog[open]").analyze()).violations).toEqual([]);
		await sheet.getByRole("button", { name: w.close }).first().click();
		await page.getByRole("button", { name: w.start }).click();
		await expect(page.locator("body")).toHaveAttribute("data-screen", "now");
		await page.getByRole("button", { name: new RegExp(w.link) }).click();
		await expect(page.locator("dialog[open] .essential").first()).toBeVisible();
	});
}
