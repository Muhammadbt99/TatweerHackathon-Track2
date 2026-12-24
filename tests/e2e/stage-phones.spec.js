// "Fill the train": the big screen shows stage.html's QR code, and other people's phones (other browsers) scan it.
import { expect, test } from "@playwright/test";
import { peopleText, t } from "../../js/words.js";
import { seriousProblems } from "./board-helpers.js";
import { horizontalOverflow } from "./helpers.js";

const PHONE = { width: 390, height: 844 };

async function openHall(page, lang, w) {
	await page.goto(`/stage.html?demo=1&lang=${lang}`);
	await page.getByRole("button", { name: w("hall.open") }).click();
	const code = page.locator("#hall").getByRole("img");
	await expect(code).toHaveAttribute("aria-label", /&live=1/);
	return (await code.getAttribute("aria-label")).match(/http\S+/)[0];
}

async function getOn(browser, href, lang, people) {
	const w = (key, values = {}) => t(key, values, lang);
	const other = await browser.newContext({ viewport: PHONE, locale: lang === "ar" ? "ar-AE" : "en-GB" }), phone = await other.newPage();
	await phone.goto(href);
	await phone.locator(".join-people").getByRole("button", { name: String(people), exact: true }).click();
	await phone.getByRole("button", { name: w("join.send") }).click();
	await expect(phone.locator(".stamp")).toHaveText(w("join.onTrain"));
	return phone;
}

for (const lang of ["en", "ar"]) {
	const w = (key, values = {}) => t(key, values, lang);
	test(`[${lang}] phones fill the train, the cafe hears, and its answer reaches every phone`, async ({ page, browser }, testInfo) => {
		test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
		const problems = [];
		page.on("pageerror", (e) => problems.push(e.message));
		const href = await openHall(page, lang, w), hall = page.locator("#hall"), shot = (name) => page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
		await expect(hall.locator("#hall-go")).toBeDisabled(); // nobody yet
		await shot("1-empty");

		const first = await getOn(browser, href, lang, 5), second = await getOn(browser, href, lang === "ar" ? "en" : "ar", 3);
		await expect(hall.locator(".hall-count [role=status]")).toHaveText(peopleText(8, lang));
		await expect(hall.locator(".coach i.lit")).toHaveCount(8);
		await expect(first.locator(".join-news")).toContainText(peopleText(8, lang), { timeout: 6000 });
		await page.waitForTimeout(800);
		await shot("2-on");
		await first.reload(); // a phone that lost the page still knows its tap
		await expect(first.locator(".stamp")).toHaveText(w("join.onTrain"));

		await hall.locator("#hall-go").click();
		await expect(hall).toHaveAttribute("data-step", "left", { timeout: 6000 });
		await expect(hall.locator(".cup")).toHaveCount(8);
		await expect(first.locator(".stamp")).toHaveText(w("onBoard"), { timeout: 6000 });
		await page.waitForTimeout(1800);
		await shot("3-knows");
		await hall.locator("#hall-ready").click();
		await expect(first.locator(".stamp")).toHaveText(w("cafeReady"), { timeout: 6000 });
		await expect(second.locator("body")).toHaveClass(/ready/, { timeout: 6000 });
		await page.waitForTimeout(1800);
		await shot("4-ready");
		await first.screenshot({ path: testInfo.outputPath("5-phone.png") });

		// the same people are on the cafe's own board, and its button shows the answer
		await hall.getByRole("button", { name: w("hall.board") }).click();
		const train = page.frameLocator("#cafe").locator(".trains .next, .trains .in").filter({ hasText: peopleText(8, lang) });
		await expect(train).toHaveCount(1);
		await expect(train.locator(".ready")).toHaveAttribute("aria-pressed", "true");
		await page.waitForTimeout(1200);
		await shot("6-board");
		await train.locator(".ready").click(); // taken back
		await expect(first.locator(".stamp")).toHaveText(w("onBoard"), { timeout: 6000 });

		await first.getByRole("button", { name: w("cancelVisit") }).click();
		await expect(page.frameLocator("#cafe").locator("#lines .line:not(.blank)")).toHaveCount(1, { timeout: 5000 });
		// "Start again": everybody gets off, and the phones can tap once more
		await page.locator("#again").click();
		await expect(second.locator(".join-send")).toBeVisible({ timeout: 6000 });
		await expect(page.frameLocator("#cafe").locator("#lines .line:not(.blank)")).toHaveCount(0);
		expect(problems).toEqual([]);
		await first.context().close();
		await second.context().close();
	});

	test(`[${lang}] "New code" opens an empty train with another code`, async ({ page }) => {
		await openHall(page, lang, w);
		const hall = page.locator("#hall");
		const code = () => hall.getByRole("img").first().getAttribute("aria-label");
		const before = await code();
		await hall.getByRole("button", { name: w("hall.fresh") }).click();
		await expect.poll(code).not.toBe(before);
		await expect(hall).toBeVisible();
		await expect(hall.locator("#hall-go")).toBeVisible();
	});

	test(`[${lang}] the train fits every screen, and passes axe`, async ({ page }, testInfo) => {
		await openHall(page, lang, w);
		const hall = page.locator("#hall");
		await page.evaluate(() => document.fonts.ready);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		for (const part of [".hall-ticket", "#hall-go", ".hall-foot", ".hall-main h2"]) await expect(hall.locator(part)).toBeInViewport({ ratio: 1 });
		const box = async (part) => hall.locator(part).boundingBox();
		expect((await box("#hall-go")).y + (await box("#hall-go")).height).toBeLessThanOrEqual((await box(".hall-train")).y + 2);
		expect(await seriousProblems(page), "serious or critical accessibility problems").toBe("");
		await page.screenshot({ path: testInfo.outputPath("fits.png") });
	});

	test(`[${lang}] with no server, the code still works inside this browser`, async ({ page }, testInfo) => {
		test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
		await page.route("**/api/rooms/**", (route) => route.abort());
		await page.goto(`/stage.html?demo=1&lang=${lang}`);
		await page.getByRole("button", { name: w("hall.open") }).click();
		await expect(page.locator("#qr-box")).toContainText(w("audience.demoOnly"));
		await expect(page.locator("#qr-box").getByRole("img")).not.toHaveAttribute("aria-label", /live=1/);
	});
}

test("a phone that taps just before the big screen is back gets on, and is not told the code has expired", async ({ page, browser }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
	const w = (key) => t(key, {}, "en"), href = await openHall(page, "en", w);
	const other = await browser.newContext({ viewport: PHONE, locale: "en-GB" }), phone = await other.newPage();
	let gone = 0;
	await phone.route("**/api/rooms/**", (route) => (route.request().method() === "PUT" && gone++ < 1 ? route.fulfill({ status: 404, json: { ok: false } }) : route.continue()));
	await phone.goto(href);
	await phone.getByRole("button", { name: w("join.send") }).click();
	await expect(phone.locator(".stamp")).toHaveText(w("join.onTrain"), { timeout: 8000 });
	await expect(phone.locator(".join-problem")).toHaveCount(0);
	// a code that is really over still says so
	await phone.unroute("**/api/rooms/**");
	const late = await other.newPage();
	await late.goto(href.replace(/room=\w+/, `room=${"0".repeat(16)}`));
	await late.getByRole("button", { name: w("join.send") }).click();
	await expect(late.locator(".join-problem")).toBeVisible({ timeout: 15000 });
	await other.close();
});

test("reloading the big screen keeps the phones that scanned", async ({ page, browser }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
	const w = (key) => t(key, {}, "en");
	const phone = await getOn(browser, await openHall(page, "en", w), "en", 4);
	await page.reload();
	await page.getByRole("button", { name: w("hall.open") }).click();
	await expect(page.locator("#hall .hall-count [role=status]")).toHaveText(peopleText(4, "en"), { timeout: 5000 });
	await phone.context().close();
});

test("a tap lost on the way is sent again and counted once, and the phone doesn't download the whole app", async ({ page, browser }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
	const w = (key) => t(key, {}, "en"), href = await openHall(page, "en", w);
	const other = await browser.newContext({ viewport: PHONE, locale: "en-GB" }), phone = await other.newPage();
	let puts = 0;
	// the first tap reaches our server but its answer is lost; the second never arrives
	await phone.route("**/api/rooms/**", async (route) => {
		if (route.request().method() !== "PUT" || ++puts > 2) return route.continue();
		if (puts === 1) await route.fetch();
		return route.abort();
	});
	await phone.goto(href);
	await phone.locator(".join-people").getByRole("button", { name: "3", exact: true }).click();
	await phone.getByRole("button", { name: w("join.send") }).click();
	await expect(phone.locator(".stamp")).toHaveText(w("join.onTrain"), { timeout: 12000 });
	expect(puts).toBe(3);
	await expect(page.locator("#hall .hall-count [role=status]")).toHaveText(peopleText(3, "en"), { timeout: 5000 });
	expect(await phone.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
	await other.close();
});

test("Start again works while the train is pulling out, and after our server has lost the room", async ({ page, browser }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop-1280", "the big screen");
	const w = (key, values = {}) => t(key, values, "en"), hall = page.locator("#hall"), again = hall.getByRole("button", { name: w("stage.again") });
	const href = await openHall(page, "en", w);
	await getOn(browser, href, "en", 4);
	await expect(hall.locator(".hall-count [role=status]")).toHaveText(peopleText(4, "en"));
	await hall.locator("#hall-go").click();
	await page.waitForTimeout(900);
	await again.click();
	await page.waitForTimeout(4000);
	await expect(hall).toHaveAttribute("data-step", "boarding"); // it does not leave empty a moment later

	// the laptop slept: the room is gone until it is opened again
	let open = false;
	await page.route("**/api/rooms/**", async (route) => {
		const path = new URL(route.request().url()).pathname;
		if (route.request().method() === "POST" && !path.endsWith("/step")) open = true;
		if (!open) return route.fulfill({ status: 404, json: { ok: false } });
		await route.continue();
	});
	await again.click();
	await expect.poll(() => open, { timeout: 8000 }).toBe(true);
	await getOn(browser, href, "en", 2);
	await expect(hall.locator(".hall-count [role=status]")).toHaveText(peopleText(2, "en"), { timeout: 8000 });
});
