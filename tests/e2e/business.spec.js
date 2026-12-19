// For businesses: two weeks of visitor estimates. Each tile shows about how many, the chosen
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
	test("a business can go straight from here to adding itself to the app, in either language", async ({ page }) => {
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		const link = page.getByRole("link", { name: /Add your business, free/ });
		await expect(link).toHaveAttribute("href", "mine.html?lang=en");
		await link.click();
		await expect(page).toHaveURL(/mine\.html/);
		await page.goto("/business.html?lang=ar");
		await expect(page.getByRole("link", { name: /أضف نشاطك التجاري مجانًا/ })).toHaveAttribute("href", "mine.html?lang=ar");
	});
	test("the page says the numbers are estimates, and what they come from", async ({ page }) => {
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		await expect(page.locator(".biz-how")).toContainText("estimates, not counts");
		await expect(page.locator(".biz-how")).toContainText("Nobody publishes how many people get off at Liwa");
	});
	test("tiles are all alike and tell days apart by number, and the day shows about, a range and every hour", async ({ page }) => {
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		const tiles = page.locator(".biz-tile");
		await expect(tiles).toHaveCount(14);
		// every tile looks the same: the date, about how many, the weather; no "Busier than most" labels
		const numbers = await tiles.locator("strong").allInnerTexts();
		expect(new Set(numbers).size, "not every day the same number").toBeGreaterThan(1);
		expect(new Set(await tiles.evaluateAll((all) => all.map((t) => t.className))).size).toBe(1);
		await expect(page.locator(".biz-look")).toHaveCount(0);
		await expect(page.locator(".biz-day .biz-big")).toContainText(/Up to about [\d,]+ visitors/);
		await expect(page.locator(".biz-day .biz-range")).toContainText(/Our range: [\d,]+–[\d,]+/);
		await expect(page.locator(".biz-hours li")).toHaveCount(41);
		await expect(page.locator(".biz-hours li .sr").first()).toHaveText(/06:00: ~0/);
		// each bar stays in its own column (no overlap), and an hour with nobody draws nothing below the line
		const cols = await page.locator(".biz-hours li").evaluateAll((all) => all.map((li) => {
			const c = li.querySelector(".col").getBoundingClientRect(), r = li.getBoundingClientRect();
			return { over: c.width - r.width, below: c.bottom - r.bottom, h: c.height };
		}));
		for (const c of cols) {
			expect(c.over).toBeLessThanOrEqual(0.5);
			expect(c.below).toBeLessThanOrEqual(0.5);
		}
		expect(cols[0].h).toBe(0);
		await expect(page.locator("#status")).toContainText("No weather forecast");
		await expect(page.locator(".biz-plan li")).toHaveCount(4);
		await expect(page.locator(".biz-arrivals li").first()).toContainText(/about [\d,]+ on board/);
		// nothing said twice: no "Trains home" line (the last step says it), no seat-count or % full lines
		await expect(page.locator(".biz-trains, .biz-small, .biz-confirmed")).toHaveCount(0);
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

	test("today's chart marks the half hour we are in, and another day's chart does not", async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-14T13:40:00Z")); // 17:40 in the UAE
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		await expect(page.locator(".biz-hours li.now")).toHaveCount(1);
		await expect(page.locator(".biz-hours li.now .sr")).toHaveText(/^17:30: .*\(Now\)$/);
		await expect(page.locator(".biz-hours .now-tag")).toHaveText("Now");
		await page.locator(".biz-tile").nth(1).click();
		await expect(page.locator(".biz-hours li.now")).toHaveCount(0);
	});

	test("Share this day sends the day in plain words, and Print gives one sheet of the two weeks", async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-14T06:00:00Z"));
		await noWeather(page);
		await page.addInitScript(() => {
			window.shared = [];
			navigator.share = async (data) => { window.shared.push(data); };
		});
		await page.goto("/business.html?lang=en");
		await page.getByRole("button", { name: "Share this day" }).click();
		const [{ text }] = await page.evaluate(() => window.shared);
		expect(text).toMatch(/^Mon 14 Dec: Up to about [\d,]+ visitors by train \(Our range: [\d,]+–[\d,]+\)\nBusiest \d{2}:\d{2}–\d{2}:\d{2}\nTrains in: \d{2}:\d{2}/);
		expect(text).toContain("Last train home: ");
		expect(text).toContain("/business.html");
		await expect(page.locator("#paper")).toBeHidden();
		await page.emulateMedia({ media: "print" });
		await expect(page.locator("#paper")).toBeVisible();
		await expect(page.locator("#paper tbody tr")).toHaveCount(14);
		await expect(page.locator("#day")).toBeHidden();
	});
});

test("in the demo, what visitors couldn't find is made up and says so, and nothing asks the server", async ({ page }) => {
	const asked = [];
	page.on("request", r => { if (r.url().includes("/api/")) asked.push(r.url()); });
	await page.goto("/business.html?lang=en&demo=1");
	const board = page.locator(".biz-wishes");
	await expect(board.locator(".demo-tag")).toHaveText("Example numbers: made up");
	await expect(board.locator("li").first()).toContainText("Coffee or karak");
	await expect(board.locator("li").first()).toContainText("mostly");
	expect(asked).toEqual([]);
});

test("in the demo, the business page shows the demo's day, Saturday 19 December, like the phone", async ({ page }) => {
	await page.goto("/business.html?lang=en&demo=1");
	await expect(page.locator("body")).toContainText(/Sat(urday)?,? 19 Dec/);
});
