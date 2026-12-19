// A visitor says they need a ride; a driver sees it on the page for businesses. And the owner's what-if sum.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);

	test(`${lang}: ask for a ride and take it back, in the demo`, async ({ page }) => {
		await openApp(page, lang, "day");
		await page.getByRole("button", { name: say("book"), exact: true }).first().click();
		const card = page.locator("#sheet .ride-ask");
		await card.getByRole("button").click();
		await expect(card.getByRole("status")).toHaveText(say("rideAsk.sent"));
		const { violations } = await new AxeBuilder({ page }).include("#sheet .ride-ask").analyze();
		expect(violations).toEqual([]);
		await card.getByRole("button", { name: say("rideAsk.undo") }).click();
		await expect(card.getByRole("status")).toHaveText("");
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});

	test(`${lang}: drivers see rides wanted, and an owner sees what it is worth`, async ({ page }) => {
		await page.route("https://api.open-meteo.com/**", (route) => route.abort());
		await page.goto(`/business.html?demo=1&lang=${lang}`);
		const rides = page.locator("#rides");
		await expect(rides.locator(".demo-tag")).toHaveText(say("wish.example"));
		await expect(rides.locator("li")).toHaveCount(3);
		await expect(rides.locator("li").first()).toContainText("15:30");
		const worth = page.locator(".worth"), big = worth.locator(".worth-answer strong");
		const one = await big.textContent();
		await worth.locator("#worth-share").fill("5");
		await expect(big).not.toHaveText(one);
		await worth.locator("#worth-sale").fill("25");
		await expect(big).toContainText(lang === "ar" ? "درهم" : "Dh");
		const money = await big.textContent();
		await page.locator("#days button").nth(1).click(); // another day: what you typed stays
		await expect(worth.locator("#worth-sale")).toHaveValue("25");
		await expect(big).toHaveText(money);
		const { violations } = await new AxeBuilder({ page }).include("#worth").include("#asks").include("#jump").analyze();
		expect(violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}
