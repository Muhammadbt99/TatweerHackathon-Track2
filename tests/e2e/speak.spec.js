// The board says a new group aloud (js/speak.js), also on the stage. A pretend voice writes down what it is told to say.
import { expect, test } from "@playwright/test";
import { SPEAK_WORDS } from "../../js/speak.js";
import { LANGS, horizontalOverflow, words } from "./helpers.js";
import { openBoard, tapFromAudience } from "./board-helpers.js";

const pretendVoices = (page, langs) => page.addInitScript((list) => {
	const said = [];
	Object.defineProperty(window, "speechSynthesis", { value: {
		said, getVoices: () => list.map((lang) => ({ lang, localService: true })), speak: (u) => { if (u.volume) said.push([u.text, u.lang]); setTimeout(() => u.onend?.(), 50); }, cancel() {}, addEventListener() {},
	} });
	window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
}, langs);
const said = (frame) => frame.evaluate(() => window.speechSynthesis.said);

for (const lang of LANGS) {
	const w = words(lang), people = lang === "en" ? /^3 people, around 3:\d\d$/ : /^3 .+، حوالي الساعة 3:\d\d$/;

	test(`${lang}: a new group is said after the ding, in the board's language, and the voice has its own button`, async ({ page, context }, info) => {
		test.slow(); // three pages, and a wait to hear nothing
		await pretendVoices(page, ["en-US", "ar-SA"]);
		await openBoard(page, lang, "speak");
		const voice = page.locator("#tools .voice"), sound = page.locator("#tools .sound");
		await expect(voice).toBeHidden(); // no sound before a tap, so nothing to turn off
		await sound.click();
		await expect(voice).toBeVisible();
		await expect(voice).toHaveAccessibleName(SPEAK_WORDS[lang].voice);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		await page.locator("#tools").scrollIntoViewIfNeeded();
		await page.screenshot({ path: info.outputPath(`tools-${lang}.png`) });
		await tapFromAudience(context, lang, "speak", 3);
		await expect.poll(() => said(page)).toEqual([[expect.stringMatching(people), lang === "en" ? "en-US" : "ar-SA"]]);
		await voice.click();
		await expect(voice).toHaveAttribute("aria-pressed", "false");
		await expect(sound).toHaveAttribute("aria-pressed", "true"); // the ding stays
		await tapFromAudience(context, lang, "speak", 2);
		await page.waitForTimeout(2500);
		expect(await said(page)).toHaveLength(1);
		await sound.click();
		await expect(voice).toBeHidden();
	});

	test(`${lang}: on the stage, a tap on the phone is enough for the board to speak`, async ({ page }) => {
		await pretendVoices(page, ["en-US", "ar-SA"]);
		await page.goto(`/stage.html?demo=1&lang=${lang}`);
		const phone = page.frameLocator("#phone");
		await phone.getByRole("button", { name: w("planIt") }).click();
		await phone.locator("[data-coming]").first().click();
		await phone.locator(".coming-sheet > .big").click();
		const board = page.frame({ url: /board\.html/ });
		await expect.poll(() => said(board)).toHaveLength(1);
		expect((await said(board))[0][0]).toMatch(lang === "en" ? /^4 people, around 3:/ : /^4 .+ حوالي الساعة 3:/);
		expect(await said(page), "once, not twice").toEqual([]);
	});
}

test("no voice for the language: only the ding, and no button for it", async ({ page, context }) => {
	await pretendVoices(page, ["en-US"]);
	await openBoard(page, "ar", "speak-none");
	await page.locator("#tools .sound").click();
	await tapFromAudience(context, "ar", "speak-none", 3);
	await expect(page.locator(".line:not(.blank)")).toHaveCount(1);
	await page.waitForTimeout(2500);
	expect(await said(page)).toEqual([]);
	await expect(page.locator("#tools .voice")).toBeHidden();
});
