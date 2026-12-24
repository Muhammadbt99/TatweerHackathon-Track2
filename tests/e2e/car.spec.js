import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const errors = new WeakMap();
test.beforeEach(({ page }) => { errors.set(page, []); page.on("pageerror", (e) => errors.get(page).push(e.message)); });
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

for (const lang of ["en", "ar"]) {
	test(`somebody who drives tells the cafe, and its board says by car (${lang})`, async ({ page, context }) => {
		const q = `demo=1&room=car${lang}&lang=${lang}`, byCar = lang === "en" ? "By car" : "بالسيارة";
		const board = await context.newPage();
		await board.goto(`/board.html?${q}`);
		await page.goto(`/?${q}#home`);
		await page.locator(".door-car").click();
		await expect(page).toHaveURL(/car\.html/);
		await page.goto(`/car.html?${q}`);
		await page.locator('[data-key="people"]').selectOption("5");
		expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
		await page.locator(".join-send").click();
		await expect(page.locator(".join-card")).toContainText(byCar);
		await expect(page.locator(".stamp")).toBeVisible();
		await expect(board.locator("#owner-sum .trains li").filter({ hasText: byCar })).toContainText("5");
		await expect(board.locator("#lines .line:not(.blank)").first()).toContainText(byCar);
		await board.locator("#owner-sum .trains li").filter({ hasText: byCar }).locator(".ready").click();
		await expect(page.locator(".stamp")).toHaveText(lang === "en" ? "They’re ready for you" : "هم جاهزون لاستقبالك");
		await page.locator(".link.wide").click();
		await expect(board.locator("#lines .line:not(.blank)")).toHaveCount(0);
	});
}

test("with no cafe joined it says so, and points to food and the example", async ({ page }) => {
	await page.route("**/api/boards", (r) => r.fulfill({ json: { ok: true, boards: [] } }));
	await page.goto("/car.html?lang=en");
	await expect(page.locator("#body")).toContainText("No cafe has joined yet.");
	await page.getByRole("link", { name: "Try it with an example cafe" }).click();
	await expect(page.locator(".join-send")).toBeVisible();
	await expect(page.locator("#body")).not.toContainText("More than 12");
	await page.locator('[data-key="people"]').selectOption("12");
	await expect(page.locator("#body")).toContainText("More than 12 of you? Call the cafe first.");
});

test("closed today, said on the board, reaches a driver before they send", async ({ page, context }) => {
	const q = "demo=1&room=carshut&lang=en", board = await context.newPage();
	await board.goto(`/board.html?${q}`);
	await page.goto(`/car.html?${q}`);
	await expect(page.locator(".join-send")).toBeEnabled();
	await board.locator("summary").filter({ hasText: "Tell visitors about today" }).click();
	await board.getByRole("button", { name: "Closed", exact: false }).first().click();
	await expect(page.locator(".join-send")).toBeDisabled();
	await expect(page.locator("#body")).toContainText("is closed then");
	// open again, a visit is sent, then the cafe fills up: the driver hears it before setting off
	await board.locator('.say[data-status="open"]').click();
	await page.locator(".join-send").click();
	await expect(page.locator(".join-card")).toBeVisible();
	await board.locator('.say[data-status="busy"]').click();
	await expect(page.locator(".join-problem")).toContainText("busy");
});

test("no answer from our server is not called no cafe", async ({ page }) => {
	await page.route("**/api/boards", (r) => r.abort());
	await page.goto("/car.html?lang=en");
	await expect(page.locator('#body [role="alert"]')).toBeVisible();
	await expect(page.locator("#body")).not.toContainText("No cafe has joined yet.");
});

test("once they came: a review, and another cafe", async ({ page, context }) => {
	const q = "demo=1&room=carcame&lang=en", board = await context.newPage();
	await board.goto(`/board.html?${q}`);
	await page.goto(`/car.html?${q}`);
	await page.locator('[data-key="at"]').selectOption({ index: 0 }); // the next quarter hour
	await page.locator(".join-send").click();
	await expect(page.locator(".stamp")).toBeVisible();
	await board.waitForTimeout(800); // a line that has just changed takes no taps for a moment
	await board.locator("#lines .mark").first().click();
	await expect(page.locator(".review")).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	await page.getByRole("button", { name: "Tell another cafe" }).click();
	await expect(page.locator(".join-send")).toBeVisible();
});
