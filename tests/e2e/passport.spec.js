// The Liwa passport: a wrong answer, all the stamps, the finished page, the class sheet and starting again.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, LANGS, settle, watchProblems, words } from "./helpers.js";

const { pages } = JSON.parse(readFileSync(new URL("../../data/passport.json", import.meta.url), "utf8"));

const clean = async (page) => {
	await settle(page);
	expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);
	const { scrollWidth, innerWidth } = await horizontalOverflow(page);
	expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
};

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: answer every page, keep the stamps, then start again`, async ({ page }) => {
		const problems = watchProblems(page);
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`/passport.html?lang=${lang}`);
		await expect(page.locator(".slot")).toHaveCount(pages.length);
		await clean(page);

		const wrong = page.locator(".choice").nth(pages[0].answer === 0 ? 1 : 0);
		await wrong.click();
		await expect(page.locator("#say")).toHaveText(say("passport.again"));
		await expect(wrong).toBeFocused();
		await expect(page.locator(".slot.done")).toHaveCount(0);

		for (const [i, p] of pages.entries()) {
			await expect(page.locator("#page h2")).toHaveText(p.title[lang]);
			await page.locator(".choice").nth(p.answer).click();
			await expect(page.locator("#say")).toHaveText(say("passport.right"));
			await expect(page.locator(".pass-stamp svg")).toBeVisible();
			await expect(page.locator(".slot.done")).toHaveCount(i + 1);
			await expect(page.locator("#next")).toBeFocused();
			await page.locator("#next").click();
		}
		await expect(page.locator("#award-title")).toBeFocused();
		await expect(page.locator("#award .stamp")).toHaveCount(pages.length);
		await clean(page);

		await page.reload();
		await expect(page.locator("#award")).toBeVisible();
		page.once("dialog", (d) => d.accept());
		await page.locator("#restart").click();
		await expect(page.locator("#award")).toBeHidden();
		await expect(page.locator(".slot.done")).toHaveCount(0);
		expect(problems).toEqual([]);
	});

	test(`${lang}: the class sheet fits one A4 page`, async ({ page, browserName }) => {
		await page.goto(`/passport.html?lang=${lang}`);
		await expect(page.locator("#sheet ol > li")).toHaveCount(pages.length);
		await expect(page.locator("#sheet")).toBeHidden();
		await page.emulateMedia({ media: "print" });
		await expect(page.locator("#sheet")).toBeVisible();
		await expect(page.locator("#page")).toBeHidden();
		if (browserName !== "chromium") return;
		const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
		expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
	});
}
