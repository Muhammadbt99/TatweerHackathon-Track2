import { test, expect } from "@playwright/test";

// A place that said yes must offer our main idea on its own card, even in the hours when it is closed.
test("Sables Cafe's card leads to the words that tell them you're coming", async ({ page }) => {
	await page.goto("/food.html?lang=en");
	const card = page.locator('[data-joined="sables-cafe-liwa"]');
	await expect(card.locator(".food-go a").first()).toHaveText("Tell them");
	await card.getByRole("link", { name: "Tell them: Sables Cafe Liwa" }).click();
	await expect(page).toHaveURL(/car\.html/);
	await expect(page.locator("main")).toContainText("We are coming to Sables Cafe Liwa");
	await expect(page.getByRole("link", { name: "Copy and open Instagram" })).toBeVisible();
});

test("the example card in the demo sends nobody to a real cafe", async ({ page }) => {
	await page.goto("/food.html?demo=1&lang=en");
	await expect(page.locator(".food-card").first()).toBeVisible();
	await expect(page.locator('.food-go a[href*="car.html"]')).toHaveCount(0);
});
