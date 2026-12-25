// A family with a slow walker on a long day out: the taxi button, being back sooner, and Friday prayer.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS, openApp, waitForScreen } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: be back sooner, from the dots beside the last stop`, async ({ page }) => {
		await openApp(page, lang, "day");
		const back = page.locator(".stop.back .at");
		const before = await back.textContent();
		await page.locator(".stop.back .opener").click();
		await page.getByRole("button", { name: t("sooner", {}, lang) }).click();
		await expect(back).not.toHaveText(before);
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

	test(`${lang}: after the festival the food street is gone from "Add a place", and Ramadan says so`, async ({ page }) => {
		for (const [date, ramadan] of [["2027-01-08", false], ["2027-02-09", true]]) {
			await page.clock.setFixedTime(new Date(`${date}T06:00:00+04:00`));
			await page.goto(`/?lang=${lang}`);
			await page.evaluate((day) => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: day, arrive: "16:03", depart: "19:35", people: 2, backBefore: 30 })), date);
			await page.goto(`/?lang=${lang}&d=${date}#train`);
			await waitForScreen(page, lang, "train");
			await page.locator("#main form.tray button.big").click();
			await waitForScreen(page, lang, "day");
			await expect(page.locator(".stub .late", { hasText: t("ramadan", {}, lang) })).toHaveCount(ramadan ? 1 : 0);
			if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/ram-${lang}-${date}.png`, fullPage: true });
			await expect(page.locator("#main .route")).toContainText(lang === "ar" ? "المها" : "Almaha"); // in the day already, so not offered again
			await page.getByRole("button", { name: t("add", {}, lang) }).first().click();
			const sheet = page.locator("dialog[open]");
			await expect(sheet).toContainText(lang === "ar" ? "سابلز" : "Sables");
			await expect(sheet).not.toContainText(lang === "ar" ? "ليوا ووك" : "Liwa Walk");
			await expect(sheet).not.toContainText(lang === "ar" ? "قرية ليوا" : "Liwa Village");
		}
	});
}
