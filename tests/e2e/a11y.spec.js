// Accessibility checks with axe-core. Serious and critical problems fail the test.
//
// Problems we found in the app are listed in KNOWN. Each has its own test, marked fixme with the reason,
// so it stays in every report until someone fixes it. The screen checks leave out only those exact
// elements, so every other check still runs on the same screen.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, SCREENS, openApp, settle, words } from "./helpers.js";

const KNOWN = [
	{
		name: "the language button's name contains the words you see on it",
		rule: "label-content-name-mismatch",
		where: /^#lang$/,
		screen: "train",
		why: "#lang shows EN or عربي but is named English or العربية, so voice control cannot find it by what it says (js/app.js drawBar)",
	},
	{
		name: "closed places in the list are readable",
		rule: "color-contrast",
		where: /\.no\.pick/,
		screen: "list",
		why: "places that do not fit are drawn at 62% opacity, which is 4.35:1 where 4.5:1 is needed (css/day.css .pick.no strong). "
			+ "At phone sizes axe cannot measure these rows (it reports them as 'incomplete'), so this is only proven at 1280px.",
	},
];

async function openScreen(page, lang, screen) {
	await openApp(page, lang, screen === "list" ? "day" : screen);
	if (screen === "list") { // the "Add a place" list that slides up over My day
		await page.getByRole("button", { name: words(lang)("add") }).click();
		await expect(page.locator("#sheet")).toBeVisible();
		await settle(page);
	}
}

const isKnown = (violation, node) =>
	KNOWN.some((k) => k.rule === violation.id && k.where.test(node.target.join(" ")));

// What axe found that is serious or critical. `known` says whether to keep the problems listed in KNOWN.
async function seriousProblems(page, { known = false } = {}) {
	const { violations } = await new AxeBuilder({ page }).analyze();
	return violations
		.filter((v) => ["serious", "critical"].includes(v.impact))
		.map((v) => ({ ...v, nodes: v.nodes.filter((n) => known || !isKnown(v, n)) }))
		.filter((v) => v.nodes.length > 0);
}

const describeAll = (problems) =>
	problems.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `   ${n.target.join(" ")}`).join("\n")}`).join("\n");

for (const lang of LANGS) {
	for (const screen of [...SCREENS, "list"]) {
		test(`[${lang}] axe: ${screen === "list" ? "the list that slides up over My day" : `${screen} screen`}`, async ({ page }) => {
			await openScreen(page, lang, screen);
			expect(describeAll(await seriousProblems(page)), "serious or critical accessibility problems").toBe("");
		});
	}

	for (const known of KNOWN) {
		test(`[${lang}] axe: ${known.name}`, async ({ page }, info) => {
			test.skip(info.project.name !== "desktop-1280", "one size is enough to keep this on the list");
			test.fixme(true, known.why);
			await openScreen(page, lang, known.screen);
			expect(describeAll(await seriousProblems(page, { known: true })), "serious or critical accessibility problems").toBe("");
		});
	}
}
