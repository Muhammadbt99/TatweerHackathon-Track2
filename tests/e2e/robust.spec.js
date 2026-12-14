// The app must never show a blank page: not with damaged saved data, not when a file fails to load.
import { expect, test } from "@playwright/test";
import { watchProblems } from "./helpers.js";

// page.route cannot see requests the service worker answers, and saved data needs the real (non-demo) app.
test.use({ serviceWorkers: "block" });

const started = (page) => expect(page.locator("html")).toHaveAttribute("data-started", "1");
const oops = (page) => page.locator("#oops");
const tryAgain = (page) => page.getByRole("button", { name: /Try again/ });

// The app is drawn: a screen in <main>, the steps in the bar, and no "Something didn't load".
async function expectApp(page) {
	await started(page);
	await expect(page.locator("#main > *").first()).toBeVisible();
	await expect(page.locator("#nav button").first()).toBeVisible();
	await expect(oops(page)).toBeHidden();
}

test.describe("damaged saved data", () => {
	// The shapes a QA run found that blanked the app, for the three keys it read without checking.
	const BAD = { number: "5", string: '"str"', "list of junk": '[1,"nope",null,{}]', "junk object": '{"x":{"y":1}}' };

	for (const key of ["form", "day", "sent"]) {
		for (const [name, text] of Object.entries(BAD)) {
			test(`liwa.${key} as a ${name} still opens the app`, async ({ page }) => {
				const problems = watchProblems(page);
				for (const hash of ["", "#day", "#now"]) {
					await page.goto("/manifest.webmanifest"); // the same site, without starting the app
					await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(`liwa.${k}`, v); }, [key, text]);
					await page.goto(`/${hash}`);
					await test.step(`on "${hash || "no hash"}"`, () => expectApp(page));
				}
				expect(problems).toEqual([]);
			});
		}
	}
});

test.describe("a file that fails to load", () => {
	test("a module that always fails: one reload, then a message with Try again, which works", async ({ page }) => {
		let loads = 0;
		page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) loads++; });
		await page.route("**/js/planner.js", (route) => route.abort());
		await page.goto("/");
		await expect(oops(page)).toBeVisible();
		await expect(oops(page)).toContainText("Something didn’t load");
		await expect(oops(page).locator('[lang="ar"]').first()).toBeVisible();
		await expect(tryAgain(page)).toBeVisible();
		await page.waitForTimeout(1500); // no reload loop
		expect(loads, "the first load and one reload").toBe(2);

		await page.unroute("**/js/planner.js");
		await tryAgain(page).click();
		await expectApp(page);
	});

	test("the reload-once guard resets, so a later failure in the same tab also recovers", async ({ page }) => {
		let tries = 0;
		await page.route("**/js/app.js", (route) => (++tries === 1 || tries === 3 ? route.abort() : route.continue()));
		await page.goto("/");
		await expectApp(page);
		expect(await page.evaluate(() => sessionStorage.triedAgain)).toBeUndefined();
		await page.goto("/?again=1");
		await expectApp(page);
		expect(tries).toBe(4);
	});

	test("a module that never arrives: the message shows after a few seconds", async ({ page }) => {
		await page.route("**/js/planner.js", () => {}); // never answered
		await page.goto("/", { waitUntil: "commit" });
		await expect(oops(page)).toBeHidden();
		await expect(oops(page)).toBeVisible({ timeout: 12_000 });
	});

	// The other pages share the same note.
	const PAGES = { "board.html?demo=1": "board.js", "business.html": "business-page.js", "join.html?demo=1": "join.js", "stage.html?demo=1": "stage.js" };
	for (const [url, script] of Object.entries(PAGES)) {
		test(`${url.split("?")[0]}: its script failing shows the message, not a blank page`, async ({ page }) => {
			await page.route(`**/js/${script}`, (route) => route.abort());
			await page.goto(`/${url}`);
			await expect(oops(page)).toBeVisible();
			await expect(tryAgain(page)).toBeVisible();
		});

		test(`${url.split("?")[0]}: the message stays hidden when the page starts`, async ({ page }) => {
			await page.goto(`/${url}`);
			await started(page);
			await expect(oops(page)).toBeHidden();
		});
	}
});
