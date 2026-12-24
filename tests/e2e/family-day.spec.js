// A family with a slow walker on a long day out: the taxi button, being back sooner, and Friday prayer.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS, openApp, waitForScreen } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: be back sooner with one tap, and the button is gone`, async ({ page }) => {
		await openApp(page, lang, "day");
		const back = page.locator(".stop.back .at"), slow = page.locator(".slow");
		const before = await back.textContent();
		await slow.click();
		await expect(back).not.toHaveText(before);
		await expect(slow).toHaveCount(0);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});

	test(`${lang}: a Friday over prayer time says so, and the taxi number is there while you are at a place`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-25T06:00:00+04:00"));
		await page.addInitScript(() => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: "2026-12-25", arrive: "09:20", depart: "21:20", people: 4, backBefore: 30 })));
		await page.goto(`/?lang=${lang}#train`);
		await waitForScreen(page, lang, "train");
		await page.locator("#main form.tray button.big").click();
		await waitForScreen(page, lang, "day");
		await expect(page.locator(".stub .late", { hasText: t("fridayPrayer", {}, lang) })).toBeVisible();
		await page.screenshot({ path: `test-results/friday-${lang}.png` });
		await page.getByRole("button", { name: t("start", {}, lang) }).first().click();
		await waitForScreen(page, lang, "now");
		await page.clock.setFixedTime(new Date("2026-12-25T17:00:00+04:00"));
		await page.reload();
		await waitForScreen(page, lang, "now");
		await expect(page.locator(".now-buttons a[href^='tel:']").first()).toBeVisible();
		await page.screenshot({ path: `test-results/now-${lang}.png` });
	});
}
