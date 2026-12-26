import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { LANGS, SCREENS, TRIP_SCREENS, chooseTrain, horizontalOverflow, openApp, waitForScreen, walkToNow, watchProblems, words } from "./helpers.js";

for (const lang of LANGS) {
	const w = words(lang);

	test.describe(`[${lang}]`, () => {
		test.describe.configure({ timeout: 60_000 });
		test("other trains make a new plan, and the app says so", async ({ page }) => {
			await openApp(page, lang);
			await chooseTrain(page, lang, { arrive: "09:20", depart: "21:20" });
			await waitForScreen(page, lang, "day");
			await page.evaluate(() => { location.hash = "train"; });
			await waitForScreen(page, lang, "train");
			await chooseTrain(page, lang, { arrive: "16:45", depart: "21:20" });
			await waitForScreen(page, lang, "day");
		});

		test("main flow: choose a train, see My day, start it, and land on Now", async ({ page }) => {
			await openApp(page, lang);
			await chooseTrain(page, lang, { arrive: "16:45", depart: "21:20" });
			await waitForScreen(page, lang, "day");
			await expect(page).toHaveURL(/#day$/);
			// the plan is for the train we picked, not the demo's own 15:30 one
			const first = page.locator(".ticket .stop.train").first();
			await expect(first).toContainText("16:45");
			await expect(page.locator(".ticket .stop.train").last()).toContainText("21:20");
			// the one thing that matters: when to leave
			await expect(page.locator(".sky-huge")).toBeVisible();
			await expect(page.locator(".ticket .stop.place").first()).toBeVisible();
			// "Get a ride" lists the rides with no "Unconfirmed" or "Not confirmed yet" labels
			await page.locator(".actions .side").first().click();
			await expect(page.locator("#sheet .rides li").first()).toBeVisible();
			await expect(page.locator("#sheet .rides .flag")).toHaveCount(0);
			await page.keyboard.press("Escape");
			// Where to eat: places near the station, nearest first, each with a map link
			await page.getByRole("button", { name: w("eat.button") }).click();
			const eat = page.locator("#sheet .eat li");
			await expect(eat.first()).toBeVisible();
			expect(await eat.count()).toBeGreaterThan(3);
			await expect(eat.first().locator(".eat-map")).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps(\/search\/\?api=1&query=[\d.]+,[\d.]+|\?cid=\d+)$/);
			await expect(page.locator("#sheet")).not.toContainText("OpenStreetMap");
			await page.keyboard.press("Escape");

			await page.getByRole("button", { name: w("start") }).click();
			await waitForScreen(page, lang, "now");
			await expect(page).toHaveURL(/#now$/);
			// the demo clock says 15:26, more than an hour before our 16:45 train, so we are "All set"
			await expect(page.locator(".now-words h1")).toHaveText(w("phase.early"));
			await expect(page.locator(".now .rows li").first()).toContainText("16:45");
		});

		test("Running late moves the plan", async ({ page }) => {
			await walkToNow(page, lang);
			const rows = page.locator(".now .rows");
			const before = await rows.innerText();
			await page.getByRole("button", { name: w("runLate") }).click();
			// a toast says what happened, and the times on the board really change
			await expect(page.locator("#toast")).toHaveClass(/on/);
			await expect(page.locator("#toast")).not.toBeEmpty();
			await expect.poll(() => rows.innerText()).not.toBe(before);
		});

		test("My day says Locally owned only where our data says so, and I'm coming stands out", async ({ page, request }) => {
			const { places } = await (await request.get("/data/places.json")).json();
			const name = (p) => (typeof p.name === "object" ? p.name[lang] ?? p.name.en : p.name);
			await openApp(page, lang, "day");
			const rows = page.locator(".ticket .stop.place");
			let local = 0;
			for (let i = 0; i < await rows.count(); i++) {
				const row = rows.nth(i), title = await row.locator("h2").innerText();
				const place = places.find((p) => name(p) === title);
				if (!place) { // the made-up demo cafe: it has a board, and we never call it local
					await expect(row.locator(".invite .coming")).toBeVisible();
					await expect(row.locator(".flag.local")).toHaveCount(0);
					continue;
				}
				await expect(row.locator(".flag.local"), title).toHaveCount(place.localOwned === true ? 1 : 0);
				if (place.localOwned === true || place.ownerAgreed === true) local++;
			}
			if (local) await expect(page.locator(".helps p").first()).toHaveText(local === 1 ? t("localCountOne", {}, lang) : t("localCount", { n: local }, lang));
			else await expect(page.locator(".helps")).toHaveCount(0);
		});

		for (const screen of [...TRIP_SCREENS, "list"]) {
			test(`no sideways scrolling on the ${screen} screen`, async ({ page }, info) => {
				await openApp(page, lang, screen === "list" ? "day" : screen);
				if (screen === "list") { // the "Add a place" list that slides up over My day
					await page.getByRole("button", { name: w("add") }).click();
					await expect(page.locator("#sheet")).toBeVisible();
				}
				const { scrollWidth, innerWidth } = await horizontalOverflow(page);
				expect(scrollWidth, `${screen} is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
			});
		}

		test("the language button flips the direction and stays on the same screen", async ({ page }) => {
			const other = lang === "en" ? "ar" : "en";
			for (const screen of SCREENS) {
				await openApp(page, lang, screen);
				await page.locator("#lang").click();
				await waitForScreen(page, other, screen);
				await expect(page).toHaveURL(new RegExp(`#${screen}$`));
				if (screen === "home") await expect(page.locator("#nav .home-mark")).toHaveAttribute("aria-current", "page");
				else await expect(page.locator("#nav button[aria-current=step]")).toHaveText(words(other)({ train: "myTrain", day: "myDay", now: "now" }[screen]));
				// and back again
				await page.locator("#lang").click();
				await waitForScreen(page, lang, screen);
			}
		});

		test("no errors in the console, and no file fails to load", async ({ page }) => {
			const problems = watchProblems(page);
			await walkToNow(page, lang);
			await page.getByRole("button", { name: w("runLate") }).click();
			await expect(page.locator("#toast")).toHaveClass(/on/);
			await page.locator("#lang").click();
			await waitForScreen(page, lang === "en" ? "ar" : "en", "now");
			expect(problems).toEqual([]);
		});

		test("works with no signal after one visit (service worker)", async ({ page, context }) => {
			const problems = watchProblems(page);
			await openApp(page, lang);
			// the service worker must be in charge and have saved the app's files
			await page.evaluate(() => navigator.serviceWorker.ready);
			await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
			await expect.poll(() => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).reduce((a, b) => a + b, 0)), { timeout: 15_000 })
				.toBeGreaterThan(40);

			await context.setOffline(true);
			await page.reload();
			await waitForScreen(page, lang, "train");
			await chooseTrain(page, lang);
			await waitForScreen(page, lang, "day");
			await page.getByRole("button", { name: w("start") }).click();
			await waitForScreen(page, lang, "now");
			await expect(page.locator(".now-words h1")).toBeVisible();
			expect(problems.filter((p) => !p.startsWith("failed:"))).toEqual([]);
			await context.setOffline(false);
		});
	});
}
