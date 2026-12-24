// Audience mode: join.html, in the example (?demo=1), where it talks to the board over the stage's
// BroadcastChannel. Two taps: how many of you, then "I'm coming".
import { expect, test } from "@playwright/test";
import { peopleText } from "../../js/words.js";
import { LANGS, horizontalOverflow, settle, watchProblems, words } from "./helpers.js";
import { openBoard, seriousProblems } from "./board-helpers.js";

async function openJoin(page, lang, room = "e2e") {
	await page.goto(`/join.html?demo=1&room=${room}&lang=${lang}`);
	await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
	await expect(page.locator(".join-send")).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
}

for (const lang of LANGS) {
	const w = words(lang);

	test.describe(`[${lang}] join.html`, () => {
		test("two taps put you on the board, for the next train, as a demo", async ({ page, context }) => {
			const problems = watchProblems(page);
			const board = await context.newPage();
			await openBoard(board, lang);
			await openJoin(page, lang);
			await expect(page.locator(".join-card")).toContainText("15:30"); // the example's clock says 15:26
			await expect(page.locator(".join-note")).toHaveText(w("join.note"));
			await page.locator(".chips button").nth(4).click();
			await expect(page.locator(".chips button").nth(4)).toHaveAttribute("aria-pressed", "true");
			await page.getByRole("button", { name: w("join.send") }).click();
			await expect(page.locator(".stamp")).toHaveText(w("onBoard"));
			await expect(board.locator(".line:not(.blank)")).toHaveCount(1);
			await expect(board.locator("#owner .trains .next")).toContainText(peopleText(5, lang));
			// and cancelling takes it off again
			await page.getByRole("button", { name: w("cancelVisit") }).click();
			await expect(page.locator(".join-send")).toBeVisible();
			await expect(board.locator(".line:not(.blank)")).toHaveCount(0);
			expect(problems).toEqual([]);
		});

		test("with no board open in this browser, it says so instead of pretending", async ({ page }) => {
			await openJoin(page, lang, "nobody-here");
			await page.getByRole("button", { name: w("join.send") }).click();
			await expect(page.locator(".join-problem")).toHaveText(w("join.nobody"));
		});

		test("the language button flips the page", async ({ page }) => {
			const other = lang === "en" ? "ar" : "en";
			await openJoin(page, lang);
			await page.locator("#lang").click();
			await expect(page.locator("html")).toHaveAttribute("lang", other);
			await expect(page.getByRole("button", { name: words(other)("join.send") })).toBeVisible();
		});

		test("no sideways scrolling, before and after sending", async ({ page, context }) => {
			await openBoard(await context.newPage(), lang);
			await openJoin(page, lang);
			let { scrollWidth, innerWidth } = await horizontalOverflow(page);
			expect(scrollWidth, `join.html is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
			await page.getByRole("button", { name: w("join.send") }).click();
			await expect(page.locator(".stamp")).toBeVisible();
			await settle(page); // the stamp lands with a bounce
			({ scrollWidth, innerWidth } = await horizontalOverflow(page));
			expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		});

		test("axe: before and after sending", async ({ page, context }) => {
			await openBoard(await context.newPage(), lang);
			await openJoin(page, lang);
			expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
			await page.getByRole("button", { name: w("join.send") }).click();
			await expect(page.locator(".stamp")).toBeVisible();
			expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
		});

		test("on the stage with no server, the QR code's page can be tried in the handset, and the board climbs", async ({ page }) => {
			await page.route("**/api/rooms/**", (route) => route.abort());
			await page.goto(`/stage.html?demo=1&lang=${lang}`);
			await page.getByRole("button", { name: w("hall.open") }).click();
			await expect(page.locator("#qr-box").getByRole("img")).toHaveAttribute("aria-label", /join\.html\?demo=1&room=/);
			const wide = async () => {
				const { scrollWidth, innerWidth } = await horizontalOverflow(page);
				expect(scrollWidth, `the stage is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
			};
			await wide();
			expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
			await page.getByRole("button", { name: w("audience.tryPhone") }).click();
			const phone = page.frameLocator("#phone");
			await phone.getByRole("button", { name: w("join.send") }).click();
			await expect(phone.locator(".stamp")).toBeVisible();
			await wide();
			const cafe = page.frameLocator("#cafe");
			await expect(cafe.locator(".line:not(.blank)")).toHaveCount(1);
		});
	});
}

test("a link cut short still leads somewhere", async ({ page }) => {
	await page.goto("/join.html?lang=en");
	await page.getByRole("link", { name: "Tell a place you’re coming" }).click();
	await expect(page).toHaveURL(/car\.html/);
});
