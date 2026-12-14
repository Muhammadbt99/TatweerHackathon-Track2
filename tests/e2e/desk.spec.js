// On a wide screen (900 px and up) the app is a desktop web app (css/desk.css): a top bar with the name, the
// steps as tabs and the language, a slim illustrated band, and each screen laid out in columns. No phone frame.
// On a phone nothing of this shows.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, SCREENS, chooseTrain, openApp, settle, waitForScreen, walkToNow, watchProblems, words } from "./helpers.js";

// These set their own window sizes, so one project is enough.
const once = (info) => test.skip(info.project.name !== "desktop-1280", "sets its own window sizes");

const inside = (inner, outer) =>
	inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
const rect = (page, selector) => page.locator(selector).first().evaluate((e) => e.getBoundingClientRect().toJSON());

async function open(page, lang, screen) {
	if (screen === "now") await walkToNow(page, lang);
	else await openApp(page, lang, screen);
}

// What must be on the first screen, with no scrolling: each screen's main action (on My day, the last of its buttons)
const MAIN = { home: "#main .door.visit", train: "#main form.tray .stick button.big", day: "#main .actions .print-it", now: "#main .now .board .flaps" };
const SIZES = [[1280, 800], [1440, 900], [1920, 1080]];

for (const lang of LANGS) {
	test.describe(`[${lang}] the desktop app`, () => {
		test("every screen uses the width, with no phone frame and no sideways scrolling, and its main action in sight", async ({ page }, info) => {
			once(info);
			test.setTimeout(150_000);
			const w = words(lang);
			const problems = watchProblems(page);
			for (const [width, height] of [...SIZES, [960, 700]]) {
				await page.setViewportSize({ width, height });
				for (const screen of SCREENS) {
					await open(page, lang, screen);
					const at = `${width}x${height} ${screen}`;
					const view = { left: 0, top: 0, right: width, bottom: height };
					// no phone: the box around the app has no look, and there is no status bar
					expect(await page.locator("#phone").evaluate((e) => getComputedStyle(e).display), at).toBe("contents");
					// the top bar: the name, the steps and the language, across the top
					const bar = await rect(page, ".bar");
					expect(bar.top, `${at}: the bar is at the top`).toBeLessThanOrEqual(30);
					expect(bar.width, `${at}: the bar spans the window`).toBeGreaterThanOrEqual(width - 1);
					for (const part of [".app-brand", "#nav", "#lang"]) expect(inside(await rect(page, part), bar), `${at}: ${part} is in the bar`).toBe(true);
					await expect(page.locator(".app-brand")).toHaveText(w("appName"));
					// the content uses the width: about 1280 px, or the window less its gutters
					const main = await rect(page, "#main");
					expect(main.width, `${at}: the content is ${main.width}px wide`).toBeGreaterThanOrEqual(Math.min(1280, width - 2 * 64) - 1);
					expect(main.left + main.right, `${at}: the content is in the middle`).toBeCloseTo(width, -1);
					// the main action, whole, on the first screen
					const action = await rect(page, MAIN[screen]);
					expect(inside(action, view), `${at}: ${MAIN[screen]} ${JSON.stringify(action)} needs scrolling`).toBe(true);
					// targets stay at least 44 px
					for (const button of await page.locator("#nav button, #lang").all()) {
						const box = await button.boundingBox();
						expect(box.height, `${at}: ${await button.textContent()} is too small to press`).toBeGreaterThanOrEqual(44);
					}
					const scrollWidth = await page.evaluate(() => document.scrollingElement.scrollWidth);
					expect(scrollWidth, `${at}: the page scrolls sideways`).toBeLessThanOrEqual(width);
				}
			}
			expect(problems).toEqual([]);
		});

		test("the screens are laid out in columns: the side card on My train and My day, the board beside Now", async ({ page }, info) => {
			once(info);
			test.setTimeout(60_000);
			await page.setViewportSize({ width: 1440, height: 900 });
			const beside = (a, b) => (lang === "ar" ? a.right <= b.left + 1 : a.left >= b.right - 1);
			await open(page, lang, "home");
			const doors = await page.locator("#main .door").evaluateAll((all) => all.map((d) => d.getBoundingClientRect().top));
			expect(new Set(doors.map(Math.round)).size, "the three doors are in one row").toBe(1);
			await open(page, lang, "train");
			expect(beside(await rect(page, ".stick"), await rect(page, ".times")), "the trip card is beside the times").toBe(true);
			await expect(page.locator(".trip-sum")).toBeVisible();
			await open(page, lang, "day");
			expect(beside(await rect(page, ".day > .stub"), await rect(page, ".day > .ticket")), "the summary is beside the day").toBe(true);
			expect(beside(await rect(page, ".day > .actions"), await rect(page, ".day > .ticket")), "the buttons are beside the day").toBe(true);
			await expect(page.locator(".add-list")).toBeVisible();
			await expect(page.locator(".day > .actions").getByRole("button", { name: words(lang)("printPlan") })).toBeVisible();
			await open(page, lang, "now");
			expect(beside(await rect(page, ".now > .board"), await rect(page, ".now-words")), "the board is beside the words").toBe(true);
		});

		test("a place from the list beside My day goes into the day at one press", async ({ page }, info) => {
			once(info);
			await page.setViewportSize({ width: 1440, height: 900 });
			await open(page, lang, "day");
			const stops = await page.locator(".ticket .stop").count();
			const pick = page.locator(".add-list button.pick").first();
			test.skip(!(await pick.count()), "nothing else fits in the example day");
			await pick.click();
			await expect(page.locator(".ticket .stop")).not.toHaveCount(stops);
		});

		test("the QR code at the foot opens this screen in this language on a phone", async ({ page }, info) => {
			once(info);
			await open(page, lang, "day");
			const foot = page.locator("#desk");
			await expect(foot.getByRole("img", { name: words(lang)("desk.code") })).toBeAttached();
			// on localhost the code points at the live site
			await expect(foot.locator(".desk-url")).toHaveText("track2.technebula.org");
			await expect(page.locator('a[href*="demo/"]')).toHaveCount(0); // the demo is not linked from the app
		});

		test("the sheet and the toast open in the middle of the window", async ({ page }, info) => {
			once(info);
			for (const [width, height] of [[1280, 800], [1920, 1080]]) {
				await page.setViewportSize({ width, height });
				await open(page, lang, "home");
				const view = { left: 0, top: 0, right: width, bottom: height };
				await page.getByRole("button", { name: words(lang)("sources") }).click();
				await expect(page.locator("#sheet")).toBeVisible();
				await settle(page);
				const sheet = await rect(page, "#sheet");
				expect(inside(sheet, view), `${width}: the sheet leaves the window`).toBe(true);
				expect(Math.abs(sheet.left + sheet.right - width), `${width}: the sheet is in the middle`).toBeLessThan(4);
				await page.keyboard.press("Escape");
				await page.locator("#nav button[aria-disabled=true]").last().click({ force: true }); // "Now" before the day: a toast says why
				await expect(page.locator("#toast")).toHaveClass(/on/);
				expect(inside(await rect(page, "#toast"), view), `${width}: the toast leaves the window`).toBe(true);
			}
		});

		test("typing a time, then pressing Plan my day in the card beside it, plans at the first press", async ({ page }, info) => {
			once(info);
			await open(page, lang, "train");
			await page.locator("#time-arrive").fill("15:30");
			await page.locator("#time-depart").fill("19:20");
			await page.locator(".stick").getByRole("button", { name: words(lang)("planIt") }).click(); // leaving the box redraws the screen
			await waitForScreen(page, lang, "day");
		});

		test("the steps in the top bar are tabs you can use with the keyboard", async ({ page }, info) => {
			once(info);
			await open(page, lang, "train");
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			const tab = page.locator("#nav button", { hasText: words(lang)("myTrain") });
			await tab.focus();
			await page.keyboard.press("Enter");
			await waitForScreen(page, lang, "train");
			await expect(tab).toHaveAttribute("aria-current", "step");
		});

		test("axe finds nothing on the desktop app", async ({ page }, info) => {
			once(info);
			for (const screen of SCREENS) {
				await open(page, lang, screen);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), screen).toEqual([]);
			}
		});

		test("on a phone or a tablet nothing changes: no top-bar name, no foot, no side card", async ({ page }, info) => {
			once(info);
			for (const [width, height] of [[390, 844], [768, 1024], [899, 900]]) {
				await page.setViewportSize({ width, height });
				await open(page, lang, "train");
				await expect(page.locator("#desk")).toBeHidden();
				await expect(page.locator(".app-brand")).toBeHidden();
				await expect(page.locator(".trip-sum")).toBeHidden();
				expect(await page.locator("#phone").evaluate((e) => getComputedStyle(e).display)).toBe("contents");
			}
		});
	});
}
