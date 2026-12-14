// My day: the cost of the day, and a fort's history from the boards at the fort.
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-19T06:00:00Z"));
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
});

test("My day shows the cost of the day, train and taxis and tickets, and what it leaves out", async ({ page }) => {
	await page.goto("/?lang=en#train");
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	const cost = page.locator("details.cost");
	await expect(cost.locator("summary")).toContainText(/Cost of the day, 2 people: from Dh ⁦?\d+/);
	await cost.locator("summary").click();
	await expect(cost.locator("li").first()).toHaveText(/Train there and back: Dh ⁦?236⁩? \(from Dh ⁦?59⁩? each way, Comfort\)/);
	await expect(cost).toContainText("Food is not counted.");
});

test("a fort's history shows when you open it in your day", async ({ page }) => {
	await page.goto("/?lang=en#train");
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "09:20", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	const fort = page.locator(".ticket .stop.place").filter({ hasText: /Fort/ }).first();
	test.skip((await fort.count()) === 0, "no fort in this plan");
	await fort.locator("[data-opener]").click();
	await expect(fort.locator(".history")).toContainText(/History: .*(1915|1980s)/);
});
