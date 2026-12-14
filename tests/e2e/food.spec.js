// Local businesses: an owner adds theirs in a few taps (mine.html) and sees its visitors; a visitor sees
// it on food.html with the menu, directions, call and WhatsApp; a QR code's link opens that menu.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SHOP = { id: "0123456789abcdef", name: "Umm Saeed Kitchen", kind: "stall", about: "Fresh luqaimat", lat: 23.1401, lon: 53.7712,
	station: "liwa", cover: null, phone: "+971501234567", whatsapp: "+971501234567",
	menu: [{ name: "Luqaimat", nameAr: "لقيمات", price: 10, photo: null }, { name: "Karak", nameAr: null, price: 2, photo: null }],
	today: { status: "open", soldOut: [1] } };

test.use({ geolocation: { latitude: 23.1401, longitude: 53.7712 }, permissions: ["geolocation"] });

test("an owner adds a business with a name, one tap for the place and a phone, then sees its counts", async ({ page }) => {
	await page.goto("/mine.html?lang=en");
	await page.getByLabel("Business name").fill("Test Kitchen");
	await page.getByRole("radio", { name: "Stall" }).click();
	await page.getByRole("button", { name: /I am at my business now/ }).click();
	await expect(page.locator(".own-where")).toContainText("km from Liwa station");
	await page.getByLabel("Phone (optional)").fill("٠٥٠ ١٢٣ ٤٥٦٧"); // Arabic digits are fine
	await expect(page.getByLabel("WhatsApp number")).toHaveCount(0); // same number: one box
	await page.getByPlaceholder("Item").fill("Luqaimat");
	await page.getByPlaceholder("Dh").fill("10");
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page.locator(".own-status")).toContainText("Waiting for our check");
	await expect(page.locator(".own-later")).toHaveText("Counts start once visitors can see it."); // no zeros before anyone can see it
	await expect(page.locator("#lede")).toBeHidden();
	await expect(page.locator("#paper .qr-svg")).toHaveCount(1); // ready to print
	const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("liwa.listing")));
	expect(kept.id).toMatch(/^[0-9a-f]{16}$/);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("a QR code's link opens that business's menu, and counts the scan; visitors get directions and WhatsApp", async ({ page }) => {
	const counted = [];
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [SHOP] }) }));
	await page.route("**/api/listings/*/seen", async (route) => {
		counted.push(route.request().postDataJSON().what);
		await route.fulfill({ contentType: "application/json", body: '{"ok":true}' });
	});
	await page.goto(`/food.html?lang=en&src=qr#${SHOP.id}`);
	const card = page.locator(".food-card");
	await expect(card.locator("h2")).toHaveText("Umm Saeed Kitchen");
	await expect(card.locator(".menu li")).toHaveCount(2); // opened at once
	await expect(card.locator(".menu-price").first()).toHaveText("Dh 10");
	await expect(card.locator(".food-today")).toHaveText("Open now");
	await expect(card.locator(".menu li").nth(1)).toContainText("Sold out today");
	await expect(card.getByRole("button", { name: "One more Karak" })).toHaveCount(0); // sold out: nothing to add
	// an order: two luqaimat, the total, and the train from the visitor's plan, ready in WhatsApp
	await page.evaluate(() => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: "2099-01-01", arrive: "15:30", depart: "19:20", people: 2 })));
	await card.getByRole("button", { name: "One more Luqaimat" }).click();
	await card.getByRole("button", { name: "One more Luqaimat" }).click();
	await expect(card.locator(".basket-sum")).toHaveText("2 items · Dh 20");
	const order = decodeURIComponent((await card.getByRole("link", { name: "Order on WhatsApp" }).getAttribute("href")).split("text=")[1]);
	expect(order).toContain("2 × Luqaimat: Dh 20");
	expect(order).toContain("Total: Dh 20");
	expect(order).toContain("I am coming on the 15:30 train");
	await expect(card.getByRole("link", { name: "Directions" })).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=23.1401,53.7712");
	await expect(card.getByRole("link", { name: "WhatsApp", exact: true })).toHaveAttribute("href", /^https:\/\/wa\.me\/971501234567\?text=/);
	await expect(page.locator(".food-more-list li").first()).toBeVisible(); // more places from the map, below
	await expect.poll(() => counted.sort()).toEqual(["menu", "scan", "view"]);
	await card.getByRole("link", { name: "Order on WhatsApp" }).evaluate((a) => a.addEventListener("click", (e) => e.preventDefault())); // stay here
	await card.getByRole("link", { name: "Order on WhatsApp" }).click();
	await expect.poll(() => counted.includes("order")).toBe(true);
	// no share sheet (a computer): the link is copied and the visitor stays on the page
	await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.evaluate(() => { Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
	await card.getByRole("button", { name: "Share" }).click();
	await expect(page.locator("#status")).toHaveText("Link copied. Paste it in any chat.");
	await expect.poll(() => counted.includes("share")).toBe(true); // a visitor's share is counted for the owner
	expect(page.url()).toContain("food.html");
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("Home and Now lead to the food near the station", async ({ page }) => {
	await page.goto("/?lang=en");
	await expect(page.getByRole("link", { name: /Food near the station/ })).toHaveAttribute("href", "food.html?lang=en");
	await page.goto(`/food.html?lang=ar#${SHOP.id}`);
});

test("in Arabic, menu items show their Arabic names", async ({ page }) => {
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [SHOP] }) }));
	await page.route("**/api/listings/*/seen", (route) => route.fulfill({ contentType: "application/json", body: '{"ok":true}' }));
	await page.goto(`/food.html?lang=ar#${SHOP.id}`);
	await expect(page.locator(".menu-name").first()).toContainText("لقيمات");
	await expect(page.locator(".menu-name").nth(1)).toContainText("Karak"); // no Arabic name given: the one we have
});
