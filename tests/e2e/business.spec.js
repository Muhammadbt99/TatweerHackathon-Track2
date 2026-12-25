// For businesses: two weeks of trains. Each tile shows how many, the chosen day
// its seats and its likely busy hours, and the page says so when there is no weather forecast.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noWeather = (page) => page.route("https://api.open-meteo.com/**", (route) => route.abort());

test.describe("the business page", () => {
	for (const lang of ["en", "ar"]) test(`${lang}: two ways to welcome people, no empty list, and no sideways scroll`, async ({ page }) => {
		await noWeather(page);
		await page.route(/api\/wish/, (route) => route.fulfill({ json: { wishes: [] } }));
		await page.goto(`/business.html?lang=${lang}`);
		await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
		const ways = page.locator("#who a");
		await expect(ways).toHaveCount(2);
		await expect(ways.nth(0)).toHaveAttribute("aria-current", "true");
		await expect(ways.nth(1)).toHaveAttribute("href", `together.html?lang=${lang}`);
		await expect(page.locator("#wishes > *")).toHaveCount(0);
		expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
	for (const lang of ["en", "ar"]) test(`${lang}: a cafe asks for its own screen from here, and the board an owner is shown leads to the same place`, async ({ page }) => {
		await noWeather(page);
		await page.goto(`/business.html?lang=${lang}`);
		await expect(page.locator('#screen a[href*="demo"]')).toHaveCount(0); // no made-up screen for real visitors
		await page.locator("#screen .main").click();
		await expect(page).toHaveURL(/mine\.html\?for=screen/);
		await page.goto(`/board.html?demo=1&look=owner&from=app&lang=${lang}`);
		await expect(page.locator(".line:not(.blank)")).toHaveCount(2); // the made-up family by train, and two people by car
		await expect(page.locator("#yes")).not.toContainText(/email|بريد/); // nobody here had an email from us
		await page.locator("#yes a").click();
		await expect(page).toHaveURL(/mine\.html\?for=screen/);
		await expect(page.locator("#for-screen")).not.toBeEmpty();
	});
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
		await expect(page.locator(".biz-how")).toContainText("an estimate, not a count");
		await expect(page.locator("#day")).toContainText("Nobody publishes how many people get off at Liwa");
	});
	test("tiles are all alike, and the day shows its trains, its seats and every hour, with no count of visitors", async ({ page }) => {
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		const tiles = page.locator(".biz-tile");
		await expect(tiles).toHaveCount(14);
		expect(new Set(await tiles.evaluateAll((all) => all.map((t) => t.className))).size).toBe(1);
		await expect(page.locator(".biz-look")).toHaveCount(0);
		await expect(page.locator(".biz-day .biz-big")).toHaveText(/^By train, likely busiest around .?\d\d:\d\d.?$/);
		await expect(page.locator(".biz-seats")).toHaveText(/^\d trains?, [\d,]+00 seats\. Nobody publishes/);
		await expect(page.locator("#day")).not.toContainText(/visitors|(?<!government )staff|range/i);
		await expect(page.locator(".biz-hours li")).toHaveCount(41);
		await expect(page.locator(".biz-hours li .sr").first()).toHaveText("06:00: nobody");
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
		await expect(page.locator(".biz-plan li")).toHaveCount(2);
		// nothing said twice: no "Trains home" line (the last step says it), no % full lines
		await expect(page.locator(".biz-trains, .biz-small, .biz-confirmed")).toHaveCount(0);
		await expect(page.locator("a[href*='gaps.html'], #foot a")).toHaveCount(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations.map((v) => v.id)).toEqual([]);
	});

	test("today's chart marks the half hour we are in, and another day's chart does not", async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-14T13:40:00Z")); // 17:40 in the UAE
		await noWeather(page);
		await page.goto("/business.html?lang=en");
		if (page.viewportSize().width < 900) { // one line on a phone until it is opened
			await expect(page.locator(".biz-hours")).toBeHidden();
			await page.locator(".biz-hourly summary").click();
		}
		await expect(page.locator(".biz-hours li.now")).toHaveCount(1);
		await expect(page.locator(".biz-hours li.now .sr")).toHaveText(/^17:30: .*\(Now\)$/);
		await expect(page.locator(".biz-hours .now-tag")).toHaveText("Now");
		await page.locator(".biz-tile").nth(1).click();
		await expect(page.locator(".biz-hours")).toBeVisible(); // it stays open for the next day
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
		expect(text).toMatch(/^Mon 14 Dec: \d trains?, [\d,]+ seats\nTrains in: \d{2}:\d{2}/);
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
	const board = page.locator("#wishes");
	await expect(board.locator(".demo-tag")).toHaveText("Example numbers: made up");
	await expect(board.locator("li").first()).toContainText("Coffee or karak");
	await expect(board.locator("li").first()).toContainText("mostly");
	expect(asked).toEqual([]);
});

test("in the demo, the business page shows the demo's day, Saturday 26 December, like the phone", async ({ page }) => {
	await page.goto("/business.html?lang=en&demo=1");
	await expect(page.locator("body")).toContainText(/Sat(urday)?,? 26 Dec/);
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: an owner pastes a Google Maps link and the place is set`, async ({ page }) => {
		const asked = [];
		await page.route("**/api/maps-link", (route) => {
			asked.push(route.request().postDataJSON().link);
			return asked.length === 1 ? route.fulfill({ status: 404, json: { ok: false } }) : route.fulfill({ json: { ok: true, lat: 23.14321, lon: 53.78654 } });
		});
		await page.goto(`/mine.html?lang=${lang}`);
		const box = page.locator('input[placeholder^="maps.app"]');
		await box.fill("https://maps.app.goo.gl/wrong123");
		await expect(page.locator("#status")).toHaveClass(/wrong/);
		await box.fill("Umm Saeed Kitchen https://maps.app.goo.gl/abcd1234");
		await expect(page.locator("#where-note a")).toHaveAttribute("href", /23\.14321/);
		await expect(page.locator("#status")).toHaveText("");
		await box.fill("https://www.google.com/maps/place/x/@25.2,55.3,17z"); // Dubai
		await expect(page.locator("#status")).toHaveClass(/wrong/);
		expect(asked).toHaveLength(2);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("the form to add a business does not wait for the weather", async ({ page }) => {
	await page.route("https://api.open-meteo.com/**", () => {}); // never answers
	await page.goto("/mine.html?lang=en");
	await expect(page.locator(".own-form")).toBeVisible({ timeout: 2500 });
});
