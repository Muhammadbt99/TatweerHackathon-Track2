// Layout bugs a tester found by eye, each pinned down so it cannot come back:
// the stage's phone in Arabic, the train times under the "Plan my day" bar, a cut-off date,
// the printed leave-by row, English on an Arabic screen, small buttons, and axe on the stage and board.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, openApp, settle, walkToNow, words } from "./helpers.js";
import { openBoard } from "./board-helpers.js";

const drives = JSON.parse(readFileSync(new URL("../../data/drive-times.json", import.meta.url), "utf8"));

// Some checks set their own window sizes, so one project is enough for them.
const once = (info) => test.skip(info.project.name !== "desktop-1280", "sets its own window sizes");

const inside = (inner, outer) =>
	inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const rect = (page, selector) => page.locator(selector).evaluate((e) => e.getBoundingClientRect().toJSON());

// Every problem axe finds, moderate ones too: "region" and "landmark-unique" are only moderate.
async function allProblems(page) {
	await settle(page);
	const { violations } = await new AxeBuilder({ page }).analyze();
	return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join("\n");
}

for (const lang of LANGS) {
	test.describe(`[${lang}]`, () => {
		test("the stage's phone stays whole, on screen and clear of the buttons, at every size", async ({ page }, info) => {
			once(info);
			for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [390, 844], [320, 640]]) {
				await page.setViewportSize({ width, height });
				await page.goto(`/stage.html?demo=1&lang=${lang}`);
				await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
				await page.evaluate(() => document.fonts.ready);
				const at = `${width}x${height}`;
				const phone = await rect(page, "#phone");
				const view = { left: 0, top: 0, right: width, bottom: height };
				expect(inside(phone, view), `${at}: the phone ${JSON.stringify(phone)} leaves the window`).toBe(true);
				expect(inside(phone, await rect(page, "#handset")), `${at}: the phone sticks out of its case`).toBe(true);
				if (width >= 900) {
					expect(overlaps(phone, await rect(page, "#wall")), `${at}: the phone covers the cafe's screen`).toBe(false);
				} else {
					expect(overlaps(phone, await rect(page, "#tabs")), `${at}: the phone covers the tabs`).toBe(false);
					expect(overlaps(phone, await rect(page, ".track")), `${at}: the phone covers the buttons below`).toBe(false);
				}
			}
		});

		test("on a short phone, every train time shows on the first screen and the bar never covers one", async ({ page }, info) => {
			once(info);
			for (const height of [640, 568]) {
				await page.setViewportSize({ width: 320, height });
				await openApp(page, lang, "train");
				const chips = page.locator(".times .chips button");
				expect(await chips.count()).toBeGreaterThan(0);
				const bar = page.locator(".stick");
				const floats = !(await bar.evaluate((e) => e.classList.contains("waits")));
				const barBox = await rect(page, ".stick");
				for (const chip of await chips.all()) {
					const box = await chip.evaluate((e) => e.getBoundingClientRect().toJSON());
					const name = `320x${height}: ${await chip.textContent()}`;
					expect(box.bottom, `${name} is below the first screen`).toBeLessThanOrEqual(height);
					if (floats) expect(overlaps(box, barBox), `${name} is under the Plan my day bar`).toBe(false);
				}
				// 320 by 640 has room for both: the bar floats on the first screen, so "Plan my day" is one tap away
				if (height === 640) {
					expect(floats, "the bar should float at 320x640").toBe(true);
					await expect(page.getByRole("button", { name: words(lang)("planIt") })).toBeInViewport();
				}
				// at 568 it waits below the times, and floats again once they scroll clear
				if (!floats) {
					await page.mouse.wheel(0, 200);
					await expect(bar).not.toHaveClass(/waits/);
					await expect(page.getByRole("button", { name: words(lang)("planIt") })).toBeInViewport();
				}
			}
		});

		test("the chosen day is never cut short", async ({ page }) => {
			await openApp(page, lang, "train");
			const select = page.locator(".day-pick select");
			// today, then the date with the longest name (a Wednesday, in Arabic "الأربعاء")
			const longest = await select.evaluate((s) => [...s.options].reduce((a, b) => (b.text.length > a.text.length ? b : a)).value);
			for (const value of [null, longest]) {
				if (value) {
					await select.selectOption(value);
					await expect(page.locator(".day-pick select")).toHaveValue(value);
				}
				const lines = await page.locator(".day-shown > *").evaluateAll((all) =>
					all.map((e) => ({ text: e.textContent, scrollWidth: e.scrollWidth, clientWidth: e.clientWidth })));
				expect(lines).toHaveLength(2);
				for (const line of lines) {
					expect(line.scrollWidth, `"${line.text}" is cut off`).toBeLessThanOrEqual(line.clientWidth);
				}
			}
		});

		test("the printed leave-by row has room between its time and its words", async ({ page }, info) => {
			test.skip(info.project.name !== "phone-390", "print does not depend on the window");
			await walkToNow(page, lang);
			await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
			await page.emulateMedia({ media: "print" });
			const row = page.locator("#paper .paper-rows li.key");
			await expect(row).toHaveCount(1);
			expect(await row.evaluate((e) => getComputedStyle(e).display)).toBe("grid");
			const time = await row.locator(".at").evaluate((e) => e.getBoundingClientRect().toJSON());
			const label = await row.locator("strong").evaluate((e) => e.getBoundingClientRect().toJSON());
			const gap = lang === "ar" ? time.left - label.right : label.left - time.right;
			expect(gap, "the time and the words touch").toBeGreaterThanOrEqual(8);
		});

		test("the facts sheet says how drive times were measured in this language", async ({ page }) => {
			await openApp(page, lang, "home");
			await page.getByRole("button", { name: words(lang)("sources") }).click();
			await expect(page.locator("#sheet .facts")).toContainText(drives.method[lang]);
		});

		test("every button in the app's bar and the board's tools is at least 44 by 44", async ({ page }) => {
			const small = (selector) => page.locator(selector).evaluateAll((all) => all
				.filter((b) => b.offsetParent && (b.offsetWidth < 44 || b.offsetHeight < 44))
				.map((b) => `${b.getAttribute("aria-label") || b.textContent.trim() || b.className}: ${b.offsetWidth}x${b.offsetHeight}`));
			for (const screen of ["home", "train"]) {
				await openApp(page, lang, screen);
				expect(await small(".bar button"), `${screen}: small buttons`).toEqual([]);
				const { scrollWidth, clientWidth } = await page.locator(".bar").evaluate((e) => ({ scrollWidth: e.scrollWidth, clientWidth: e.clientWidth }));
				expect(scrollWidth, `${screen}: the bar is wider than the window`).toBeLessThanOrEqual(clientWidth);
			}
			await openBoard(page, lang);
			expect(await small(".tools button"), "board: small buttons").toEqual([]);
		});

		test("axe finds nothing at all on the stage, moderate problems included", async ({ page }) => {
			await page.goto(`/stage.html?demo=1&lang=${lang}`);
			await expect(page.frameLocator("#phone").locator("#main form.tray")).toBeVisible();
			await expect(page.frameLocator("#cafe").locator("#owner .trains li").first()).toBeAttached(); // a phone shows one panel at a time
			await expect(page.locator("h1")).toHaveText(words(lang)("stage.title"));
			expect(await allProblems(page)).toBe("");
		});

		test("axe finds nothing at all on the board, moderate problems included", async ({ page }) => {
			await openBoard(page, lang);
			expect(await allProblems(page)).toBe("");
		});
	});
}
