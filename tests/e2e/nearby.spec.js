// Nearby on Now: every distance says where it is measured from.
import { test, expect } from "@playwright/test";

for (const [way, from] of [["&by=car", /^[\d.]+ km from Liwa town$/], ["", /^[\d.]+ km from the station$/]]) {
	test(`nearby: the distance says from where (${way || "train"})`, async ({ page }) => {
		await page.goto(`/?demo=1${way}&lang=en#now`);
		await page.locator(".essentials-link").click();
		const far = page.locator("#sheet .essential .eat-what p");
		await expect(far.first()).toBeVisible();
		for (const text of await far.allInnerTexts()) if (/km/.test(text)) expect(text.replace(/[\u2060\u2066-\u2069]/g, "").trim()).toMatch(from);
	});
}
