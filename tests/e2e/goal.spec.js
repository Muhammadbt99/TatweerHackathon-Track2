// A cafe's own link: the owner copies it, a visitor opens it, and the day is planned around that cafe.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { horizontalOverflow } from "./helpers.js";

const NAME = { en: "Almaha Cafe", ar: "مقهى المها" };
test.beforeEach(async ({ page }) => {
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} }));
	await page.clock.install({ time: new Date("2026-12-26T06:00:00Z") });
});
const byTrain = page => page.locator('.ask-way [data-way="train"]').click(); // "How are you coming?" comes first
const pickTrains = async (page, arrive, depart) => {
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: arrive, exact: true }).click();
	await chips.nth(1).getByRole("button", { name: depart, exact: true }).click();
};

for (const lang of ["en", "ar"]) {
	const w = (key, values = {}) => t(key, values, lang);
	test(`[${lang}] a visitor opens the cafe's link and gets a day with that cafe in it`, async ({ page }) => {
		await page.goto(`/?go=almaha-cafe&lang=${lang}`);
		await expect(page.locator(".goal")).toContainText(w("goal.going", { place: NAME[lang] }));
		expect(new URL(page.url()).searchParams.has("go")).toBe(false);
		await byTrain(page);
		await expect(page.locator(".goal")).toContainText(w("goal.going", { place: NAME[lang] }));
		await pickTrains(page, "15:30", "21:20");
		const { innerWidth, scrollWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect((await new AxeBuilder({ page }).include(".goal").analyze()).violations).toEqual([]);
		await page.getByRole("button", { name: w("planIt"), exact: true }).click();
		await expect(page.locator(".route")).toContainText(NAME[lang]);
		await page.reload();
		await expect(page.locator(".route")).toContainText(NAME[lang]);
	});
	test(`[${lang}] the owner gets a post in both languages with the link`, async ({ page }) => {
		await page.goto(`/business.html?lang=${lang}`);
		await page.locator("#own summary").click();
		await page.locator("#own-place").selectOption("almaha-cafe");
		const post = page.locator(".own-post");
		await expect(post).toContainText(NAME.en);
		await expect(post).toContainText(NAME.ar);
		await expect(post).toContainText("/?go=almaha-cafe");
		expect((await new AxeBuilder({ page }).include("#own").analyze()).violations).toEqual([]);
		const { innerWidth, scrollWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
	});
}

test("the visitor can drop the place, and an unknown link opens the app as usual", async ({ page }) => {
	await page.goto("/?go=almaha-cafe&lang=en");
	await byTrain(page);
	await page.getByRole("button", { name: t("goal.drop", { place: NAME.en }) }).click();
	await expect(page.locator(".goal")).toHaveCount(0);
	await page.reload();
	await expect(page.locator(".times")).toBeVisible();
	await expect(page.locator(".goal")).toHaveCount(0);
	await page.goto("/?go=no-such-place&lang=en");
	await expect(page.locator(".goal")).toHaveCount(0);
	await expect(page.locator("#main")).not.toBeEmpty();
});

test("a cafe taken out of the day stays out, another station leaves it alone, and an old trip does not block a new link", async ({ page }) => {
	await page.goto("/?go=almaha-cafe&lang=en");
	await byTrain(page);
	await pickTrains(page, "15:30", "21:20");
	await page.getByRole("button", { name: t("planIt"), exact: true }).click();
	await expect(page.locator(".route")).toContainText(NAME.en);
	await page.goto("/#train");
	await page.getByRole("button", { name: t("goal.drop", { place: NAME.en }) }).click();
	await page.getByRole("button", { name: t("planIt"), exact: true }).click();
	await expect(page.locator(".route")).not.toContainText(NAME.en);

	await page.goto("/?go=latte-cafe&lang=en");
	await expect(page.locator(".goal")).toContainText("Latte Cafe");
	await page.locator(".where select").first().selectOption("liwa");
	await expect(page.locator(".goal")).toHaveCount(0);
	await pickTrains(page, "15:30", "21:20");
	await page.getByRole("button", { name: t("planIt"), exact: true }).click();
	await expect(page.locator(".route")).not.toContainText("Latte Cafe");
	await page.waitForTimeout(500); // the app ignores the second half of a double tap
	await page.getByRole("button", { name: t("start"), exact: true }).click();
	await page.clock.setSystemTime(new Date("2026-12-29T06:00:00Z"));
	await page.goto("/?go=almaha-cafe&lang=en");
	await expect(page.locator(".goal")).toContainText(NAME.en);
});

test("a cafe's own link puts no other cafe before it, and counts it as a local business", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-26T06:00:00Z"));
	await page.goto("/?go=sables-cafe-liwa&lang=en#train");
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "19:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	await expect(page.locator(".ticket")).toContainText("Sables Cafe Liwa");
	await expect(page.locator(".ticket")).not.toContainText("Almaha Cafe");
	await expect(page.locator(".helps")).toContainText(/Local businesses in your day: [1-9]/);
	await expect(page.locator(".toast")).not.toContainText("took out");
});
