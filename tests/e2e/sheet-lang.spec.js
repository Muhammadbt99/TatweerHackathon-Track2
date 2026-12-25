// An open sheet follows a language change from the page around it (the stage's EN/AR button).
import { expect, test } from "@playwright/test";

test("an open sheet is written again in the new language", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop-1280", "the stage is for a wide screen");
	await page.goto("/stage.html?demo=1&lang=en");
	const phone = page.frameLocator("#phone");
	await phone.getByRole("button", { name: "Plan my day" }).click();
	await phone.locator("[data-coming]").first().click();
	const send = phone.locator("#sheet[open] .coming-sheet > button.big");
	await expect(send).toHaveText(/Confirm I’m coming/);
	await page.locator("#lang").click();
	await expect(phone.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(send).toHaveText(/أكّد أنني قادم/);
});
