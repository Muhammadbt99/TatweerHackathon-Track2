// The cafe's board in the example (?demo=1): the owner's summary, an audience tap arriving from
// join.html, and the audience QR code. Our server's side is tested in tests/test_server.py.
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow, watchProblems, words } from "./helpers.js";
import { openBoard, seriousProblems, tapFromAudience } from "./board-helpers.js";
import { peopleText } from "../../js/words.js";

for (const lang of LANGS) {
	const w = words(lang);
	const group = (n) => peopleText(n, lang);

	test.describe(`[${lang}] the owner's board`, () => {
		test("the example says its cafe is made up, next to Live", async ({ page }) => {
			await openBoard(page, lang);
			await expect(page.locator("#demo-tag")).toHaveText(w("board.example"));
			await expect(page.locator("#demo-tag")).toBeVisible();
		});

		test("shows today's trains before anybody taps, and says a train is not people", async ({ page }) => {
			await openBoard(page, lang);
			const owner = page.locator("#owner");
			await expect(owner.getByRole("heading", { name: w("owner.title") })).toBeVisible();
			// the example's day: the festival timetable on Sat 26 Dec, at 15:26
			await expect(owner.locator(".trains li")).toHaveCount(3); // the 09:20 is in, and brought nobody
			const next = owner.locator(".trains .next");
			await expect(next).toContainText("15:30");
			await expect(next).toContainText(w("owner.noTaps"));
			await expect(owner.locator("#today")).toBeHidden(); // both folds are shut until the owner opens them
			await page.locator("#more-word").click();
			await expect(owner.getByText(w("owner.notPeople"))).toBeVisible();
		});

		test("the sound button: off before any tap, on from the owner's first tap, and a real toggle", async ({ page }) => {
			await openBoard(page, lang);
			const button = page.locator("#tools .sound");
			await expect(button).toHaveAccessibleName(w("board.sound"));
			await expect(button).toHaveAttribute("aria-pressed", "false"); // browsers allow no sound before a tap
			await page.locator("#owner").click({ position: { x: 5, y: 5 } });
			await expect(button).toHaveAttribute("aria-pressed", "true");
			await button.click();
			await expect(button).toHaveAttribute("aria-pressed", "false");
			await button.click();
			await expect(button).toHaveAttribute("aria-pressed", "true");
		});

		test("an audience tap climbs the board and the summary for its train", async ({ page, context }) => {
			const problems = watchProblems(page);
			await openBoard(page, lang);
			await tapFromAudience(context, lang, "e2e", 3);
			await expect(page.locator(".line:not(.blank)")).toHaveCount(1);
			const next = page.locator("#owner .trains .next");
			await expect(next).toContainText(group(3));
			await expect(next).toContainText(w("owner.about").replace("{time}", "").trim());
			await expect(page.locator("#owner .totals")).toContainText(group(3));
			expect(problems).toEqual([]);
		});

		test("the audience QR code is the link to join.html for this room", async ({ page }) => {
			await openBoard(page, lang, "qr-room");
			await page.getByRole("button", { name: w("audience.show") }).click();
			const box = page.locator("#qr-box");
			await expect(box).toBeVisible();
			await expect(box.getByRole("img")).toHaveAttribute("aria-label", /join\.html\?demo=1&room=qr-room/);
			await expect(box).toContainText(w("audience.demoOnly"));
			await page.keyboard.press("Escape");
			await expect(box).toBeHidden();
			await expect(page.getByRole("button", { name: w("audience.show") })).toBeFocused();
		});

		test("no sideways scrolling, with a visitor on the board and with the QR code open", async ({ page, context }) => {
			await openBoard(page, lang);
			await tapFromAudience(context, lang);
			await expect(page.locator(".line:not(.blank)")).toHaveCount(1);
			let { scrollWidth, innerWidth } = await horizontalOverflow(page);
			expect(scrollWidth, `the board is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
			await page.getByRole("button", { name: w("audience.show") }).click();
			({ scrollWidth, innerWidth } = await horizontalOverflow(page));
			expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		});

		test("is it working: the example's made-up days against the pilot's two goals", async ({ page }) => {
			await openBoard(page, lang);
			const score = page.locator("#score");
			await expect(score.getByRole("heading", { name: w("score.title") })).toBeVisible();
			await expect(score.locator(".demo-tag")).toHaveText(w("wish.example"));
			await expect(score.locator("strong")).toHaveText(["59%", "79%"]);
			await expect(score.locator(".score-says")).toHaveText(w("score.goodExample"));
		});

		test("axe: the board with the owner's summary, and the QR code", async ({ page, context }) => {
			await openBoard(page, lang);
			await tapFromAudience(context, lang);
			await expect(page.locator(".line:not(.blank)")).toHaveCount(1);
			expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
			await page.getByRole("button", { name: w("audience.show") }).click();
			await expect(page.locator("#qr-box")).toBeVisible();
			expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
		});
	});
}

// The server's numbers are tested in tests/test_server.py: here, that the board asks for them and leaves today out.
test("on our server the score comes from the board's own day totals", async ({ page }) => {
	const today = new Date(Date.now()).toISOString().slice(0, 10); // the cafe day ends at 04:00 in the UAE, which is the UTC date
	const day = (date, expected, arrived, onTime) => ({ date, place: "tal-moreeb", expected, people: expected, came: arrived, arrived, onTime, onTimeFirst: onTime, cancelled: 0 });
	let counts = [day("2026-12-01", 4, 2, 1), day(today, 50, 0, 0)];
	await page.route("**/api/boards/tal-moreeb", (route) => route.fulfill({ json: { ok: true, visits: [], say: null, now: Date.now() } }));
	await page.route("**/api/boards/tal-moreeb/counts", (route) => route.fulfill({ json: { ok: true, counts } }));
	await page.goto("/board.html?lang=en#place=tal-moreeb&key=test");
	const score = page.locator("#score");
	await expect(page.locator("#owner")).toBeVisible();
	await expect(score).toBeHidden(); // under 10 taps there is nothing to say, so no empty bars
	counts = [day("2026-12-01", 20, 5, 5), day(today, 50, 0, 0)];
	await page.reload();
	await expect(score).toBeVisible();
	await expect(score.locator(".demo-tag")).toHaveCount(0);
	await expect(score.locator("strong")).toHaveText(["25%", "100%"]);
	await expect(score.locator(".score-says")).toHaveText("A goal was missed: change something, or stop.");
});
