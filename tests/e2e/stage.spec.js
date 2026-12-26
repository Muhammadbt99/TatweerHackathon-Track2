// The stage's guide: it says what to tap next, then what the cafe sees, and brings that part of the board into view.
import { expect, test } from "@playwright/test";
import { peopleText, setLanguage, t } from "../../js/words.js";
import { exampleCafe } from "../../js/example.js";
import { seriousProblems } from "./board-helpers.js";
import { LANGS, horizontalOverflow, watchProblems, words } from "./helpers.js";

// The words are shared by every test that runs after these in the same worker: always leave them in English.
test.afterEach(() => setLanguage("en"));

// Is it on screen, inside its frame's own window?
const inFrame = (locator) => locator.evaluate((e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; });

// no forecast needed here, and a request cut off by "Start again" is not a problem
test.beforeEach(({ page }) => page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} })));

for (const [width, height] of [[1280, 720], [1280, 800], [1366, 768], [1920, 1080]])
	test(`at ${width}x${height} "15:30 train, 4 people" is in view after Send`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto("/stage.html?demo=1&lang=en");
		const phone = page.frameLocator("#phone"), row = page.frameLocator("#cafe").locator("#owner-sum .trains li").first();
		await phone.getByRole("button", { name: t("planIt", {}, "en") }).click();
		await phone.locator("[data-coming]").first().click();
		await phone.locator(".coming-sheet > .big").click();
		await expect(row).toContainText("4 people");
		await expect.poll(() => inFrame(row)).toBe(true);
	});

for (const lang of LANGS) {
	test(`${lang}: the guide leads from the plan to the cafe's board, and starts again`, async ({ page }) => {
		const w = words(lang), problems = watchProblems(page), wide = page.viewportSize().width >= 900;
		const place = exampleCafe.name[lang], say = (key, button) => t(`guide.${key}`, { button: w(button), place }, lang);
		await page.goto(`/stage.html?demo=1&lang=${lang}`);
		const phone = page.frameLocator("#phone"), cafe = page.frameLocator("#cafe"), text = page.locator("#guide-text");
		await expect(text).toHaveText(say("plan", "planIt"));
		await expect(page.locator("#guide-step")).toHaveText(t("guide.step", { n: 1 }, lang));
		await phone.getByRole("button", { name: w("planIt") }).click();
		await expect(text).toHaveText(say("coming", "imComing"));
		await phone.locator("[data-coming]").first().click();
		await expect(text).toHaveText(say("send", "send"));
		await phone.locator(".coming-sheet > .big").click();
		const done = t("guide.done", { people: peopleText(4, lang), time: "\u206615:30\u2069" }, lang);
		await expect(text).toHaveText(done);
		expect(await page.locator("#handset").evaluate((e) => e.scrollLeft), "the phone stays in its case").toBe(0);
		const look = page.locator("#guide-look");
		if (wide) await expect(look).toBeHidden();
		else {
			const box = await look.boundingBox();
			expect(box.height).toBeGreaterThanOrEqual(44);
			await look.click();
			await expect(page.locator("#show-cafe")).toBeFocused();
		}
		await expect.poll(() => inFrame(cafe.locator("#owner-sum .trains li").first())).toBe(true);
		await expect(cafe.locator("#score")).toBeHidden(); // no made-up results of past days beside a real-looking board
		// the cafe answers the train, and the visitor's phone says so
		const ready = page.locator("#guide-ready");
		expect((await ready.boundingBox()).height).toBeGreaterThanOrEqual(44);
		await ready.click();
		await expect(text).toHaveText(t("guide.told", { time: "\u206615:30\u2069" }, lang));
		await expect(phone.locator(".coming-sheet .stamp")).toHaveText(w("cafeReady"));
		await expect(phone.locator(".coming-sheet .stamp")).toBeInViewport();
		// their train gets in, they walk in, and the cafe says so in one tap
		await expect(cafe.locator(".ready.on")).toHaveCount(1);
		const time = cafe.locator("#lines .line:not(.blank) .sr").first();
		await expect(time).toContainText("15:30");
		const skip = page.locator("#guide-skip");
		expect((await skip.boundingBox()).height).toBeGreaterThanOrEqual(44);
		await skip.click();
		await expect(skip).toBeHidden();
		await expect(text).toHaveText(t("guide.in", { time: "\u206615:30\u2069", button: w("board.theyCame") }, lang));
		const mark = cafe.locator("#lines .line:not(.blank) .mark");
		await expect(mark).toBeFocused();
		await expect(mark).toHaveAttribute("aria-disabled", "false");
		await mark.dblclick(); // a double tap counts once
		await expect(text).toHaveText(w("guide.came"));
		await expect(cafe.locator(".totals .stat").nth(1)).toContainText(peopleText(4, lang)); // arrived
		if (!wide) { await look.click(); await expect(page.locator("#show-phone")).toBeFocused(); }
		await expect(phone.locator(".coming-sheet .stamp")).toHaveText(w("hereNow"));
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		await page.locator("#again").click();
		await expect(text).toHaveText(say("plan", "planIt"));
		await expect(cafe.locator("#lines .line:not(.blank)")).toHaveCount(0);
		expect(problems.filter((p) => !p.includes("ERR_ABORTED"))).toEqual([]);
	});
}

test("a cancelled visit leaves the guide too, and it follows the language", async ({ page }) => {
	await page.goto("/stage.html?demo=1&lang=en");
	const phone = page.frameLocator("#phone"), text = page.locator("#guide-text");
	await phone.getByRole("button", { name: "Plan my day" }).click();
	await phone.locator("[data-coming]").first().click();
	await phone.locator(".coming-sheet > .big").click();
	await expect(text).toContainText("4 people");
	await page.locator("#lang").click();
	setLanguage("ar");
	await expect(text).toContainText(peopleText(4));
	expect(await seriousProblems(page)).toBe("");
	await phone.locator(".coming-sheet .link").click();
	await expect(text).toHaveText(t("guide.gone", {}, "ar"));
});
