// A group that looks made up: the owner takes it off, and every number follows. And they can put it back.
import { expect, test } from "@playwright/test";
import { peopleText, t } from "../../js/words.js";
import { LANGS } from "./helpers.js";
import { openBoard, seriousProblems, tapFromAudience } from "./board-helpers.js";

for (const lang of LANGS) {
	test(`${lang}: a group the owner doesn't count leaves the board, the total and the train`, async ({ page, context }) => {
		await openBoard(page, lang, "skip");
		await tapFromAudience(context, lang, "skip", 4);
		const owner = page.locator("#owner"), line = page.locator(".line:not(.blank)");
		await expect(line).toHaveCount(1);
		await expect(owner).toContainText(t("owner.waiting", { people: peopleText(4, lang) }, lang));
		await page.waitForTimeout(800); // the line ignores a tap just after it changed
		await line.scrollIntoViewIfNeeded();
		await page.screenshot({ path: `test-results/skip-${lang}.png` });
		const fits = () => page.evaluate(() => { const l = document.querySelector('.line:not(.blank)').getBoundingClientRect(); return [...document.querySelectorAll('.line:not(.blank) :is(.skip, .mark, .when)')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= l.left - 1 && r.right <= l.right + 1 && e.scrollWidth <= e.clientWidth + 1; }); });
		expect(await fits()).toBe(true);
		expect(await seriousProblems(page)).toBe("");
		await page.locator(".skip:visible").click();
		await expect(line).toHaveCount(0);
		await expect(owner.locator(".totals")).not.toContainText(peopleText(4, lang));
		await expect(owner.locator(".trains .next")).toContainText(t("owner.noTaps", {}, lang));
		await owner.locator(".count-again").click();
		await expect(line).toHaveCount(1);
		await expect(owner.locator(".totals")).toContainText(peopleText(4, lang));
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}
