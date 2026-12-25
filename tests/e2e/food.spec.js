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
	await page.getByLabel("Same number on WhatsApp").uncheck(); // a shop phone that isn't on WhatsApp
	await page.getByLabel("WhatsApp number").fill("050 765 4321");
	const saved = page.waitForRequest((r) => r.url().endsWith("/api/listings") && r.method() === "POST");
	await expect(page.getByPlaceholder("Item")).toBeHidden(); // everything optional waits behind one tap
	const more = page.locator(".own-more summary");
	await more.click();
	await page.getByPlaceholder("Item").fill("Luqaimat");
	await page.getByPlaceholder("Dh").fill("ten");
	await more.click();
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page.getByPlaceholder("Dh")).toBeVisible(); // what is wrong is never hidden
	await page.getByPlaceholder("Dh").fill("10");
	await page.getByRole("button", { name: "Add an item" }).click(); // the form is drawn again, and stays open
	await expect(page.getByPlaceholder("Item").first()).toHaveValue("Luqaimat");
	await page.getByRole("button", { name: "Save" }).click();
	expect((await saved).postDataJSON().whatsapp).toBe("050 765 4321");
	await expect(page.locator(".own-status")).toContainText("Waiting for our check");
	await expect(page.locator(".own-tiles, .own-today-box, .left-form")).toHaveCount(0); // nothing that visitors cannot see yet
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
	const card = page.locator("#list .food-card");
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
	expect(order).not.toContain("take home");
	await card.getByRole("button", { name: "To take home" }).click(); // ready for the train home instead
	await expect(card.getByRole("button", { name: "To take home" })).toHaveAttribute("aria-pressed", "true");
	const home = new URL(await card.getByRole("link", { name: "Order on WhatsApp" }).getAttribute("href")).searchParams.get("text");
	expect(home).toMatch(/My train leaves at \d\d:\d\d, so I must be at the station by \d\d:\d\d/);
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
	await expect(page.getByRole("link", { name: /Where to eat/ })).toHaveAttribute("href", "food.html?lang=en");
	await page.goto(`/food.html?lang=ar#${SHOP.id}`);
});

test("in Arabic, menu items show their Arabic names", async ({ page }) => {
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [SHOP] }) }));
	await page.route("**/api/listings/*/seen", (route) => route.fulfill({ contentType: "application/json", body: '{"ok":true}' }));
	await page.goto(`/food.html?lang=ar#${SHOP.id}`);
	await expect(page.locator(".menu-name").first()).toContainText("لقيمات");
	await expect(page.locator(".menu-name").nth(1)).toContainText("Karak"); // no Arabic name given: the one we have
});

test("with no real listings, made-up examples show a menu and the WhatsApp message, and say they are made up", async ({ page }) => {
	await page.route("**/api/listings", route => route.fulfill({ json: { ok: true, listings: [] } }));
	const seen = [];
	page.on("request", r => { if (r.url().includes("/seen")) seen.push(r.url()); });
	await page.goto("/food.html?lang=en&station=liwa");
	await expect(page.locator("#examples .food-card").first()).toBeHidden(); // real places first
	await page.locator("#examples summary").click();
	const first = page.locator("#examples .food-card").first();
	await expect(first.locator(".food-body > h2")).toHaveText("Bait Al Rutab Kitchen");
	await expect(first.locator(".demo-tag")).toHaveText("Example: made up");
	await expect(first.getByRole("link")).toHaveCount(0); // no directions, call or WhatsApp to a place that does not exist
	await first.getByRole("button", { name: "Menu" }).click();
	const sheet = first.getByRole("dialog", { name: "Bait Al Rutab Kitchen" });
	await expect(sheet.locator(".menu img")).toHaveCount(4); // a picture for every dish, and each one loads
	await expect(sheet.locator(".menu-tag")).toHaveText("Example: made up");
	for (const img of await sheet.locator(".menu img").all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate(i => i.naturalWidth)).toBeGreaterThan(0); }
	await first.getByRole("button", { name: "One more Chicken machboos" }).click();
	await expect(first.locator(".example-message")).toContainText("1 × Chicken machboos: Dh 35");
	await sheet.getByRole("button", { name: "Close" }).click();
	await expect(sheet).toBeHidden();
	await expect(page.locator("#status")).toHaveText("");
	expect(seen).toEqual([]); // examples count nothing
});

test("enough real listings, and the examples go", async ({ page }) => {
	const listings = [1, 2, 3].map(i => ({ ...SHOP, id: `${i}`.repeat(16), name: `Shop ${i}` }));
	await page.route("**/api/listings", route => route.fulfill({ json: { ok: true, listings } }));
	await page.goto("/food.html?lang=en&station=liwa");
	await expect(page.locator("#list .food-card")).toHaveCount(3);
	await expect(page.locator("#examples .food-card")).toHaveCount(0);
});

test("a visitor taps what they couldn't find: only the station and the choice are sent, and owners see the count", async ({ page }) => {
	const sent = [];
	await page.route("**/api/wishes", route => {
		if (route.request().method() === "POST") sent.push(route.request().postDataJSON());
		return route.continue();
	});
	await page.goto("/food.html?lang=en&station=liwa");
	const coffee = page.getByRole("button", { name: "Coffee or karak" });
	await expect(coffee).toBeHidden(); // one line until it is wanted
	await page.getByText("Not here? Tell Liwa").click();
	await coffee.click();
	await expect(page.locator(".wish-said")).toHaveText("Thank you. Owners can see it now.");
	await expect(coffee).toHaveAttribute("aria-pressed", "true");
	await coffee.click(); // once is enough
	await page.locator("#lang").click(); // a redraw (another language) still knows it was sent
	await page.getByRole("button", { name: "قهوة أو كرك" }).click();
	expect(sent).toEqual([{ station: "liwa", what: "coffee" }]);
	await page.locator("#lang").click();
	await page.goto("/business.html?lang=en");
	const board = page.locator("#wishes");
	await expect(board.locator("h2")).toHaveText("What visitors couldn’t find (last 14 days)");
	await expect(board.locator("li").filter({ hasText: "Coffee or karak" })).toContainText("Liwa");
	await expect(board.locator(".demo-tag")).toHaveCount(0);
});

test("not here: a taxi and dates give a real number or shop at once, even when nothing can be sent", async ({ page }) => {
	await page.route("**/api/wishes", route => route.abort());
	await page.goto("/food.html?lang=en&station=liwa");
	await page.locator("#wishes summary").click();
	await page.getByRole("button", { name: "A taxi" }).click();
	await expect(page.locator(".wish-help a[href='tel:600535353']")).toBeVisible();
	await page.getByRole("button", { name: "Dates to take home" }).click();
	await expect(page.locator(".wish-help")).toContainText("Liwa Dates");
	await page.getByRole("button", { name: "A toilet" }).click();
	await expect(page.locator(".wish-help")).toBeEmpty(); // we know of none near the station, so we say nothing
});

test("the wish buttons and the examples pass an accessibility check, in Arabic too", async ({ page }) => {
	await page.route("**/api/listings", route => route.fulfill({ json: { ok: true, listings: [] } }));
	await page.goto("/food.html?lang=ar&station=liwa");
	await page.locator("#wishes summary").click();
	await expect(page.getByRole("button", { name: "قهوة أو كرك" })).toBeVisible();
	await page.locator("#examples summary").click();
	await expect(page.locator("#examples .demo-tag").first()).toHaveText("مثال: خيالي");
	const { violations } = await new AxeBuilder({ page }).include("#examples").include("#wishes").analyze();
	expect(violations).toEqual([]);
});

test("a menu with no photos shows no empty photo boxes", async ({ page }) => {
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [SHOP] }) }));
	await page.goto("/food.html?station=liwa&lang=en");
	const card = page.locator("#list .food-card").first();
	await card.locator(".food-go button[aria-expanded='false']").click();
	await expect(card.locator(".menu li").first()).toBeVisible();
	await expect(card.locator(".menu .menu-dot")).toHaveCount(0);
});

test("La Familia Farm shows as Coming soon, with its two conditions and no way to go there", async ({ page }) => {
	await page.goto("/food.html?lang=en&station=liwa");
	const farm = page.locator('.info-only[data-info="la-familia-farm"]');
	await expect(page.locator("#infoOnly h2")).toHaveText("Coming soon");
	await expect(farm).toContainText("Egg sales are paused for now.");
	await expect(farm).toContainText("Not open to visitors.");
	await expect(farm.locator("a")).toHaveCount(0);
	await page.goto("/food.html?lang=ar&station=liwa");
	await expect(page.locator("#infoOnly h2")).toHaveText("قريبًا");
});

test("a camp can add itself, and visitors see its prices, or no menu button when it lists none", async ({ page }) => {
	await page.goto("/mine.html?lang=en");
	await page.getByLabel("Business name").fill("Test Camp");
	await page.getByRole("radio", { name: "Hotel or camp" }).click();
	await page.getByRole("button", { name: /I am at my business now/ }).click();
	await expect(page.locator(".own-where")).toContainText("km from Liwa station");
	const saved = page.waitForResponse((r) => r.url().endsWith("/api/listings") && r.request().method() === "POST");
	await page.getByRole("button", { name: "Save" }).click();
	expect((await saved).status()).toBe(200);
	const camp = { ...SHOP, id: "0123456789abcde0", name: "Test Camp", kind: "hotel", menu: [], today: null };
	const tour = { ...SHOP, id: "0123456789abcde1", name: "Test Tours", kind: "tour", menu: [{ name: "Dune drive", nameAr: null, price: 200, photo: null }], today: null };
	await page.route("**/api/listings", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, listings: [camp, tour] }) }));
	await page.goto("/food.html?lang=en");
	const card = (name) => page.locator("#list .food-card", { hasText: name });
	await expect(card("Test Camp").locator(".food-kind")).toContainText("Hotel or camp");
	await expect(card("Test Camp").getByRole("button", { name: /Menu|Prices/ })).toHaveCount(0);
	await card("Test Tours").getByRole("button", { name: "Prices" }).click();
	await expect(card("Test Tours").locator(".menu-price")).toHaveText("Dh 200");
	await expect(card("Test Tours").getByRole("button", { name: "Hide prices" })).toBeVisible();
	await expect(card("Test Tours").locator(".stepper, .basket-note")).toHaveCount(0); // prices to read, nothing to order for pick-up
});

test("after opening a cafe's own link, the other station can still be picked", async ({ page }) => {
	for (const id of ["online", "al-dhafra-honey"]) { // the link the honey shop was sent, and its own
		await page.goto(`/food.html?lang=en&x=${id}#${id}`);
		await expect(page.locator(".online-shop.picked h3")).toBeInViewport();
	}
	await page.goto("/food.html?lang=en#sables-cafe-liwa");
	await expect(page.locator(".food-card.joined.picked")).toHaveCount(1);
	const other = page.locator("#stations").getByRole("button", { name: "Madinat Zayed" });
	await other.click();
	await expect(other).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator(".food-card.joined")).toHaveCount(0);
});

const eveningTrip = async (page, link, arrive = "16:45") => {
	await page.addInitScript((arrive) => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date: "2026-12-27", arrive, depart: "21:20", people: 2, backBefore: 30 })), arrive);
	await page.clock.setFixedTime(new Date("2026-12-25T10:00:00+04:00"));
	await page.goto(link);
	await page.locator("#main form.tray button.big").click();
	await expect(page.locator("#main .ticket")).toBeVisible();
};

test("a day at the cafe that joined has a taxi price", async ({ page }) => {
	await eveningTrip(page, "/?go=sables-cafe-liwa&lang=en#train");
	await expect(page.locator("#main .ticket")).toContainText("Sables Cafe Liwa");
	await expect(page.locator("#main")).toContainText("Taxis: about");
});

test("the cafe whose owner agreed comes first among the places to add", async ({ page }) => {
	await eveningTrip(page, "/?lang=en#train", "15:30"); // time for one more
	await page.getByRole("button", { name: "Add a place", exact: true }).first().click();
	await expect(page.locator("#sheet .picks li").first()).toContainText("Sables Cafe Liwa");
	if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/sables-add.png` });
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: the card of a cafe that joined plans a train day around it`, async ({ page }) => {
		await page.goto(`/food.html?lang=${lang}#sables-cafe-liwa`);
		const card = page.locator(".food-card.joined");
		if (process.env.SHOT) { await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(700); await card.screenshot({ path: `${process.env.SHOT}/plan-${lang}.png` }); }
		await card.locator(".joined-plan").click();
		await expect(page.locator("html")).toHaveAttribute("lang", lang);
		await expect(page.locator(".ask-way .goal")).toContainText(lang === "ar" ? "سابلز كافيه ليوا" : "Sables Cafe Liwa");
	});
}

for (const lang of ["en", "ar"]) {
	test(`${lang}: somebody camping finds shops and fuel, and fresh meat gives butchers to call`, async ({ page }) => {
		await page.route("**/api/wishes", (r) => r.fulfill({ json: { ok: true } }));
		await page.goto(`/food.html?station=liwa&lang=${lang}`);
		await page.locator(".stock summary").click();
		await expect(page.locator(".stock .eat li")).toHaveCount(9);
		await expect(page.locator(".stock-group").first()).toHaveAttribute("href", /google\.com\/maps\/search\/EV%20charging/);
		await page.locator("#wishes summary").click();
		await page.locator(".wish-chip").last().click();
		await expect(page.locator(".wish-help a")).toHaveCount(2);
		await expect(page.locator(".wish-help a").first()).toHaveAttribute("href", "tel:+971568053000");
	});
}

test("the link in \"Before the sand\" opens the shops and fuel, already unfolded", async ({ page }) => {
	await page.goto("/?demo=1&by=car&lang=en#day");
	await page.locator(".sand summary").click();
	await page.locator(".sand-shops").click();
	await expect(page.locator(".stock[open] .eat li")).toHaveCount(9);
});

test("by car: distances are from where the day starts, and an order says when, with no train in it", async ({ page }) => {
	await page.route("**/api/listings", route => route.fulfill({ json: { ok: true, listings: [] } }));
	await page.addInitScript(() => localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", by: "car", date: "2099-01-01", arrive: "16:00", depart: "21:00", people: 3 })));
	await page.goto("/food.html?lang=en&station=liwa");
	await expect(page.locator("#more")).not.toContainText("At the station");
	await expect(page.locator("#start-from")).toHaveValue("town-liwa");
	await page.locator("#examples summary").click();
	const first = page.locator("#examples .food-card").first();
	await first.getByRole("button", { name: "Menu" }).click();
	await first.getByRole("button", { name: "One more Chicken machboos" }).click();
	await first.getByRole("button", { name: "To take home" }).click();
	await expect(first.locator(".example-message")).toContainText("any time after 16:00");
	await expect(first.locator(".example-message")).toContainText("I set off home at 21:00");
	await expect(first.locator(".example-message")).not.toContainText("train");
});

test("distances start from the town, the station or the festival", async ({ page }) => {
	await page.clock.install({ time: new Date("2026-12-25T10:00:00Z") });
	await page.goto("/food.html?lang=en");
	const first = page.locator("#more .eat").first();
	await expect(page.locator("#start-from")).toHaveValue("town-liwa"); // no trip saved: most people drive
	await expect(first.locator("li").first()).toContainText("Almaha");
	await page.selectOption("#start-from", "liwa-village");
	await expect(page.locator("#start-from")).toBeFocused();
	await expect(first.locator("li").first()).toContainText("26 km"); // at 2 pm the festival itself is still shut
	await expect(first).toContainText(/Asmaa Restaurant\s*Restaurant · 3\d km/);
	await page.selectOption("#open-when", "1200"); // the other menu keeps it
	await expect(page.locator("#start-from")).toHaveValue("liwa-village");
	await expect(first.locator("li").first()).toContainText("Liwa Festival");
	await page.selectOption("#start-from", "liwa");
	await expect(first).toContainText("At the station");
});
