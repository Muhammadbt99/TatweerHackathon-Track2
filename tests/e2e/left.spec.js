// Food left today: an owner puts it up on mine.html, changes the number and takes it down; visitors see it at
// the top of food.html until its time. In the demo, made-up examples show it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SIX = new Date("2026-12-19T18:00:00+04:00");
const LEFT = { date: "2026-12-19", what: "Chicken machboos", n: 5, price: 10, until: "21:00" };
const SHOP = { id: "0123456789abcdef", name: "Umm Saeed Kitchen", kind: "stall", about: "Fresh luqaimat", lat: 23.1401, lon: 53.7712,
	station: "liwa", cover: null, phone: "+971501234567", whatsapp: "+971501234567", menu: [], today: { status: null, soldOut: [] }, checkFirst: false, left: LEFT };
const noSide = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test("visitors see what is left, with the price, the time and WhatsApp, and it goes at its time", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.clock.install({ time: SIX });
	const other = { ...SHOP, id: "f".repeat(16), name: "Far Kitchen", station: "madinat-zayed" };
	await page.route("**/api/listings", (route) => route.fulfill({ json: { ok: true, listings: [SHOP, other] } }));
	await page.route("**/api/listings/*/seen", (route) => route.fulfill({ json: { ok: true } }));
	await page.goto("/food.html?lang=en&station=liwa");
	const card = page.locator("#left .left-card");
	await expect(card).toHaveCount(1); // only this station's
	await expect(card.getByRole("heading", { name: "Chicken machboos" })).toBeVisible();
	await expect(card).toContainText("Umm Saeed Kitchen");
	await expect(card).toContainText("Dh 10 each");
	await expect(card).toContainText("5 portions");
	await expect(card).toContainText("until 21:00");
	const chat = new URL(await card.getByRole("link", { name: /WhatsApp/ }).getAttribute("href"));
	expect(chat.pathname).toBe("/971501234567");
	expect(chat.searchParams.get("text")).toContain("Chicken machboos");
	expect(await noSide(page)).toBe(true);
	expect((await new AxeBuilder({ page }).include("#left").analyze()).violations).toEqual([]);
	await page.clock.fastForward("03:01:00");
	await expect(card).toHaveCount(0);
	await expect(page.locator("#list .food-card")).toHaveCount(1); // the business itself stays
});

test("an owner puts food up, changes the number and takes it down", async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.clock.install({ time: SIX });
	const zero = { today: 0, days14: 0 };
	const own = { ok: true, shown: true, listing: { ...SHOP, left: null }, counts: Object.fromEntries(["view", "scan", "menu", "directions", "share", "order"].map((w) => [w, zero])) };
	const sent = [];
	await page.route(`**/api/listings/${SHOP.id}`, (route) => route.fulfill({ json: own }));
	await page.route(`**/api/listings/${SHOP.id}/left`, (route) => {
		const body = route.request().method() === "PUT" ? route.request().postDataJSON() : null;
		sent.push(body);
		return route.fulfill({ json: body ? { ok: true, left: { date: "2026-12-19", ...body } } : { ok: true } });
	});
	await page.addInitScript((id) => localStorage.setItem("liwa.listing", JSON.stringify({ id, key: "secret" })), SHOP.id);
	await page.goto("/mine.html?lang=en");
	const box = page.getByRole("region", { name: "Food left today" });
	await box.getByRole("button", { name: "Show it to visitors" }).click();
	await expect(page.locator("#status")).toHaveText("Write what food is left.");
	await expect(box.getByLabel("What is left?")).toBeFocused();
	await box.getByLabel("What is left?").fill("Chicken machboos");
	await box.getByLabel("Portions").fill("5");
	await box.getByLabel("Until").fill("21:00");
	await box.getByLabel("Free").check();
	await expect(box.getByLabel("Price for one (Dh)")).toBeDisabled();
	await box.getByRole("button", { name: "Show it to visitors" }).click();
	await expect(box).toContainText("Free · until 21:00");
	await expect(page.locator("#status")).toHaveText("Visitors see it now.");
	await box.getByRole("button", { name: "One less portion" }).click();
	await expect(box.locator(".left-n")).toHaveText("4 portions");
	await expect.poll(() => sent.at(-1)).toEqual({ what: "Chicken machboos", n: 4, price: 0, until: "21:00" });
	expect(await noSide(page)).toBe(true);
	expect((await new AxeBuilder({ page }).include(".own-left").analyze()).violations).toEqual([]);
	await box.getByRole("button", { name: "All gone, take it down" }).click();
	await expect(box.getByLabel("What is left?")).toBeVisible();
	await expect(page.locator("#status")).toHaveText("Taken down.");
	expect(sent.at(-1)).toBeNull();
});

test("the demo shows made-up examples of it, in both languages, with nobody to contact", async ({ page }) => {
	for (const [lang, tag, dir] of [["en", "Example: made up", "ltr"], ["ar", "مثال: خيالي", "rtl"]]) {
		await page.goto(`/food.html?demo=1&lang=${lang}&station=liwa`);
		await expect(page.locator("html")).toHaveAttribute("dir", dir);
		await expect(page.locator("#left .left-card")).toHaveCount(2);
		await expect(page.locator("#left .demo-tag")).toHaveText([tag, tag]);
		await expect(page.locator("#left").getByRole("link")).toHaveCount(0);
	}
});

test("outside the demo, no made-up food is at the top", async ({ page }) => {
	await page.route("**/api/listings", (route) => route.fulfill({ json: { ok: true, listings: [] } }));
	await page.goto("/food.html?lang=en&station=liwa");
	await expect(page.locator("#wishes summary")).toBeVisible();
	await expect(page.locator("#left .left-card, #examples .food-card")).toHaveCount(0);
});
