// Taxis and phone numbers: a price from the published fares, the minutes with traffic, and every number to call.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: the price to the dune, there and back, for two cars, and the numbers to call`, async ({ page }) => {
		await page.goto(`/taxi.html?lang=${lang}&at=960`);
		const price = page.locator("#price");
		await expect(price.locator(".taxi-dh")).toHaveText(t("taxi.price", { low: 50, high: 65 }, lang));
		await expect(price).toContainText(t("taxi.both", { low: 100, high: 130 }, lang));
		await expect(price).toContainText(t("taxi.time", { clear: 32, slow: 40 }, lang));
		await expect(price.locator(".taxi-call")).toHaveAttribute("href", "tel:600535353");
		await expect(price.locator("a.taxi-map")).toHaveAttribute("href", /google\.com\/maps\/dir\/.*origin=23\..*destination=22\./);
		await page.selectOption("#people", "5");
		await expect(price).toContainText(t("taxi.cars2", {}, lang));
		await expect(price.locator(".taxi-dh")).toHaveText(t("taxi.price", { low: 100, high: 130 }, lang));
		await page.selectOption("#to", "liwa"); // the same place twice: they swap
		await expect(page.locator("#from")).toHaveValue("tal-moreeb");
		for (const number of ["999", "998", "997", "600535353", "+97124186000", "800850", "8007245", "+97128820300"]) await expect(page.locator(`#numbers a[href="tel:${number}"]`)).toHaveCount(1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("Show the driver: the place in both languages with a map to scan, and Close gives the page back", async ({ page }) => {
	await page.goto("/taxi.html?lang=en&to=liwa-hotel");
	await page.getByRole("button", { name: "Show the driver" }).click();
	const card = page.getByRole("dialog");
	await expect(card).toContainText("فندق ليوا");
	await expect(card).toContainText("Liwa Hotel");
	await expect(card.getByRole("img", { name: "Scan for the map" })).toBeInViewport({ ratio: 1 });
	expect(await card.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
	await card.getByRole("button", { name: "Close" }).click();
	await expect(card).toBeHidden();
	await page.selectOption("#to", "liwa");
	await page.getByRole("button", { name: "Show the driver" }).click();
	await expect(card).toContainText("Liwa Station");
	await expect(card).toContainText("محطة ليوا");
});

test("the old drivers' page leads here, and Get a ride opens it with the trip in it", async ({ page }) => {
	await page.goto("/drivers.html?lang=en");
	await expect(page).toHaveURL(/taxi\.html\?lang=en/);
	await page.goto("/?demo=1&lang=en#day");
	await page.locator("#main .actions .side").first().click();
	await page.locator("#sheet a[href^='taxi.html']").click();
	await expect(page.locator("#from")).toHaveValue("liwa");
	await expect(page.locator(".taxi-dh")).toContainText("Dh");
});
