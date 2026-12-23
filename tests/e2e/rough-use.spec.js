// What people do by accident: a double tap, a browser that blocks storage, odd links, a trip planned during another.
import { expect, test } from "@playwright/test";
import { chooseTrain, openApp, waitForScreen, words } from "./helpers.js";

const w = words("en");

test("a double tap on Plan my day stays on My day", async ({ page }) => {
	await openApp(page, "en");
	await page.evaluate((name) => {
		const named = (text) => [...document.querySelectorAll("#main button")].find((b) => b.textContent.trim() === text);
		named(name[0]).click();
		return new Promise((done) => {
			const wait = () => { const next = named(name[1]); if (next) { next.click(); done(); } else requestAnimationFrame(wait); };
			wait();
		});
	}, [w("planIt"), w("start")]);
	await waitForScreen(page, "en", "day");
	await page.getByRole("button", { name: w("start") }).click(); // and a real tap still starts the day
	await waitForScreen(page, "en", "now");
});

test("a double tap on They came marks them once, and the stage keeps its language after a reload", async ({ page }) => {
	await page.goto("/stage.html?demo=1&lang=en");
	const phone = page.frameLocator("#phone"), cafe = page.frameLocator("#cafe");
	await phone.getByRole("button", { name: w("planIt") }).click();
	await phone.locator("[data-coming]").first().click();
	await phone.locator(".coming-sheet > .big").click();
	if (page.viewportSize().width < 900) await page.locator("#show-cafe").click();
	await page.locator("#guide-ready").click();
	await page.locator("#guide-skip").click();
	const mark = cafe.locator("#lines .line:not(.blank) .mark").first();
	await expect(mark).toContainText(w("board.theyCame"));
	await page.waitForTimeout(800); // the line itself has just arrived
	await mark.dblclick({ delay: 20 });
	await expect(mark).toContainText(w("board.undo"));
	await page.waitForTimeout(900);
	await expect(mark).toContainText(w("board.undo"));
	await mark.click(); // later, on purpose: undone
	await expect(mark).toContainText(w("board.theyCame"));
	// the little train never stands on the name beside it
	if (page.viewportSize().width >= 900) {
		const [name, line] = [await page.locator("#from").boundingBox(), await page.locator(".track .line").boundingBox()];
		expect(line.x).toBeGreaterThanOrEqual(name.x + name.width);
		expect(line.width).toBeGreaterThanOrEqual(60);
		expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	}
	await page.locator("#lang").click();
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});

test("with the browser's storage blocked, the app and the board still open", async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }));
	await page.goto("/?lang=en#train");
	await expect(page.locator("#main form.tray")).toBeVisible();
	await page.goto("/board.html?lang=en");
	await expect(page.locator("html")).toHaveAttribute("data-started", "1");
});

for (const path of ["/?lang=ar", "/food.html?lang=ar", "/mine.html?lang=ar", "/ask.html?lang=ar", "/trip.html?lang=ar"]) {
	test(`the language you choose is still there after a reload: ${path}`, async ({ page }) => {
		await page.goto(path);
		await expect(page.locator("html")).toHaveAttribute("lang", "ar");
		await page.locator("#lang").click();
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await page.reload();
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});
}

test("links with odd endings open Home or the list, not an error", async ({ page }) => {
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto("/?lang=constructor#constructor");
	await expect(page.locator("#main .home")).toBeVisible();
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await page.goto("/food.html?lang=en#%");
	await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
	expect(errors).toEqual([]);
});

test("Home goes back to the day you started, whatever you plan next", async ({ page }) => {
	await page.goto("/?lang=en#train");
	await expect(page.locator("#main form.tray")).toBeVisible();
	await page.evaluate(() => {
		const trip = { station: "liwa", date: "2026-12-26", arrive: 930, depart: 1160, backBefore: 30, people: 2 };
		localStorage.setItem("liwa.day", JSON.stringify({ trip, stops: [], leaveBy: 1130, leaveStation: 945, left: 0, skipped: [] }));
		localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: "2026-12-30", arrive: "15:30", depart: "19:20", people: 2 }));
	});
	await page.goto("/?lang=en#home");
	await page.reload();
	await expect(page.locator(".trip-card-when")).toContainText("26 Dec");
});

test("one phone adds one view a day, and one report", async ({ page }) => {
	const sent = [];
	const shop = { id: "0123456789abcdef", name: "Umm Saeed Kitchen", kind: "stall", about: "", lat: 23.1401, lon: 53.7712, station: "liwa", cover: null,
		phone: "+971501234567", whatsapp: "+971501234567", menu: [{ name: "Karak", nameAr: null, price: 2, photo: null }], today: { status: null, soldOut: [] } };
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [shop] }) }));
	await page.route("**/api/listings/*/*", (route) => { sent.push(route.request().url().split("/").at(-1) + " " + (route.request().postDataJSON().what ?? "")); return route.fulfill({ contentType: "application/json", body: '{"ok":true}' }); });
	page.on("dialog", (dialog) => dialog.accept());
	await page.goto(`/food.html?lang=en#${shop.id}`);
	const report = page.locator(".food-report").first();
	await report.click();
	await expect.poll(() => sent.filter((x) => x.startsWith("report")).length).toBe(1);
	await page.reload();
	await expect(page.locator("#list .food-card")).toBeVisible();
	await report.click();
	await expect(page.locator("#status")).not.toBeEmpty();
	expect(sent.filter((x) => x.startsWith("report")).length).toBe(1);
	expect(sent.filter((x) => x === "seen menu").length).toBe(1);
	// four buttons in a row on a phone: "WhatsApp" stays in one piece
	const lines = await page.locator(".food-go .food-btn", { hasText: "WhatsApp" }).evaluate((b) => { const r = document.createRange(); r.selectNodeContents(b); return { wide: b.scrollWidth - b.clientWidth }; });
	expect(lines.wide).toBeLessThanOrEqual(0);
});
