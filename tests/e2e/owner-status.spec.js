// The loop back from owners to visitors, in the example (?demo=1): the owner presses Open, Busy or
// Closed today on the board, and the visitor's My day uses it within a moment. Our server's side is
// tested in tests/test_server.py.
import { expect, test } from "@playwright/test";
import { exampleCafe } from "../../js/example.js";
import { t } from "../../js/words.js";
import { LANGS, chooseTrain, horizontalOverflow, waitForScreen, watchProblems, words } from "./helpers.js";
import { openBoard, seriousProblems } from "./board-helpers.js";

const ROOM = "owner-status";

async function openPhone(page, lang) {
	await page.goto(`/?demo=1&room=${ROOM}&lang=${lang}#train`);
	await waitForScreen(page, lang, "train");
}

for (const lang of LANGS) {
	const w = words(lang);
	const name = exampleCafe.name[lang];
	const said = (key) => t(`ownerSays.${key}`, { place: name }, lang);

	test.describe(`[${lang}] owners say how today is`, () => {
		test("Closed on the board: My day says so, shows the owner's line as text, and takes it out in one tap", async ({ page, context }) => {
			const problems = watchProblems(page);
			await openPhone(page, lang);
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			const stops = page.locator(".ticket .stop.place h2");
			await expect(stops.filter({ hasText: name })).toHaveCount(1);

			const board = await context.newPage();
			await openBoard(board, lang, ROOM);
			const buttons = board.getByRole("group", { name: w("ownerSays.title") });
			await board.getByLabel(w("ownerSays.noteLabel")).fill("Back <b>tomorrow</b>");
			await buttons.getByRole("button", { name: w("ownerSays.closed") }).click();
			await expect(buttons.getByRole("button", { name: w("ownerSays.closed") })).toHaveAttribute("aria-pressed", "true");
			await expect(buttons.getByRole("button", { name: w("ownerSays.open") })).toHaveAttribute("aria-pressed", "false");

			const closed = page.locator(".stub .owner-says.closed");
			await expect(closed).toContainText(said("isClosed"), { timeout: 3000 });
			await expect(closed.locator("q")).toHaveText("Back <b>tomorrow</b>"); // text, never HTML
			await expect(closed.locator("b")).toHaveCount(0);
			await expect(stops.filter({ hasText: name })).toHaveCount(0);

			await closed.getByRole("button", { name: w("ownerSays.remove") }).click();
			await expect(page.locator(".stub .owner-says.closed")).toHaveCount(0);
			await expect(page.locator("#toast")).toContainText(said("removed"));
			expect(problems).toEqual([]);
		});

		test("Busy, then Open: the stop says so, with the time it was said", async ({ page, context }) => {
			await openPhone(page, lang);
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			const board = await context.newPage();
			await openBoard(board, lang, ROOM);
			const stop = page.locator(".ticket .stop.place").filter({ hasText: name });
			await expect(stop.locator(".owner-says")).toHaveCount(0); // nothing said, nothing shown

			await board.getByRole("button", { name: w("ownerSays.busy") }).click();
			await expect(stop.locator(".owner-says.busy")).toContainText(said("isBusy"), { timeout: 3000 });
			await board.getByRole("button", { name: w("ownerSays.open") }).click();
			await expect(stop.locator(".owner-says.open")).toContainText(said("isOpen"), { timeout: 3000 });
			await expect(stop.locator(".owner-says.open")).toContainText(w("ownerSays.saidAt").trim());
			await expect(board.locator("#say-now")).toContainText(w("ownerSays.open"));
		});

		test("Closed before the visitor plans: it is never suggested", async ({ page, context }) => {
			const board = await context.newPage();
			await openBoard(board, lang, ROOM);
			await board.getByRole("button", { name: w("ownerSays.closed") }).click();
			await openPhone(page, lang);
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			await expect(page.locator(".ticket .stop.place h2").first()).toBeVisible();
			await expect(page.locator(".ticket .stop.place h2").filter({ hasText: name })).toHaveCount(0);
			await expect(page.locator(".owner-says")).toHaveCount(0);
		});

		test("no sideways scrolling, and axe clean, on the board and on My day", async ({ page, context }) => {
			await openPhone(page, lang);
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			const board = await context.newPage();
			await openBoard(board, lang, ROOM);
			await board.getByLabel(w("ownerSays.noteLabel")).fill("x".repeat(80));
			await board.getByRole("button", { name: w("ownerSays.closed") }).click();
			await expect(page.locator(".stub .owner-says.closed")).toBeVisible({ timeout: 3000 });
			for (const p of [page, board]) {
				const { scrollWidth, innerWidth } = await horizontalOverflow(p);
				expect(scrollWidth, `${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
				expect(await seriousProblems(p), "serious or critical accessibility problems").toBe("");
			}
		});
	});
}
