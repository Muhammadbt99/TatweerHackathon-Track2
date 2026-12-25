// Somebody already in Liwa in the afternoon: today's trains in have come, and a plan must not start in the past.
import { expect, test } from "@playwright/test";

test.use({ hasTouch: true });
const monday = (hour) => new Date(`2026-12-28T${hour}:00+04:00`); // a day that ends at the festival
const at = (hour) => new Date(`2026-12-26T${hour}:00+04:00`);
test.beforeEach(({ page }) => page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} })));
const times = (page) => page.locator(".times .chips");

test("at 16:30 with the 15:30 train: one tap plans from now, and no advice names a train that has gone", async ({ page }) => {
	await page.clock.install({ time: at("16:30") });
	await page.goto("/?lang=en#train");
	await expect(page.locator(".notice.here")).toHaveCount(0);
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await expect(page.locator(".notice.here")).toContainText("Already in Liwa?");
	await page.getByRole("button", { name: "Plan from now" }).click();
	await expect(page.locator("#time-arrive")).toHaveValue("16:35");
	await expect(page.locator(".notice.here")).toHaveCount(0);
	await expect(page.locator("#note-arrive")).toHaveText("");
	await times(page).nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	const text = await page.locator(".day").innerText();
	expect(text).not.toContain("15:30");
	for (const [clock] of text.matchAll(/\b1[0-6]:\d\d\b/g)) expect(clock >= "16:35", clock).toBe(true);
	await page.clock.runFor(600);
	await page.getByRole("button", { name: "Start my day" }).click();
	await expect(page.locator(".now-words")).not.toContainText("Leave now");
});

test("the button is there in Arabic too, and never for a later day or a train still to come", async ({ page }) => {
	await page.clock.install({ time: at("16:30") });
	await page.goto("/?lang=ar#train");
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await expect(page.locator(".notice.here button")).toHaveText("ابدأ الخطة من الآن");
	await times(page).nth(0).getByRole("button", { name: "16:45", exact: true }).click();
	await expect(page.locator(".notice.here")).toHaveCount(0);
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await page.locator(".day-pick").click();
	await page.locator('[data-day="2026-12-27"]').click();
	await expect(page.locator(".notice.here")).toHaveCount(0);
});

test("a time typed without its colon does not eat the next tap", async ({ page }) => {
	await page.clock.install({ time: at("16:30") });
	await page.goto("/?lang=en#train");
	await page.locator("#time-arrive").pressSequentially("1635");
	await times(page).nth(1).getByRole("button", { name: "21:20", exact: true }).tap();
	await expect(page.locator("#time-depart")).toHaveValue("21:20");
});

test("“We’ve left” half an hour late: a shorter festival, not a lost one", async ({ page }) => {
	await page.clock.install({ time: monday("15:35") });
	await page.goto("/?lang=en#train");
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await times(page).nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	await page.clock.runFor(600);
	await page.getByRole("button", { name: "Start my day" }).click();
	await page.clock.setSystemTime(monday("17:00"));
	await page.reload();
	await page.getByRole("button", { name: "We’ve left" }).click();
	await expect(page.locator("#main .now")).toContainText("Liwa Village");
	await expect(page.locator("#main .now")).toContainText("20:11"); // when to leave it for the train
	await expect(page.locator(".toast")).not.toContainText("Took out");
});

test("“Plan from now” survives closing the app, and never keeps a train home that has gone", async ({ page }) => {
	await page.clock.install({ time: at("17:32") });
	await page.goto("/?lang=en#train");
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await times(page).nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan from now" }).click();
	await expect(page.locator("#time-arrive")).toHaveValue("17:35");
	await page.reload();
	await expect(page.locator("#time-arrive")).toHaveValue("17:35");
	await expect(page.locator("#time-depart")).toHaveValue("21:20");
	await page.clock.setSystemTime(at("19:30"));
	await times(page).nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await times(page).nth(1).getByRole("button", { name: "19:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan from now" }).click();
	await expect(page.locator("#time-arrive")).toHaveValue("19:35");
	await expect(page.locator("#time-depart")).toHaveValue("");
});
