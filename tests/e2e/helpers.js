// Shared by the browser tests: the words, the two languages, and the steps through the app.
import { expect } from "@playwright/test";
import { t } from "../../js/words.js";

export const LANGS = ["en", "ar"];
export const TRIP_SCREENS = ["train", "day", "now"]; // the visitor's three steps
export const SCREENS = ["home", ...TRIP_SCREENS];  // Home has its own spec: tests/e2e/home.spec.js

// The app's own words, so a test never breaks just because someone fixed a sentence.
export const words = (lang) => (key) => t(key, {}, lang);

// Open the app in demo mode (a pretend clock, nothing saved) on a screen, in a language.
// With no #screen the app opens on Home, so we always say which screen we want.
export async function openApp(page, lang, screen = "train") {
	await page.goto(`/?demo=1&lang=${lang}#${screen}`);
	await waitForScreen(page, lang, screen);
}

// The screen is ready when the page says which language and screen it shows, and its content is drawn.
export async function waitForScreen(page, lang, screen) {
	await expect(page.locator("html")).toHaveAttribute("lang", lang);
	await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
	await expect(page.locator("body")).toHaveAttribute("data-screen", screen);
	const mark = { home: "#main .home .door", train: "#main form.tray", day: "#main .ticket .stop", now: "#main .now .rows li" }[screen];
	await expect(page.locator(mark).first()).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	await settle(page);
}

// Wait for the slide-ins and fades to end, so axe never measures a colour half way through a fade.
// (The endless ones, such as the moving view in the train window, are left alone.)
export const settle = (page) =>
	page.evaluate(() =>
		Promise.all(
			document
				.getAnimations({ subtree: true })
				.filter((a) => a.effect.getComputedTiming().iterations !== Infinity)
				.map((a) => a.finished.catch(() => {})),
		),
	);

// "My train": pick the two trains on the demo day, then plan.
export async function chooseTrain(page, lang, { arrive = "15:30", depart = "19:20" } = {}) {
	const w = words(lang);
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: arrive, exact: true }).click();
	await expect(page.locator("#time-arrive")).toHaveValue(arrive);
	await chips.nth(1).getByRole("button", { name: depart, exact: true }).click();
	await expect(page.locator("#time-depart")).toHaveValue(depart);
	await page.getByRole("button", { name: w("planIt") }).click();
}

// The whole way: My train -> My day -> Now, by pressing the buttons a visitor would.
export async function walkToNow(page, lang) {
	const w = words(lang);
	await openApp(page, lang);
	await chooseTrain(page, lang);
	await waitForScreen(page, lang, "day");
	// a day already started for the same trip offers the way back to it instead
	await page.getByRole("button", { name: w("start") }).or(page.getByRole("button", { name: w("backToNow"), exact: true })).click();
	await waitForScreen(page, lang, "now");
}

// Anything the page says is wrong: console errors, uncaught exceptions, files that failed to load.
export function watchProblems(page) {
	const problems = [];
	// The weather comes from another site. When it is down the app goes on without it, so that is not a fault of ours.
	const weather = (url) => new URL(url || "about:blank").hostname === "api.open-meteo.com";
	page.on("console", (message) => {
		if (message.type() === "error" && !weather(message.location().url)) problems.push(`console: ${message.text()}`);
	});
	page.on("pageerror", (error) => problems.push(`exception: ${error.message}`));
	page.on("response", (response) => {
		if (response.status() >= 400 && !weather(response.url())) problems.push(`${response.status()}: ${response.url()}`);
	});
	page.on("requestfailed", (request) => weather(request.url()) || problems.push(`failed: ${request.url()} ${request.failure()?.errorText}`));
	return problems;
}

export const horizontalOverflow = (page) =>
	page.evaluate(() => ({ scrollWidth: document.scrollingElement.scrollWidth, innerWidth }));
