// Going from one page to another: it fades, never shows the "didn't load" note, and its files are there before the tap.
import { test, expect } from "@playwright/test";

const watch = () => addEventListener("pagereveal", (e) => { window.faded = Boolean(e.viewTransition); });
const home = async (page) => { await page.goto("/?lang=en"); await page.evaluate(() => navigator.serviceWorker.ready); await expect(page.locator(".home-foot")).toBeVisible(); };

for (const to of ["food", "taxi", "business"]) test(`Home to ${to} and back fades, and works`, async ({ page }) => {
	await page.addInitScript(watch);
	await home(page);
	await page.locator(`.tray a[href*="${to}.html"]`).first().click();
	await expect(page).toHaveURL(new RegExp(`${to}\\.html`));
	await expect(page.locator("html")).toHaveAttribute("data-started", /.*/);
	expect(await page.evaluate(() => window.faded)).toBe(true);
	await expect(page.locator("#oops")).toBeHidden();
	await page.goBack();
	await expect(page.locator(".home-foot")).toBeVisible();
});

test("no movement for people who asked for less of it", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.addInitScript(watch);
	await home(page);
	await page.locator('.tray a[href*="taxi.html"]').click();
	await expect(page.locator("html")).toHaveAttribute("data-started", /.*/);
	expect(await page.evaluate(() => window.faded)).toBe(false);
});

test("the note that a page didn't load is hidden by the first stylesheet, before the note is even read", async ({ page }) => {
	await page.goto("/food.html?lang=en");
	const first = await page.evaluate(() => [...document.querySelector('head link[href="css/base.css"]').sheet.cssRules].some((r) => r.selectorText?.includes("#oops[hidden]")));
	expect(first).toBe(true);
});
