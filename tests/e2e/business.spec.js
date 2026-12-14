// For businesses: two weeks of visitor estimates. Each tile is compared with the rest of the fortnight, the chosen
// day shows a range, and the page says so when there is no weather forecast.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noWeather = (page) => page.route("https://api.open-meteo.com/**", (route) => route.abort());
const forecast = (page, days) => page.route("https://api.open-meteo.com/**", (route) => route.fulfill({
	contentType: "application/json",
	headers: { "access-control-allow-origin": "*" },
	body: JSON.stringify({ daily: { time: days.map((d) => d[0]), temperature_2m_max: days.map((d) => d[1]), precipitation_sum: days.map((d) => d[2]) } }),
}));

test.describe("the business page", () => {
	test("tiles tell days apart, and the day shows about, a range and every hour", async ({ page }) => {
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		const tiles = page.locator(".biz-tile");
		await expect(tiles).toHaveCount(14);
		const looks = await tiles.evaluateAll((all) => all.map((t) => t.className));
		expect(new Set(looks.map((c) => c.replace("biz-tile ", ""))).size, "not every day the same").toBeGreaterThan(1);
		await expect(page.locator(".biz-day .biz-big")).toContainText(/About [\d,]+ visitors/);
		await expect(page.locator(".biz-day .biz-range")).toContainText(/Likely [\d,]+–[\d,]+/);
		await expect(page.locator(".biz-hours li")).toHaveCount(41);
		await expect(page.locator(".biz-hours li .sr").first()).toHaveText(/06:00: ~0/);
		await expect(page.locator("#status")).toContainText("No weather forecast");
		await expect(page.locator(".biz-plan li")).toHaveCount(4);
		await expect(page.locator(".biz-arrivals li").first()).toContainText(/about [\d,]+ on board/);
		await expect(page.locator("a[href*='gaps.html'], #foot a")).toHaveCount(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations.map((v) => v.id)).toEqual([]);
	});

	test("a hot or rainy day comes out lower than a mild one", async ({ page }) => {
		const day = (i) => new Date(Date.now() + (i - 1) * 864e5).toISOString().slice(0, 10);
		const days = Array.from({ length: 17 }, (_, i) => [day(i), 22, 0]);
		days[2] = [day(2), 37, 0]; // tomorrow: hot
		days[3] = [day(3), 22, 12]; // the day after: heavy rain
		await forecast(page, days);
		await page.goto("/business.html?lang=en");
		await expect(page.locator("#status")).toHaveText("");
		const count = async (i) => Number((await page.locator(".biz-tile strong").nth(i).innerText()).replace(/\D/g, ""));
		const [today, hot, rain, after] = [await count(0), await count(1), await count(2), await count(3)];
		const weekday = (i) => ![0, 6].includes(new Date(`${day(i + 1)}T12:00:00Z`).getUTCDay());
		if (weekday(0) && weekday(1)) expect(hot).toBeLessThan(today);
		if (weekday(0) && weekday(2)) expect(rain).toBeLessThan(today);
		if (weekday(3) && weekday(0)) expect(after, "some of the rained-off come the next day").toBeGreaterThanOrEqual(today);
	});
});
