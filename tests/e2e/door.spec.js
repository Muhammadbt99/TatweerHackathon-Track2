// The poster for a door: both languages on one printed page, and the owner's own drive time.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: an owner makes a poster, and it prints on one page`, async ({ page }) => {
		await page.goto(`/business.html?demo=1&lang=${lang}`);
		await page.locator("#print-remind summary").click();
		await page.getByRole("link", { name: say("door.link") }).click();
		const poster = page.locator("#paper");
		await expect(poster.locator("tbody tr").first()).toBeVisible();
		await expect(poster.locator("h2")).toHaveCount(2); // English and Arabic
		const before = await poster.locator(".door-leave").first().textContent();
		await expect(poster.locator(".door-welcome p")).toHaveText([t("door.welcome", {}, "en"), t("door.welcome", {}, "ar")]);
		await page.locator("#welcome").uncheck();
		await expect(poster.locator(".door-welcome")).toHaveCount(0);
		await page.locator("#welcome").check();
		await page.locator("#name").fill("My Cafe & Farm");
		await page.locator("#drive").selectOption("45");
		await expect(poster.locator(".door-name")).toHaveText("My Cafe & Farm");
		await expect(poster.locator(".door-leave").first()).not.toHaveText(before);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
		const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
		expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
		await page.emulateMedia({ media: "print" });
		await expect(page.locator("#form")).toBeHidden();
		await expect(poster).toBeVisible();
	});
}
