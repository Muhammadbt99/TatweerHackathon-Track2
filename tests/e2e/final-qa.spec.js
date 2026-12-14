// The last QA round's findings, each checked the way a judge would meet it, in both languages and
// at every size in playwright.config.js.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS, openApp, settle, waitForScreen, words } from "./helpers.js";
import { openBoard } from "./board-helpers.js";

// The real site (no ?demo=1) on a fixed day in the season, so the trains are always there.
async function openReal(page, lang) {
	await page.clock.install({ time: new Date("2026-12-15T08:00:00+04:00") });
	await page.goto(`/?lang=${lang}#train`);
	await waitForScreen(page, lang, "train");
}

// "My train" on the real site: a date, and the two trains typed in.
async function planReal(page, lang, date, arrive, depart) {
	await page.locator("select").nth(1).selectOption(date);
	await page.fill("#time-arrive", arrive);
	await page.fill("#time-depart", depart);
	await page.getByRole("button", { name: words(lang)("planIt") }).click();
	await waitForScreen(page, lang, "day");
}

for (const lang of LANGS) {
	const w = words(lang);

	test.describe(`[${lang}] final QA fixes`, () => {
		test("a bad board link: the notice is on the first screen, and the owner's buttons are gone", async ({ page }) => {
			await page.goto(`/board.html?lang=${lang}#place=tal-moreeb&key=nope`);
			const notice = page.locator("#trouble");
			await expect(notice).toHaveText(w("board.badKey"));
			await expect(notice).toBeInViewport();
			await expect(page.locator("#owner")).toBeHidden();
			await expect(page.locator(".say-buttons")).toBeHidden();
			await expect(page.locator("#tools .qr")).toHaveCount(0);
		});

		test("the owner's line counts an emoji as one, refuses what does not fit, and says so", async ({ page }) => {
			await openBoard(page, lang, `note-${lang}`);
			const box = page.locator("#say-note");
			const left = page.locator("#say-left");
			await box.fill("Fresh rutab");
			// 90 characters with emoji: not cut mid-word, not taken at all, and the line under the box says why
			await box.fill(`Fresh rutab today 🌴🌴 ${"x".repeat(67)}`);
			await expect(box).toHaveValue("Fresh rutab");
			await expect(left).toContainText(t("noteTooLong", { n: 80 }, lang));
			// exactly 80 emoji fit, and the counter reaches 0 there
			await box.fill("😀".repeat(80));
			await expect(left).toHaveText(t("ownerSays.left", { n: 0 }, lang));
			await box.press("End");
			await box.pressSequentially("a");
			expect([...(await box.inputValue())].length).toBe(80);
			await expect(left).toContainText(t("noteTooLong", { n: 80 }, lang));
		});

		test("gap map: every card has a next step, and no day count reads 0", async ({ page }) => {
			await page.goto(`/gaps.html?lang=${lang}`);
			await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
			await expect(page.locator("#honest")).toContainText(lang === "en" ? "One train window =" : "نافذة القطار الواحدة =");
			const cards = page.locator("#cards .card");
			for (const card of await cards.all()) {
				await expect(card.locator(".do-next h4")).toHaveText(w("gaps.doTitle"));
				await expect(card.locator(".do-next")).toContainText(w("gaps.talkTo"));
				await expect(card.locator(".fact").nth(1)).not.toContainText(/(^|[\s:])0(\s|$)/);
			}
			await expect(page.locator("#cards")).not.toContainText("لـ:");
		});

		test("which train: each square shows only the hours, with a one-line hint, and tapping one picks it", async ({ page }) => {
			await openApp(page, lang, "train");
			const pairs = page.locator("details.pairs");
			if (!(await pairs.evaluate((d) => d.open))) await pairs.locator("summary").click();
			await expect(pairs.locator(".pairs-hint")).toContainText(w("pairsHint"));
			await expect(pairs.locator(".key")).toHaveCount(0);
			const cell = pairs.locator("button.cell").first();
			await expect(cell.locator(".leave, .cost")).toHaveCount(0);
			await expect(cell).toHaveAttribute("aria-label", /\S/);
			await cell.click();
			await expect(cell).toHaveAttribute("aria-pressed", "true");
		});

		test("the header and Plan my day sit on one line each, with 44px targets", async ({ page }) => {
			await openApp(page, lang, "train");
			for (const target of await page.locator("#nav button, #lang").all()) {
				const box = await target.boundingBox();
				expect(box.width).toBeGreaterThanOrEqual(44);
				expect(box.height).toBeGreaterThanOrEqual(44);
			}
			const lines = (selector) => page.locator(selector).evaluate((node) => {
				const range = document.createRange();
				range.selectNodeContents(node);
				return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
			});
			expect(await lines('#main button[type="submit"]')).toBe(1);
			// one line each: under 60 px on a phone; on a wide screen the steps are tabs as tall as the 72 px top bar
			const most = (await page.evaluate(() => innerWidth)) >= 900 ? 73 : 60;
			for (const step of await page.locator("#nav ol button").all()) expect(await step.evaluate((b) => b.offsetHeight)).toBeLessThan(most);
		});

		test("tapping Now before the day starts says why, instead of nothing", async ({ page }) => {
			await openReal(page, lang);
			await page.locator("#nav ol li").nth(2).locator("button").click({ force: true }); // aria-disabled, but it still answers
			await expect(page.locator("#toast")).toHaveText(w("nowLater"));
			await expect(page.locator("body")).toHaveAttribute("data-screen", "train");
			// a saved link to #now says the same
			await page.goto(`/?lang=${lang}#now`);
			await expect(page.locator("#toast")).toHaveText(w("nowLater"));
			await expect(page.locator("body")).toHaveAttribute("data-screen", "train");
		});

		test("the real site: a place with no agreed owner says so quietly, and a train after midnight says next day", async ({ page }) => {
			await openReal(page, lang);
			await planReal(page, lang, "2026-12-19", "09:20", "00:55");
			await expect(page.locator(".not-joined").first()).toHaveText(w("notJoined"));
			await expect(page.locator(".ticket .coming")).toHaveCount(0);
			await expect(page.locator("#skyline .sky-small")).toContainText(lang === "en" ? "Sun 20 Dec" : "20");
			await expect(page.locator(".ticket .stop.train .next-day")).toHaveText(w("nextDay"));
			await page.getByRole("button", { name: w("start") }).click();
			await waitForScreen(page, lang, "now");
			await settle(page);
			const home = page.locator(".rows li", { hasText: w("trainHome") });
			await expect(home.locator(".next-day")).toHaveText(w("nextDay"));
		});
	});
}
