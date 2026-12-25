// Getting home with a flat phone, a slow walker, a wheelchair, and rides that are not certain.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { horizontalOverflow } from "./helpers.js";

test.beforeEach(async ({ page }) => {
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
	await page.clock.install({ time: new Date("2026-12-19T06:00:00Z") });
});

async function plan(page, lang, arrive = "15:30") {
	await page.goto(`/?lang=${lang}#train`);
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: arrive, exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: t("planIt", {}, lang), exact: true }).click();
	await expect(page.locator(".route")).toBeVisible();
	await page.waitForTimeout(500); // the app ignores the second half of a double tap
}

for (const lang of ["en", "ar"]) {
	const w = (key, values = {}) => t(key, values, lang);
	test(`[${lang}] low battery: what gets you home on one screen, also after the train has gone`, async ({ page }) => {
		await plan(page, lang);
		await page.getByRole("button", { name: w("start"), exact: true }).click();
		await page.locator(".battery-link").click();
		const card = page.locator("dialog[open] .battery-card");
		for (const key of ["leave", "back"]) for (const code of ["en", "ar"]) await expect(card).toContainText(t(`battery.${key}`, { station: code === "ar" ? "ليوا" : "Liwa" }, code));
		await expect(card).toContainText("20:50");
		await expect(card).toContainText("21:20");
		await expect(card.locator('a[href="tel:600535353"]')).toBeVisible();
		await expect(card.locator('a[href="tel:8007245"]')).toBeVisible();
		const { innerWidth, scrollWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect((await new AxeBuilder({ page }).include("#sheet").analyze()).violations).toEqual([]);
		// one photo has to be enough: the whole card fits the screen
		if (page.viewportSize().height >= 800) expect(await card.evaluate((c) => c.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
		await page.clock.setSystemTime(new Date("2026-12-19T17:30:00Z")); // 21:30, the 21:20 has gone
		await page.reload();
		await page.locator(".battery-link").click();
		await expect(card).toContainText("00:55");
		await expect(card.locator('a[href="tel:+97128948000"]')).toBeVisible();
		await expect(card).not.toContainText("21:20");
	});
}

test("a shared plan leaves at the same time as mine, when someone walks slowly", async ({ page, context }) => {
	await page.addInitScript(() => { navigator.share = async ({ text }) => { window.shared = text; }; });
	await plan(page, "en", "09:20"); // a day with room for ten minutes more
	const leave = page.locator(".route .leave, .route li", { hasText: t("leaveForTrain") }).first();
	const before = (await leave.innerText()).match(/\d\d:\d\d/)[0];
	await page.locator('[data-opener="back"]').click();
	await page.getByRole("button", { name: t("sooner") }).click();
	await expect(leave).not.toContainText(before);
	const mine = (await leave.innerText()).match(/\d\d:\d\d/)[0];
	await page.getByRole("button", { name: t("share"), exact: true }).click();
	const text = await page.waitForFunction(() => window.shared).then((h) => h.jsonValue());
	expect(text).toContain(mine);
	const friend = await context.newPage();
	await friend.goto(text.match(/http\S+trip\.html#\S+/)[0]);
	await expect(friend.locator("#line .leave")).toContainText(mine);
});

test("a ride that isn't certain says so, and a place says what we don't know about steps", async ({ page }) => {
	await plan(page, "en");
	await page.getByRole("button", { name: t("book"), exact: true }).first().click();
	const ride = (name) => page.locator("dialog[open] .rides li", { hasText: name });
	await expect(ride("Festival buses")).toContainText("Planned, not confirmed. Don’t count on it.");
	await expect(ride("Bus 652")).toContainText("Doesn’t go to Tal Moreeb");
	await expect(ride("Liwa Hotel cars")).toContainText("For hotel guests");
	await page.keyboard.press("Escape");
	await page.locator(".route [data-opener]").first().click();
	await expect(page.locator(".route .steps")).toContainText("we don’t know. Ask before you go.");
});

test("after the day's last train in, a new plan starts from tomorrow; before it, or with a train picked, from today", async ({ page }) => {
	const day = page.locator(".day-pick");
	for (const [at, date] of [["2026-12-26T12:45:00Z", "26 Dec"], ["2026-12-26T17:30:00Z", "27 Dec"]]) {
		await page.clock.setSystemTime(new Date(at));
		await page.goto("/?lang=en");
		await page.reload();
		await page.getByRole("button", { name: "My trip" }).click();
		await expect(day).toContainText(date);
		await page.evaluate(() => localStorage.clear());
	}
	// somebody already in Liwa this evening keeps today
	await page.evaluate(() => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: "2026-12-26", arrive: "15:30", depart: "21:20", people: 2, backBefore: 30 })));
	await page.goto("/?lang=en#train");
	await page.reload();
	await expect(day).toContainText("26 Dec");
});

// A bus or a taxi visitor loses their phone too. A car can charge one, so it has no such card.
for (const lang of ["en", "ar"]) {
	test(`[${lang}] low battery by bus and by taxi: their own words, and nothing about trains`, async ({ page }) => {
		const card = page.locator("dialog[open] .battery-card"), other = lang === "ar" ? "en" : "ar";
		await page.goto(`/?demo=1&by=bus&lang=${lang}#now`);
		await page.locator(".battery-link").click();
		for (const key of ["leaveForTrain", "backAt", "trainHome"]) for (const code of [lang, other]) await expect(card).toContainText(t(`road.bus.${key}`, {}, code));
		await expect(card.locator('a[href="tel:600535353"]')).toBeVisible();
		await expect(card.locator('a[href="tel:8007245"]')).toHaveCount(0); // not the railway's number
		await expect(card).not.toContainText(/train|station|قطار|محطة/);
		await page.goto("about:blank");
		await page.goto(`/?demo=1&by=taxi&lang=${lang}#now`);
		await page.locator(".battery-link").click();
		await expect(card).toContainText(t("road.car.trainHome", {}, lang));
		await expect(card.locator("li")).toHaveCount(3); // head home, a taxi, the police
		await page.goto("about:blank");
		await page.goto(`/?demo=1&by=car&lang=${lang}#now`);
		await expect(page.locator(".now-links")).toBeVisible();
		await expect(page.locator(".battery-link")).toHaveCount(0);
	});
}
