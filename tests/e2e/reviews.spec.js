// Cafe reviews: the cafe marks a guest as here, the guest's phone asks how it was, and the review is taps only.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { words } from "./helpers.js";

for (const lang of ["en", "ar"]) {
	const w = words(lang);
	test(`a guest the cafe marked as here says how it was (${lang})`, async ({ page }, info) => {
		await page.goto(`/stage.html?demo=1&lang=${lang}`);
		const phone = page.frameLocator("#phone"), cafe = page.frameLocator("#cafe"), wide = page.viewportSize().width >= 900;
		await phone.getByRole("button", { name: w("planIt") }).click();
		await expect(phone.locator(".stop.place .review-line").first()).toContainText(w("review.example"));
		await phone.locator("[data-coming]").first().click();
		await expect(phone.locator(".review")).toHaveCount(0); // nobody reviews before they go
		await phone.locator(".coming-sheet > .big").click();
		if (!wide) await page.locator("#show-cafe").click();
		await page.locator("#guide-ready").click();
		await page.locator("#guide-skip").click();
		const mark = cafe.locator("#lines .line:not(.blank) .mark").first();
		await expect(mark).toContainText(w("board.theyCame"));
		await page.waitForTimeout(800); // the line itself has just arrived
		await mark.click();
		await expect(mark).toContainText(w("board.undo"));
		if (!wide) await page.locator("#show-phone").click();

		const card = phone.locator(".coming-sheet .review"); // the sheet is still open: it asks there
		await expect(card.locator("h3")).toHaveText(t("review.ask", { place: lang === "ar" ? "مقهى رمال" : "Rimal Cafe" }, lang));
		await expect(card.locator(".review-more")).toBeHidden();
		await card.getByRole("button", { name: w("review.good"), exact: true }).click();
		await expect(card.locator(".review-what")).toHaveText(w("review.askGood"));
		await card.getByRole("button", { name: w("review.what.food") }).click();
		await expect(card.getByRole("button", { name: w("review.what.food") })).toHaveAttribute("aria-pressed", "true");
		await card.scrollIntoViewIfNeeded();
		await page.screenshot({ path: info.outputPath(`review-${lang}.png`) });
		expect((await new AxeBuilder({ page }).include(["#phone", ".coming-sheet .review"]).analyze()).violations).toEqual([]);
		await card.getByRole("button", { name: w("review.send") }).click();
		await expect(phone.locator(".review-thanks")).toHaveText(w("review.thanks"));
		await expect(phone.locator(".review-choices")).toHaveCount(0);
	});
}

test("the cafe's own screen shows its reviews, and says they are an example", async ({ page }) => {
	const w = words("en");
	await page.goto("/board.html?demo=1&look=owner&lang=en");
	await page.locator("#more-word").click();
	await expect(page.locator(".board-reviews")).toContainText("11 of 12 guests liked it. Best: Food and drink, Welcome. Could be better: Finding it.");
	await expect(page.locator(".board-reviews")).toContainText(w("review.example"));
});
