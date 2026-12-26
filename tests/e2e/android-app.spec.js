// The Android app's download on Home: offered to everyone except on an iPhone, and never inside the app itself.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	test(`[${lang}] Home offers the Android app, and the link gives a real file`, async ({ page }) => {
		const w = words(lang);
		await openApp(page, lang, "home");
		await expect(page.locator(".app-link")).toBeInViewport({ ratio: 1 }); // seen without scrolling
		await page.getByRole("button", { name: w("android.open") }).click();
		const link = page.locator("#sheet").getByRole("link", { name: w("android.get") });
		await expect(link).toBeVisible();
		const file = await page.request.get(new URL(await link.getAttribute("href"), page.url()).href);
		expect(file.headers()["content-type"]).toBe("application/vnd.android.package-archive");
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect((await new AxeBuilder({ page }).include("#sheet").analyze()).violations).toEqual([]);
	});
}

test("not offered on an iPhone", async ({ browser, baseURL }) => {
	const context = await browser.newContext({ baseURL, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" });
	const page = await context.newPage();
	await page.goto("/?lang=en");
	await expect(page.locator(".home-foot")).toBeVisible();
	await expect(page.locator(".app-link")).toHaveCount(0);
	await context.close();
});

test("not offered inside the app, also after moving to another page and back", async ({ page }) => {
	await page.addInitScript(() => { if (!sessionStorage.seen) { sessionStorage.seen = "1"; Object.defineProperty(document, "referrer", { value: "android-app://org.technebula.qadimoon/" }); } });
	await openApp(page, "en", "home");
	const button = page.locator(".app-link");
	await expect(button).toHaveCount(0);
	await page.goto("/taxi.html?lang=en");
	await openApp(page, "en", "home");
	await expect(page.locator(".home-foot")).toBeVisible();
	await expect(button).toHaveCount(0);
});
