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
});
