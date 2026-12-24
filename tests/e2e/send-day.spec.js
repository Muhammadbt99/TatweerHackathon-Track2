// The day as a message: for an owner who does not watch the screen.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: the example an owner is sent has one family on it, and no made-up results`, async ({ page }) => {
		await page.goto(`/board.html?demo=1&look=owner&lang=${lang}`);
		await expect(page.locator("#look")).toContainText("15:55");
		await expect(page.locator("#lines .line:not(.blank)")).toHaveCount(1);
		await expect(page.locator("#demo-tag")).toBeVisible();
		await expect(page.locator("#score")).toBeHidden();
		await expect(page.locator("#owner-sum")).not.toContainText("59%");
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
	test(`${lang}: the board writes a day's trains and visitors as a message, without its private link`, async ({ page }) => {
		await page.addInitScript(() => { navigator.share = async ({ text }) => { window.shared = text; }; });
		await page.goto(`/board.html?demo=1&lang=${lang}`);
		await page.locator(".send-day").click();
		const text = await page.evaluate(() => window.shared);
		expect(text).toContain(t("board.example", {}, lang));
		expect(text).toContain(t("owner.msgTrains", { times: "" }, lang).trim());
		expect(text).toContain(t("owner.msgNobody", {}, lang));
		expect(text).not.toMatch(/key=|https?:/);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		console.log(text);
		await page.locator(".send-day").scrollIntoViewIfNeeded();
		await page.screenshot({ path: `test-results/send-${lang}.png` });
	});
}
