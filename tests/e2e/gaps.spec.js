// The gap map page (gaps.html), in English and Arabic, at every size in playwright.config.js.
// Its numbers are checked against the engine itself, run here on the same data, so nobody types them.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow, settle, watchProblems, words } from "./helpers.js";
import { readData } from "../../scripts/gaps.js";
import { gapMap } from "../../js/gaps.js";
import { clockText } from "../../js/time.js";

const data = readData();
const map = gapMap(data);

async function openGaps(page, lang) {
	await page.goto(`/gaps.html?lang=${lang}`);
	await expect(page.locator("html")).toHaveAttribute("lang", lang);
	await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
	await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
	await page.evaluate(() => document.fonts.ready);
	await settle(page);
}

for (const lang of LANGS) {
	test(`[${lang}] gap map: the top gap card shows the engine's own numbers`, async ({ page }) => {
		const problems = watchProblems(page);
		await openGaps(page, lang);
		const [top] = map.top;
		const card = page.locator("#cards .card").first();
		await expect(card).toBeVisible();
		await expect(card.locator(".card-hours")).toContainText(`${clockText(top.start)}–${clockText(top.end)}`);
		await expect(card.locator(".card-fits strong")).toHaveText(String(top.windows));
		await expect(card).toContainText(words(lang)("gaps.noPeople"));
		await expect(page.locator("#cards .card")).toHaveCount(Math.min(5, map.top.length));
		await expect(page.locator(".area")).toHaveCount(map.areas.length);
		// a strip that is dead only because of an unchecked place says so, in words and not only by hatching
		const unsure = map.gaps.some((g) => g.dependsOnUnchecked);
		const hatched = await page.locator(".strip", { has: page.locator(".cell.unsure") }).all();
		expect(hatched.length > 0).toBe(unsure);
		const unchecked = [...new Set(map.gaps.filter((g) => g.dependsOnUnchecked).flatMap((g) => g.maybe))];
		const names = unchecked.map((id) => data.places.find((p) => p.id === id).name[lang]);
		for (const strip of hatched) for (const name of names) expect(await strip.getAttribute("aria-label")).toContain(name);
		expect(problems).toEqual([]);
	});

	test(`[${lang}] gap map: nothing sticks out sideways`, async ({ page }) => {
		await openGaps(page, lang);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
	});

	test(`[${lang}] gap map: axe finds no accessibility problems`, async ({ page }) => {
		await openGaps(page, lang);
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `   ${n.target.join(" ")}`).join("\n")}`).join("\n")).toBe("");
	});

	test(`[${lang}] gap map: the language button switches language`, async ({ page }, info) => {
		test.skip(info.project.name !== "phone-320", "one size is enough");
		await openGaps(page, lang);
		const other = lang === "en" ? "ar" : "en";
		await page.locator("#lang").click();
		await expect(page.locator("html")).toHaveAttribute("lang", other);
		await expect(page.locator("h1")).toHaveText(words(other)("gaps.title"));
		await expect(page.locator("#cards .card")).toHaveCount(Math.min(5, map.top.length));
	});
}
