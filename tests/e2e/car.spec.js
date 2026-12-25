import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { t } from "../../js/words.js";

const errors = new WeakMap();
test.beforeEach(({ page }) => { errors.set(page, []); page.on("pageerror", (e) => errors.get(page).push(e.message)); });
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

for (const lang of ["en", "ar"]) {
	test(`somebody who drives tells the cafe, and its board says by car (${lang})`, async ({ page, context }) => {
		const q = `demo=1&room=car${lang}&lang=${lang}`, byCar = lang === "en" ? "By road" : "بالطريق البري";
		const board = await context.newPage();
		await board.goto(`/board.html?${q}`);
		await page.goto(`/?${q}#home`);
		await page.locator(".door.visit").click();
		await page.locator(".ways [data-way=car]").click();
		await page.locator(".one-cafe").click();
		await expect(page).toHaveURL(/car\.html/);
		await page.goto(`/car.html?${q}`);
		await page.locator('[data-key="people"]').selectOption("5");
		expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
		await page.locator(".join-send").click();
		await expect(page.locator(".join-card")).toContainText(byCar);
		await expect(page.locator(".stamp")).toBeVisible();
		await expect(board.locator("#owner-sum .trains li").filter({ hasText: byCar })).toContainText("5");
		await expect(board.locator("#lines .line:not(.blank)").first()).toContainText(byCar);
		await board.locator("#owner-sum .trains li").filter({ hasText: byCar }).locator(".ready").click();
		await expect(page.locator(".stamp")).toHaveText(lang === "en" ? "They’re ready for you" : "هم جاهزون لاستقبالك");
		await page.locator(".link.wide").click();
		await expect(board.locator("#lines .line:not(.blank)")).toHaveCount(0);
	});
}

test("with no screen on, a real place can still be told: the words to say, and the call", async ({ page }) => {
	await page.route("**/api/boards", (r) => r.fulfill({ json: { ok: true, boards: [] } }));
	const sent = [];
	page.on("request", (r) => { if (r.method() !== "GET") sent.push(r.url()); });
	await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+04:00"));
	await page.goto("/car.html?lang=en");
	await page.locator('[data-key="place"]').selectOption("liwa-dates-store");
	await page.locator('[data-key="at"]').selectOption({ label: "⁦16:30⁩" });
	await page.locator('[data-key="people"]').selectOption("4");
	await expect(page.locator(".car-say p")).toHaveText("Hello! We are coming to Liwa Dates Shop on Sat 26 Dec. 4 people, arriving around 16:30. Is that OK?");
	await expect(page.locator("#body a.big")).toHaveAttribute("href", "tel:+97128820300");
	await expect(page.locator(".join-send")).toHaveCount(0);
	await page.getByRole("button", { name: "العربية" }).click();
	await expect(page.locator(".car-say p")).toContainText("السلام عليكم");
	// shut then: no call to make
	await page.locator('[data-key="at"]').selectOption({ label: "⁦23:00⁩" });
	await expect(page.locator("#body a.big")).toHaveCount(0);
	await expect(page.locator("#body")).toContainText("is closed then");
	// a restaurant from data/eat-hours.json can be told too; the Liwa ones come before Madinat Zayed
	await page.locator('[data-key="place"]').selectOption("asmaa");
	await expect(page.locator("#body a.big")).toHaveAttribute("href", "tel:+97128822299");
	const names = await page.locator('[data-key="place"] option').allTextContents();
	expect(names.findIndex((n) => n.startsWith("Asmaa"))).toBeLessThan(names.findIndex((n) => n.includes("Madinat Zayed")));
	// a place on WhatsApp gets the message written, not sent
	await page.locator('[data-key="place"]').selectOption("al-artaa");
	await expect(page.locator("#body a.big")).toHaveAttribute("href", /^https:\/\/wa\.me\/971501351118\?text=/);
	expect(sent).toEqual([]);
	await expect(page.getByText(/example/i)).toHaveCount(0); // nothing made up outside the demo
	await page.goto("/car.html?demo=1&lang=en");
	await expect(page.locator(".join-send")).toBeVisible();
	await expect(page.locator("#body")).not.toContainText("More than 12");
	await page.locator('[data-key="people"]').selectOption("12");
	await expect(page.locator("#body")).toContainText("More than 12 of you? Call first.");
});

test("closed today, said on the board, reaches a driver before they send", async ({ page, context }) => {
	const q = "demo=1&room=carshut&lang=en", board = await context.newPage();
	await board.goto(`/board.html?${q}`);
	await page.goto(`/car.html?${q}`);
	await expect(page.locator(".join-send")).toBeEnabled();
	await board.locator("summary").filter({ hasText: "Tell visitors about today" }).click();
	await board.getByRole("button", { name: "Closed", exact: false }).first().click();
	await expect(page.locator(".join-send")).toBeDisabled();
	await expect(page.locator("#body")).toContainText("is closed then");
	// open again, a visit is sent, then the cafe fills up: the driver hears it before setting off
	await board.locator('.say[data-status="open"]').click();
	await page.locator(".join-send").click();
	await expect(page.locator(".join-card")).toBeVisible();
	await board.locator('.say[data-status="busy"]').click();
	await expect(page.locator(".join-problem")).toContainText("busy");
});

test("no answer from our server is not called no cafe", async ({ page }) => {
	await page.route("**/api/boards", (r) => r.abort());
	await page.goto("/car.html?lang=en");
	await expect(page.locator('#body a[href^="tel:"]')).toBeVisible(); // a call needs no internet
	await page.locator('[data-key="people"]').selectOption("5");
	await expect(page.locator(".car-say")).toContainText("5 people");
	await page.evaluate(() => dispatchEvent(new Event("online"))); // still no answer: what they chose stays
	await expect(page.locator(".car-say")).toContainText("5 people");
	await expect(page.locator("#body")).not.toContainText("No place has turned its screen on yet.");
});

test("once they came: a review, and another cafe", async ({ page, context }) => {
	const q = "demo=1&room=carcame&lang=en", board = await context.newPage();
	await board.goto(`/board.html?${q}`);
	await page.goto(`/car.html?${q}`);
	await page.locator('[data-key="at"]').selectOption({ index: 0 }); // the next quarter hour
	await page.locator(".join-send").click();
	await expect(page.locator(".stamp")).toBeVisible();
	await board.waitForTimeout(800); // a line that has just changed takes no taps for a moment
	await board.locator("#lines .mark").first().click();
	await expect(page.locator(".review")).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	await page.getByRole("button", { name: "Tell another place" }).click();
	await expect(page.locator(".join-send")).toBeVisible();
});

test("a driver with no signal: it waits, sends itself once, and Don't send means it", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+04:00")); // the cafe is open, whenever this runs
	let up = true;
	const calls = [];
	await page.route("**/api/**", (r) => {
		const path = new URL(r.request().url()).pathname, method = r.request().method();
		if (method !== "GET") calls.push([method, path.split("/").pop(), up]);
		if (!up) return r.abort();
		return r.fulfill({ json: path.endsWith("/boards") ? { ok: true, boards: ["almaha-cafe"] } : { ok: true, says: {}, came: false, ready: false } });
	});
	const online = () => page.evaluate(() => dispatchEvent(new Event("online")));
	await page.goto("/car.html?lang=en");
	await expect(page.locator(".join-send")).toBeVisible();
	up = false;
	await page.reload(); // opened again with no signal: the cafe is still there
	const at = page.locator('[data-key="at"]');
	await at.selectOption({ index: 1 });
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	await page.getByRole("button", { name: "Don’t send" }).click();
	await expect(page.locator("#body")).not.toContainText("Waiting for signal");
	const dropped = calls[0][1];
	up = true;
	await online();
	await expect.poll(() => calls.some(([m, id, ok]) => m === "DELETE" && id === dropped && ok)).toBe(true);
	expect(calls.filter(([m, , ok]) => m === "PUT" && ok)).toHaveLength(0);
	up = false;
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	up = true;
	await online();
	await expect(page.locator(".stamp")).toHaveText("On their board");
	await online();
	expect(calls.filter(([m, , ok]) => m === "PUT" && ok)).toHaveLength(1);
});

test("a driver's tap that waited past its own time is not sent with a new one", async ({ page }) => {
	let up = true;
	const puts = [];
	await page.route("**/api/**", (r) => {
		if (!up) return r.abort();
		if (r.request().method() === "PUT") puts.push(r.request().postDataJSON());
		return r.fulfill({ json: new URL(r.request().url()).pathname.endsWith("/boards") ? { ok: true, boards: ["almaha-cafe"] } : { ok: true, says: {} } });
	});
	await page.clock.install({ time: new Date("2026-12-25T17:05:00+04:00") });
	await page.goto("/car.html?lang=en");
	await page.locator('[data-key="at"]').selectOption({ index: 0 }); // 17:15
	up = false;
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	await page.clock.fastForward("20:00");
	up = true;
	await page.evaluate(() => dispatchEvent(new Event("online")));
	await expect(page.locator("#body")).not.toContainText("Waiting for signal");
	await page.clock.fastForward("01:00");
	expect(puts).toHaveLength(0);
	await expect(page.locator(".join-send")).toHaveText("I’m coming");
});

test("Don't send, pressed while the tap is on its way, takes it back", async ({ page }) => {
	let up = true, slow = false;
	const calls = [];
	await page.route("**/api/**", async (r) => {
		const path = new URL(r.request().url()).pathname, method = r.request().method();
		if (!up) return r.abort();
		if (method === "PUT" && slow) await new Promise((done) => setTimeout(done, 1500));
		if (method !== "GET") calls.push(method);
		return r.fulfill({ json: path.endsWith("/boards") ? { ok: true, boards: ["almaha-cafe"] } : { ok: true, says: {} } });
	});
	await page.goto("/car.html?lang=en");
	await expect(page.locator(".join-send")).toBeVisible();
	up = false;
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	up = slow = true;
	await page.evaluate(() => dispatchEvent(new Event("online")));
	await page.getByRole("button", { name: "Don’t send" }).click();
	await expect.poll(() => calls.includes("PUT") && calls.at(-1) === "DELETE", { timeout: 6000 }).toBe(true);
	await expect(page.locator(".stamp")).toHaveCount(0);
});

test("opened with no signal: it starts by itself later, and never pulls anybody back from another page", async ({ page }) => {
	let up = false;
	await page.route("**/api/**", (r) => (up ? r.fulfill({ json: new URL(r.request().url()).pathname.endsWith("/boards") ? { ok: true, boards: ["almaha-cafe"] } : { ok: true, says: {} } }) : r.abort()));
	await page.goto("/car.html?lang=en");
	await expect(page.locator('#body a[href^="tel:"]')).toBeVisible();
	// the signal is back in the same moment as they tap a link
	await page.evaluate(() => { location.href = "food.html?lang=en"; dispatchEvent(new Event("online")); });
	await expect(page).toHaveURL(/food\.html/);
	await page.waitForTimeout(800);
	expect(page.url()).toContain("food.html");
	await page.goto("/car.html?lang=en");
	await expect(page.locator('#body a[href^="tel:"]')).toBeVisible();
	up = true;
	await page.evaluate(() => dispatchEvent(new Event("online")));
	await expect(page.locator(".join-send")).toBeVisible();
});

// Somebody who drives never needs a train: they plan a day and tell a cafe, and no screen talks about trains.
for (const lang of ["en", "ar"]) {
	const say = (key, vars) => t(key, vars, lang), rail = lang === "en" ? /\btrain|station\b/i : /قطار|المحطة/;
	test(`a driver plans a day and taps “I’m coming” with no train in sight (${lang})`, async ({ page }) => {
		const api = [];
		page.on("request", (r) => { if (r.url().includes("/api/")) api.push(r.url()); });
		await page.goto(`/?demo=1&by=car&lang=${lang}#train`);
		await expect(page.locator(".ways [data-way=car]")).toHaveAttribute("aria-pressed", "true");
		await page.locator("#time-arrive").fill("16:30");
		await page.locator("#time-depart").fill("22:00");
		await expect(page.locator("#main .times")).not.toContainText(rail);
		await page.locator("#main .stick .big").click();
		await expect(page.locator(".ticket")).toBeVisible();
		await expect(page.locator("#main")).not.toContainText(rail);
		await page.locator(".coming").first().click();
		await expect(page.locator("#sheet")).not.toContainText(rail);
		await page.locator("#sheet").getByRole("button", { name: say("send"), exact: true }).click();
		// alone in the demo it is sent all the same, with a way to see the cafe's side, and nothing leaves the browser
		await expect(page.locator("#sheet .stamp")).toBeVisible();
		await expect(page.locator("#sheet a.big")).toHaveAttribute("href", `board.html?demo=1&lang=${lang}`);
		const [board] = await Promise.all([page.waitForEvent("popup"), page.locator("#sheet a.big").click()]);
		await expect(board.locator("#lines .line:not(.blank)")).toHaveCount(1);
		expect(api.filter((u) => /visits|boards/.test(u))).toEqual([]);
	});
}

test("opened at night, it starts at a time when the place is open", async ({ page }) => {
	await page.route("**/api/boards", (r) => r.fulfill({ json: { ok: true, boards: [] } }));
	for (const [now, at] of [["2026-12-26T01:50:00+04:00", "960"], ["2026-12-26T21:50:00+04:00", "1380"]]) { // Sables Cafe, which said yes, comes first: 16:00, or 23:00 tonight
		await page.clock.setFixedTime(new Date(now));
		await page.goto("/car.html?lang=en");
		await expect(page.locator('[data-key="at"]')).toHaveValue(at);
		await expect(page.locator(".join-problem")).toHaveCount(0);
	}
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: a big group asks a real place if there is room for everyone`, async ({ page }) => {
		await page.route("**/api/boards", (r) => r.fulfill({ json: { ok: true, boards: [] } }));
		await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+04:00"));
		await page.goto(`/food.html?station=liwa&lang=${lang}`);
		await page.locator(".stock summary").click();
		await page.locator(".stock-group").last().click();
		await expect(page.locator('[data-key="people"]')).toHaveValue("20");
		await expect(page.locator(".car-say p")).toContainText(lang === "en" ? "20 people, arriving around" : "عددنا: 20");
		await expect(page.locator(".car-say p")).toContainText(lang === "en" ? "Do you have room for all of us?" : "هل لديكم مكان يتسع لنا جميعًا؟");
		await page.locator('[data-key="people"]').selectOption("4");
		await expect(page.locator(".car-say p")).toContainText(lang === "en" ? "Is that OK?" : "هل يناسبكم ذلك؟");
	});
}

for (const lang of ["en", "ar"]) {
	test(`${lang}: Sables Cafe has no phone, so the words are copied and its Instagram opens`, async ({ page, context }) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"]);
		await context.route("**/*instagram.com/**", (r) => r.fulfill({ body: "ok" }));
		await page.route("**/api/boards", (r) => r.fulfill({ json: { ok: true, boards: [] } }));
		await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+04:00"));
		await page.goto(`/car.html?lang=${lang}`);
		const words = await page.locator(".car-say p").textContent();
		expect(words).toContain(lang === "en" ? "Sables Cafe Liwa" : "سابلز كافيه ليوا");
		const [opened] = await Promise.all([context.waitForEvent("page"), page.locator("#body a.big").click()]);
		await opened.waitForLoadState();
		expect(opened.url()).toBe("https://www.instagram.com/sables.cafe/");
		await page.bringToFront();
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(words);
	});
}
