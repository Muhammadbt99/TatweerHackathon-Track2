// Home: the first screen a new visitor sees. Two doors in, and "I live here".
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow, openApp, waitForScreen, watchProblems, words } from "./helpers.js";

// The two doors, by where they go: visitors and businesses.
const DOORS = { visit: /#way$/, owner: /business\.html\?lang=(en|ar)$/ };

for (const lang of LANGS) {
	const w = words(lang);

	test.describe(`[${lang}] home`, () => {
		test("a first visit opens on Home, with the new name and the two doors", async ({ page }) => {
			const problems = watchProblems(page);
			await page.goto(`/?demo=1&lang=${lang}`);
			await waitForScreen(page, lang, "home");
			await expect(page).toHaveURL(/#home$/);
			await expect(page).toHaveTitle(/Qadimoon/);
			await expect(page).toHaveTitle(/قادمون/);
			await expect(page.locator("#blind-name")).toHaveText(w("appName"));
			await expect(page.locator(".skyline .sky-tag")).toHaveText(w("tagline"));
			await expect(page.locator("#nav .home-mark")).toHaveAttribute("aria-current", "page");
			await expect(page.getByRole("link", { name: w("doorVisit") })).toBeVisible();
			await expect(page.getByRole("link", { name: w("doorOwner") })).toBeVisible();
			// it says plainly that it books nothing (a tester asked whether it sells tickets or rides)
			await expect(page.locator(".home-note").first()).toContainText(w("homeNote"));
			// no "How it works": the two doors are all there is
			// no arrows on a phone: the whole card is the button
			if ((page.viewportSize()?.width ?? 0) < 900) await expect(page.locator(".door > .icon").first()).toBeHidden();
			await expect(page.locator("details.how")).toHaveCount(0);
			// no note under the owners' door, and no link to the self-playing demo (it lives at /demo/ only)
			await expect(page.locator(".door-note")).toHaveCount(0);
			await expect(page.locator('a[href*="demo/"]')).toHaveCount(0);
			// every way of coming is the same size, big enough to tap, on the screen behind the first door
			await page.getByRole("link", { name: w("doorVisit") }).click();
			const ways = await page.locator(".ways button").evaluateAll((all) => all.map((b) => [Math.round(b.offsetWidth), b.offsetHeight]));
			expect(ways).toHaveLength(5);
			for (const [wide, high] of ways) { expect(Math.abs(wide - ways[0][0])).toBeLessThanOrEqual(1); expect(high).toBeGreaterThanOrEqual(48); }
			expect(problems).toEqual([]);
		});

		test("no sideways scrolling on Home", async ({ page }) => {
			await openApp(page, lang, "home");
			const { scrollWidth, innerWidth } = await horizontalOverflow(page);
			expect(scrollWidth, `Home is ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
			// and the bar at the top still fits: the house, the three steps and the language button
			const nav = await page.locator("#nav").evaluate((n) => n.scrollWidth - n.clientWidth);
			expect(nav, "the nav is wider than its space").toBeLessThanOrEqual(0);
		});

		test("axe: Home has no serious or critical problems", async ({ page }) => {
			await openApp(page, lang, "home");
			const { violations } = await new AxeBuilder({ page }).analyze();
			const serious = violations.filter((v) => ["serious", "critical"].includes(v.impact));
			expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
		});

		test("both doors can be reached with the keyboard, and the first opens My train", async ({ page }) => {
			await openApp(page, lang, "home");
			const reached = {};
			for (let i = 0; i < 25 && Object.keys(reached).length < 3; i++) {
				await page.keyboard.press("Tab");
				const href = await page.evaluate(() => document.activeElement?.closest(".door")?.getAttribute("href") ?? null);
				const door = href && Object.entries(DOORS).find(([, where]) => where.test(href))?.[0];
				if (door) reached[door] = href;
			}
			expect(Object.keys(reached).sort()).toEqual(Object.keys(DOORS).sort());

			await page.getByRole("link", { name: w("doorVisit") }).focus();
			await page.keyboard.press("Enter");
			await waitForScreen(page, lang, "train");
			// and the house in the bar goes back
			await page.locator("#nav .home-mark").click();
			await waitForScreen(page, lang, "home");
		});

		test("the owner's door opens the page for businesses, which works on its own", async ({ page }) => {
			const problems = watchProblems(page);
			await openApp(page, lang, "home");
			await page.getByRole("link", { name: w("doorOwner") }).click();
			await expect(page).toHaveURL(/business\.html/);
			await expect(page.locator("html")).toHaveAttribute("lang", lang);
			await expect(page.locator(".biz-tile")).toHaveCount(14);
			await expect(page.locator(".biz-day .biz-big")).toBeVisible();
			await expect(page).toHaveTitle(/·/);
			expect(problems).toEqual([]);
		});

		test("the judges' stage starts the phone on My train, not Home", async ({ page }) => {
			await page.goto(`/?demo=1&room=test&lang=${lang}`);
			await waitForScreen(page, lang, "train");
		});
	});
}

// Outside the demo the app remembers, so people who come back land where they were.
test.describe("coming back", () => {
	const trip = { station: "liwa", date: "2026-12-19", arrive: "15:30", depart: "19:20", people: 2, backBefore: 30 };
	const open = async (page, saved) => {
		await page.addInitScript((items) => {
			if (sessionStorage.seeded) return; // only before the first load
			sessionStorage.seeded = 1;
			for (const [key, value] of Object.entries(items)) localStorage.setItem(`liwa.${key}`, JSON.stringify(value));
		}, { lang: "en", ...saved });
		await page.goto("/");
	};

	test("a first visit with nothing saved opens Home", async ({ page }) => {
		await open(page, {});
		await waitForScreen(page, "en", "home");
	});

	test("with a trip, it opens the screen you were on", async ({ page }) => {
		await open(page, { form: trip, screen: "day" });
		await waitForScreen(page, "en", "day");
	});

	test("a trip saved before Home existed opens My train, as before", async ({ page }) => {
		await open(page, { form: trip });
		await waitForScreen(page, "en", "train");
	});
});

test.describe("a trip already planned", () => {
	const trip = { station: "liwa", date: "2026-12-19", arrive: "15:30", depart: "21:20", people: 2, backBefore: 30 }; // long enough for the festival
	test("Home shows it and opens it in one tap, with no End my trip button", async ({ page }) => {
		await page.addInitScript((items) => {
			if (sessionStorage.seeded) return;
			sessionStorage.seeded = 1;
			for (const [key, value] of Object.entries(items)) localStorage.setItem(`liwa.${key}`, JSON.stringify(value));
		}, { lang: "en", form: trip, order: ["almaha-cafe"], screen: "home" });
		await page.clock.setFixedTime(new Date("2026-12-19T10:00:00+04:00")); // a day the festival has events
		await page.goto("/#home");
		const card = page.locator(".trip-card");
		await expect(card).toContainText("15:30");
		await card.getByRole("button", { name: "Open my day" }).click();
		await expect(page.locator("#main .ticket")).toBeVisible();
		// the festival's events that day, names only
		await expect(page.locator("#main .events")).toContainText("Nitro Circus");
		await expect(page.locator("#main .events")).not.toContainText(/\d{1,2}:\d{2}/);
		await page.locator("#nav .home-mark").click();
		await expect(page.locator(".trip-card")).toBeVisible();
		await expect(page.getByRole("button", { name: "End my trip" })).toHaveCount(0);
	});
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: the headline in the page stays put when the app starts`, async ({ page }) => {
		await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { window.firstTag = document.querySelector(".sky-tag"); }));
		await page.goto(`/?lang=${lang}`);
		await expect(page.locator("#screen .door, [data-screen=home] h1").first()).toBeAttached();
		await page.waitForTimeout(500); // long enough for the app to have drawn its own
		expect(await page.evaluate(() => window.firstTag.isConnected && window.firstTag === document.querySelector(".sky-tag"))).toBe(true);
	});
}
