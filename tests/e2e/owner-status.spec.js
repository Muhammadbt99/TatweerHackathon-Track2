// The loop back from owners to visitors, in the example (?demo=1): the owner presses Open, Busy or
// Closed today on the board, and the visitor's My day uses it within a moment. Our server's side is
// tested in tests/test_server.py.
import { expect, test } from "@playwright/test";
import { exampleCafe } from "../../js/example.js";
import { t } from "../../js/words.js";
import { readFileSync } from "node:fs";
import { shape } from "../../js/data.js";
import { snapTrains } from "../../js/planner.js";
import { departAfter, toMinutes } from "../../js/time.js";
import { LANGS, chooseTrain, horizontalOverflow, waitForScreen, watchProblems, words } from "./helpers.js";
import { openBoard, seriousProblems } from "./board-helpers.js";

const ROOM = "owner-status";
const read = (name) => JSON.parse(readFileSync(new URL(`../../data/${name}.json`, import.meta.url), "utf8"));
const TRAINS = shape(...["stations", "places", "rides", "drive-times"].map(read)).trains;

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
			await board.locator("#tell-word").click();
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
			await board.locator("#tell-word").click();
			const stop = page.locator(".ticket .stop.place").filter({ hasText: name });
			await expect(stop.locator(".owner-says")).toHaveCount(0); // nothing said, nothing shown

			await board.getByRole("button", { name: w("ownerSays.busy") }).click();
			await expect(stop.locator(".owner-says.busy")).toContainText(said("isBusy"), { timeout: 3000 });
			await board.getByRole("button", { name: w("ownerSays.open") }).click();
			await expect(stop.locator(".owner-says.open")).toContainText(said("isOpen"), { timeout: 3000 });
			await expect(stop.locator(".owner-says.open")).toContainText(w("ownerSays.saidAt").trim());
			await expect(board.locator("#say-now")).toContainText(w("ownerSays.open"));

			// the day has started: Now says it too, before they set off for a full or shut cafe
			await page.getByRole("button", { name: w("start") }).click();
			await waitForScreen(page, lang, "now");
			await expect(page.locator(".cafe-says")).toHaveCount(0);
			await board.waitForTimeout(300);
			await board.getByRole("button", { name: w("ownerSays.closed") }).click();
			await expect(page.locator(".cafe-says")).toContainText(said("isClosed"), { timeout: 4000 });
			const wide = await horizontalOverflow(page);
			expect(wide.scrollWidth).toBeLessThanOrEqual(wide.innerWidth);
		});

		test("Closed before the visitor plans: it is never suggested", async ({ page, context }) => {
			const board = await context.newPage();
			await openBoard(board, lang, ROOM);
			await board.locator("#tell-word").click();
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
			await board.locator("#tell-word").click();
			await board.getByLabel(w("ownerSays.noteLabel")).fill("x".repeat(80));
			await board.getByRole("button", { name: w("ownerSays.closed") }).click();
			await expect(page.locator(".stub .owner-says.closed")).toBeVisible({ timeout: 3000 });
			for (const p of [page, board]) {
				const { scrollWidth, innerWidth } = await horizontalOverflow(p);
				expect(scrollWidth, `${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
				expect(await seriousProblems(p), "serious or critical accessibility problems").toBe("");
			}
		});

		test("on the stage: the owner taps Closed in the cafe and the phone's plan changes", async ({ page }, testInfo) => {
			test.skip(testInfo.project.name !== "desktop-1280", "the stage shows both screens side by side only on a wide screen");
			await page.goto(`/stage.html?demo=1&lang=${lang}`);
			const phone = page.frameLocator("#phone"), cafe = page.frameLocator("#cafe");
			const chips = phone.locator(".times .chips");
			await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
			await chips.nth(1).getByRole("button", { name: "19:20", exact: true }).click();
			await phone.getByRole("button", { name: w("planIt") }).click();
			await expect(phone.locator(".ticket .stop.place h2").filter({ hasText: name })).toHaveCount(1);
			await cafe.locator("#tell-word").click();
			await cafe.getByRole("button", { name: w("ownerSays.closed") }).click();
			await expect(phone.locator(".stub .owner-says.closed")).toContainText(said("isClosed"), { timeout: 3000 });
			await expect(phone.locator(".ticket .stop.place h2").filter({ hasText: name })).toHaveCount(0);
		});

	});

	// The service worker would answer data/places.json from its own copy, past the test's change to it.
	test.describe(`[${lang}] owners say how today is, on our server`, () => {
		test.use({ serviceWorkers: "block" });

		test("on our server: the phone reads today's word, and with no signal shows the last one with its age", async ({ page }) => {
			// a real place whose owner has agreed (only in this test), in a day planned for today
			const dune = "tal-moreeb", duneName = lang === "ar" ? "تل مرعب" : "Tal Moreeb dune";
			// The cafe day is UAE time (UTC+4) less the 4 hours to its 04:00 end: the UTC date. From midnight to 04:00 in
			// the UAE the app moves an older trip to the calendar date, so this test waits for daytime.
			const today = new Date().toISOString().slice(0, 10);
			test.skip(new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 10) !== today, "between midnight and 04:00 in the UAE");
			await page.route("**/data/places.json", async (route) => {
				const json = await (await route.fetch()).json();
				json.places = json.places.map((p) => (p.id === dune ? { ...p, ownerAgreed: true } : p));
				await route.fulfill({ json });
			});
			await page.route("**/api/boards", (route) => route.fulfill({ json: { ok: true, boards: [] } }));
			let online = true;
			await page.route("**/api/says", (route) => (online
				? route.fulfill({ json: { ok: true, says: { [dune]: { status: "busy", note: "Hi <i>there</i>", at: Date.now() } }, now: Date.now() } })
				: route.abort()));
			// a long day on trains that really run today (the app moves any other time to the nearest real train)
			const { arrive, depart } = snapTrains({ station: "liwa", date: today, arrive: "09:00", depart: "23:00" }, TRAINS);
			const key = JSON.stringify(["liwa", today, toMinutes(arrive), departAfter(toMinutes(arrive), toMinutes(depart))]);
			await page.addInitScript(([date, dune, arrive, depart, key]) => {
				if (localStorage.getItem("liwa.form")) return; // only the first time: the reload keeps what the app saved
				localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive, depart, people: 2, backBefore: 30 }));
				localStorage.setItem("liwa.order", JSON.stringify([dune]));
				localStorage.setItem("liwa.planFor", JSON.stringify(key));
			}, [today, dune, arrive, depart, key]);
			await page.goto(`/?lang=${lang}#day`);
			const line = page.locator(".ticket .owner-says.busy");
			await expect(line).toContainText(t("ownerSays.isBusy", { place: duneName }, lang));
			await expect(line.locator("q")).toHaveText("Hi <i>there</i>");
			await expect(page.locator(".owner-age")).toHaveCount(0); // we heard just now

			online = false;
			await page.reload();
			await expect(line).toContainText(t("ownerSays.isBusy", { place: duneName }, lang));
			await expect(page.locator(".owner-age")).toContainText(t("ownerSays.old", { time: t("mOnly", { m: 0 }, lang) }, lang));
		});
	});
}
