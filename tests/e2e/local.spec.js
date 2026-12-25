// "I live in Liwa": to Abu Dhabi and back, and meeting someone off the train.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { horizontalOverflow } from "./helpers.js";

for (const lang of ["en", "ar"]) {
	const w = (key, values = {}) => t(key, values, lang);
	test(`[${lang}] from Home to a day in Abu Dhabi, with the real trains`, async ({ page }) => {
		await page.clock.install({ time: new Date("2026-12-26T02:00:00Z") });
		await page.goto(`/?lang=${lang}`);
		await page.getByRole("button", { name: w("liveHere.title") }).click();
		// somebody who lives here also goes to the cafes, and has a car
		for (const [key, to] of [["car.title", /car\.html/], ["drivers.title", /drivers\.html/], ["together.link", /together\.html/]]) await expect(page.locator(".home-links").getByRole("link", { name: w(key) })).toHaveAttribute("href", to);
		await page.getByRole("link", { name: w("liveHere.train") }).click();
		await expect(page.locator("h1")).toHaveText(w("local.title"));
		// first what a resident can use any day: who to meet, and when to leave home
		await expect(page.locator("#meet li").first()).toContainText("09:05");
		expect(await page.evaluate(() => !!(document.getElementById("meet").compareDocumentPosition(document.getElementById("trip")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
		await expect(page.locator("#city")).toContainText("08:55");
		await expect(page.locator("#city")).toContainText("17:20");
		await page.locator("#drive").selectOption("30");
		await expect(page.locator("#city")).toContainText("08:40");
		await expect(page.locator("#meet")).toContainText("15:30");
		await page.locator("#visit").fill("12:30");
		await expect(page.locator(".local-visit")).toContainText(w("local.visitBefore", { time: "@" }).split("@")[1]);
		await page.locator("#visit").fill("08:00");
		await expect(page.locator(".local-visit.no")).toContainText("11:00");
		await expect(page.locator('#foot a[href^="tel:"]')).toHaveAttribute("href", "tel:8007245");
		const { innerWidth, scrollWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	});
}

test("one train each way a day: it says you can't come back the same day", async ({ page }) => {
	await page.clock.install({ time: new Date("2027-01-12T04:00:00Z") });
	await page.route("**/data/stations.json", async (route) => {
		const json = await (await route.fetch()).json();
		const x = (fromStation, toStation, departs, arrives) => ({ fromStation, toStation, departs, arrives, validFrom: "2027-01-04", validTo: "2027-01-20" });
		await route.fulfill({ json: { ...json, trains: [x("liwa", "abu-dhabi", "19:35", "20:58"), x("abu-dhabi", "liwa", "14:40", "16:03")] } });
	});
	await page.goto("/local.html?lang=en");
	await expect(page.locator("#city")).toContainText(t("local.night"));
	await expect(page.locator("#city")).toContainText("14:40");
});

test("the last train of the day is in: it opens on tomorrow's trains", async ({ page }) => {
	await page.clock.install({ time: new Date("2026-12-26T17:00:00Z") }); // 21:00 in the UAE
	await page.goto("/local.html?lang=en");
	await expect(page.locator("#date")).toHaveValue("2026-12-27");
	await expect(page.locator("#meet li").first()).toContainText("09:05");
});

test("beside the demo it shows the demo's day", async ({ page }) => {
	await page.goto("/local.html?demo=1&lang=en");
	await expect(page.locator("#date")).toHaveValue("2026-12-26");
	await expect(page.locator("#meet li").first()).toContainText("15:15");
});
