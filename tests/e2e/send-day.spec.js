// The day as a message: for an owner who does not watch the screen.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: the example an owner is sent has a family off the train and a pair by car on it, and no made-up results`, async ({ page }) => {
		await page.goto(`/board.html?demo=1&look=owner&lang=${lang}`);
		await expect(page.locator("#owner-sum .next")).toContainText("15:55");
		await expect(page.locator("#lines .line:not(.blank)")).toHaveCount(2);
		await expect(page.locator("#owner-sum")).toContainText("16:30");
		await expect(page.locator("#demo-tag")).toHaveText(t("board.look", {}, lang));
		await expect(page.locator("#yes")).toHaveText(t("board.lookYes", {}, lang));
		await expect(page.locator("#lines .press:visible")).toHaveCount(0); // nobody can be marked before the train is in
		await expect(page.locator("#tools .qr, #tools .sound")).toHaveCount(0);
		await expect(page.locator(".line:not(.blank) .when").first()).toContainText(t("board.mins", { n: 29 }, lang));
		const cut = await page.evaluate(() => [...document.querySelectorAll(".flap.word .half")].filter((h) => h.firstElementChild && h.firstElementChild.getBoundingClientRect().width > h.getBoundingClientRect().width + 1).length);
		expect(cut, "no word on the board is cut off").toBe(0);
		await expect(page.locator("#score")).toBeHidden();
		await expect(page.locator(".send-day, .tuck:visible, .dot:visible")).toHaveCount(0); // nothing here can really be sent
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
	});
}
