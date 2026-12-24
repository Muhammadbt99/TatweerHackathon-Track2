// At a locked door: one tap finds another place that is open and still gets you to your train.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { horizontalOverflow, watchProblems } from "./helpers.js";

for (const lang of ["en", "ar"]) {
	test(`[${lang}] the cafe is shut: another place, the same train, and undo`, async ({ page }) => {
		const w = (key, values = {}) => t(key, values, lang), problems = watchProblems(page);
		await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
		await page.clock.install({ time: new Date("2026-12-26T08:00:00Z") });
		await page.goto(`/?go=almaha-cafe&lang=${lang}`);
		const chips = page.locator(".times .chips");
		await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
		await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
		await page.getByRole("button", { name: w("planIt"), exact: true }).click();
		await expect(page.locator(".route")).toBeVisible();
		await page.waitForTimeout(500);
		await page.getByRole("button", { name: w("start"), exact: true }).click();
		await expect(page.locator(".shut-ask")).toHaveCount(0); // not on the train yet
		await page.clock.setSystemTime(new Date("2026-12-26T12:52:00Z")); // 16:52, at the cafe's door
		const ask = page.locator(".shut-ask");
		await expect(ask).toContainText(lang === "en" ? "Almaha Cafe" : "المها");
		const before = await page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith("order"))));
		await ask.click();
		const card = page.locator(".shut-card");
		await expect(card).toBeVisible();
		await expect(page.locator(".rows .key")).not.toContainText(lang === "en" ? "Almaha" : "المها");
		await expect(page.locator(".rows")).toContainText("21:20");
		const { innerWidth, scrollWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect((await new AxeBuilder({ page }).include(".now-shut").analyze()).violations).toEqual([]);
		if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/shut-${lang}.png`, fullPage: true });
		await card.getByRole("button", { name: w("shut.undo"), exact: true }).click();
		await expect(card).toHaveCount(0);
		await expect(ask).toContainText(lang === "en" ? "Almaha Cafe" : "المها");
		expect(await page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith("order"))))).toBe(before);
		expect(problems).toEqual([]);
	});
}
