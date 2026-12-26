// Live numbers (the proof, the replay, and real counts with zeros included) and the owner's train reminders, in both languages.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: the live numbers come from the server, and fit the screen`, async ({ page }) => {
		const answered = page.waitForResponse("**/api/numbers");
		await page.goto(`/numbers.html?lang=${lang}`);
		expect((await answered).status()).toBe(200);
		await expect(page.locator(".num")).toHaveCount(6); // taps are held back until enough cafes join
		await expect(page.locator(".num").first()).toContainText(say("numbers.agreed"));
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
	});

	test(`${lang}: "Run it now" replays every train on this device, and the chips recount it`, async ({ page }) => {
		await page.goto(`/numbers.html?lang=${lang}`);
		const run = page.locator("#replay-run"), said = page.locator("#replay-said"), chips = page.locator("#replay-chips button");
		await expect(run).toHaveText(say("proof.run"));
		await expect(said).toBeEmpty(); // no number before it has been worked out
		await expect(page.locator("#replay-bar")).toBeHidden();
		await run.focus();
		await page.keyboard.press("Enter");
		await expect(run).toHaveText(say("proof.again"), { timeout: 60_000 });
		await expect(run).toBeFocused();
		const share = async () => parseInt(await said.locator("strong").textContent(), 10);
		const shares = [];
		for (const chip of await chips.all()) {
			await chip.click();
			await expect(chip).toHaveAttribute("aria-pressed", "true");
			shares.push(await share());
			expect((await chip.boundingBox()).height).toBeGreaterThanOrEqual(44);
		}
		expect(shares).toHaveLength(4);
		expect(shares[0]).toBe(100); // the planner never suggests a day that is late as planned
		expect(shares).toEqual([...shares].sort((a, b) => b - a));
		await expect(page.locator("#replay-bar")).toBeVisible();
		await page.locator("#lang").click(); // the answer stays, in the other language
		expect(await share()).toBe(shares[3]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		const { violations } = await new AxeBuilder({ page }).include("main").analyze();
		expect(violations).toEqual([]);
	});

	test(`${lang}: the people, the businesses and what is new, with links that open`, async ({ page, request }) => {
		await page.goto(`/numbers.html?lang=${lang}`);
		await expect(page.locator("#proof-people li")).toHaveCount(2);
		await expect(page.locator("#proof-wrote blockquote")).toHaveText(say("proof.wrote.quote"));
		await expect(page.locator("#proof-businesses h3")).toHaveText([say("proof.businesses.farm"), /Sables|سابلز/, say("proof.businesses.honey")]);
		await expect(page.locator("#proof-fresh a")).toHaveCount(17);
		await page.locator("#proof-fresh summary").click();
		for (const link of await page.locator("#proofs a").all()) {
			expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
			const href = await link.getAttribute("href");
			if (!href.startsWith("https:")) expect((await request.get(`/${href}`)).status(), href).toBe(200);
		}
	});

	test(`${lang}: the page fits a 320 px phone`, async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`/numbers.html?lang=${lang}`);
		await expect(page.locator("#proof-fresh a")).toHaveCount(17);
		await page.locator("#proof-fresh summary").click();
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});

	test(`${lang}: with no connection it says so and shows no numbers`, async ({ page }) => {
		await page.route("**/api/numbers", (route) => route.abort());
		await page.goto(`/numbers.html?lang=${lang}`);
		await expect(page.locator("#status")).toHaveText(say("wish.offline"));
		await expect(page.locator(".num")).toHaveCount(0);
	});

	test(`${lang}: an owner gets this week's trains as a calendar file`, async ({ page }) => {
		await page.goto(`/business.html?demo=1&lang=${lang}`);
		const file = page.waitForEvent("download");
		await page.locator("#print-remind summary").click();
		await page.getByRole("button", { name: say("trainCal.button") }).click();
		const text = readFileSync(await (await file).path(), "utf8");
		const events = text.match(/BEGIN:VEVENT/g).length;
		expect(events).toBeGreaterThan(7);
		expect(text.match(/TRIGGER:-PT30M/g).length).toBe(events);
		expect(new Set(text.match(/^UID:.*/gm)).size).toBe(events);
		await expect(page.locator(".cal-said")).toHaveText(say("trainCal.made"));
	});

	test(`${lang}: a visitor's calendar alarms: a file on a phone, Google Calendar on a computer`, async ({ page }) => {
		await openApp(page, lang, "now");
		await page.getByRole("button", { name: say("alarms"), exact: true }).click();
		const computer = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
		if (computer) { await expect(page.locator("#sheet").getByRole("button", { name: say("addGoogle") })).toBeVisible(); return; }
		const file = page.waitForEvent("download");
		await page.locator("#sheet").getByRole("button", { name: say("addAlarms") }).click();
		expect(readFileSync(await (await file).path(), "utf8").match(/BEGIN:VALARM/g)).toHaveLength(2);
		await expect(page.locator("#sheet")).toBeHidden();
	});
}

test("a tap is not lost when the counts arrive while the finger is down", async ({ page }) => {
	let arrive;
	const held = new Promise((resolve) => { arrive = resolve; });
	await page.route("**/api/numbers", async (route) => { await held; await route.continue(); });
	await page.goto("/numbers.html?lang=en");
	await expect(page.locator("#proof-morning, #proof-businesses").first()).toBeVisible();
	await page.locator("#proof-fresh summary").click();
	const link = page.locator('#proof-fresh a[href*="#own"]');
	await link.scrollIntoViewIfNeeded();
	await link.hover();
	await page.mouse.down();
	arrive();
	await expect(page.locator("#nums .num").first()).toBeAttached();
	await page.mouse.up();
	await expect(page).toHaveURL(/business\.html.*#own/);
});

test("what is new is one tap from Try every side, and each line opens on the thing itself", async ({ page }) => {
	await page.goto("/try.html?lang=en");
	await page.locator("#fresh").click();
	await expect(page.locator("#proof-fresh")).toBeInViewport();
	await page.locator('#proof-fresh a[href*="#own"]').click();
	await expect(page.locator("#own select")).toBeInViewport();
	await page.goto("/numbers.html?lang=en");
	await page.locator("#proof-fresh summary").click();
	await page.locator('#proof-fresh a[href*="at=16:05"]').click(); // the pretend day, at the cafe's door
	await page.locator(".shut-ask").click();
	await expect(page.locator(".shut-card")).toBeVisible();
	await page.goto("/food.html?demo=1&lang=en");
	await expect(page.locator("main")).toContainText("Food left today");
});
