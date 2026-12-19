// A visitor says they need a ride; a driver sees it on the page for businesses. And the owner's what-if sum.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { peopleText } from "../../js/words.js";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	const say = words(lang);

	test(`${lang}: ask for a ride and take it back, in the demo`, async ({ page }) => {
		await openApp(page, lang, "day");
		await page.getByRole("button", { name: say("book"), exact: true }).first().click();
		const card = page.locator("#sheet .ride-ask");
		await card.getByRole("button").click();
		await expect(card.getByRole("status")).toHaveText(say("rideAsk.sentDemo"));
		const { violations } = await new AxeBuilder({ page }).include("#sheet .ride-ask").analyze();
		expect(violations).toEqual([]);
		await card.getByRole("button", { name: say("rideAsk.undo") }).click();
		await expect(card.getByRole("status")).toHaveText("");
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});

	test(`${lang}: after asking, one tap shows the drivers' page with your group counted in`, async ({ page, context }) => {
		await context.route("https://api.open-meteo.com/**", (route) => route.abort());
		await openApp(page, lang, "day");
		await page.getByRole("button", { name: say("book"), exact: true }).first().click();
		const card = page.locator("#sheet .ride-ask"), see = card.getByRole("link", { name: say("rideAsk.see") });
		await expect(see).toBeHidden();
		await card.getByRole("button").click();
		expect((await see.boundingBox()).height).toBeGreaterThanOrEqual(44);
		const [board] = await Promise.all([context.waitForEvent("page"), see.click()]);
		const rows = board.locator("#rides li");
		await expect(rows).toHaveCount(3);
		await expect(rows.first()).toContainText(peopleText(15, lang)); // the example's 11, and these 4
		await expect(board.locator(".ride-mine")).toHaveCount(1);
		await expect(rows.first().locator(".ride-mine")).toContainText(peopleText(4, lang));
		await expect(board.locator("#rides .demo-tag")).toBeVisible();
		await expect(board.locator("#rides")).toBeInViewport();
		const { violations } = await new AxeBuilder({ page: board }).include("#asks").analyze();
		expect(violations).toEqual([]);
		expect(await board.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		await card.getByRole("button", { name: say("rideAsk.undo") }).click();
		await expect(see).toBeHidden();
	});

	test(`${lang}: the long demo day's train counts too, and a train that never runs is left out`, async ({ page, context }) => {
		await context.route("https://api.open-meteo.com/**", (route) => route.abort());
		await page.goto(`/?demo=1&day=long&lang=${lang}#day`);
		await page.getByRole("button", { name: say("book"), exact: true }).first().click();
		await page.locator("#sheet .ride-ask button").click();
		const [board] = await Promise.all([context.waitForEvent("page"), page.locator("#sheet .ride-ask-see").click()]);
		await expect(board.locator("#rides .mine")).toContainText("09:20");
		for (const ride of ["2026-12-19.nowhere.930.4", "2026-12-19.liwa.1000.4", "2027-12-19.liwa.930.4", "%3Cb%3E"]) {
			await board.goto(`/business.html?demo=1&lang=${lang}&ride=${ride}#rides`);
			await expect(board.locator("#rides li")).toHaveCount(3);
			await expect(board.locator(".ride-mine")).toHaveCount(0);
		}
	});

	test(`${lang}: drivers see rides wanted, and an owner sees what it is worth`, async ({ page }) => {
		await page.route("https://api.open-meteo.com/**", (route) => route.abort());
		await page.goto(`/business.html?demo=1&lang=${lang}`);
		const rides = page.locator("#rides");
		await expect(rides.locator(".demo-tag")).toHaveText(say("wish.example"));
		await expect(rides.locator("li")).toHaveCount(3);
		await expect(rides.locator("li").first()).toContainText("15:30");
		const worth = page.locator(".worth"), big = worth.locator(".worth-answer strong");
		const one = await big.textContent();
		await worth.locator("#worth-share").fill("5");
		await expect(big).not.toHaveText(one);
		await worth.locator("#worth-sale").fill("25");
		await expect(big).toContainText(lang === "ar" ? "درهم" : "Dh");
		const money = await big.textContent();
		await page.locator("#days button").nth(1).click(); // another day: what you typed stays
		await expect(worth.locator("#worth-sale")).toHaveValue("25");
		await expect(big).toHaveText(money);
		const { violations } = await new AxeBuilder({ page }).include("#worth").include("#asks").include("#jump").analyze();
		expect(violations).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("drivers stop seeing a ride when the trip changes or ends, on the real server", async ({ page }) => {
	page.on("dialog", d => d.accept());
	const base = new URL(test.info().project.use.baseURL ?? "http://localhost:8000").origin;
	await page.goto("/?lang=en");
	const date = await page.evaluate(async (back) => {
		const { addDays, dubaiDate } = await import("/js/time.js");
		const { save } = await import("/js/store.js");
		const day = addDays(dubaiDate(Date.now()), back); // each project has its own day: they share one server
		save("form", { station: "liwa", date: day, people: 5, arrive: "15:30", depart: "19:20", backBefore: 30 });
		return day;
	}, test.info().project.name.length - 8); // 1 and 4 days ahead, both with trains
	const wanted = async () => (await (await page.request.get(`${base}/api/rides`)).json()).rides.filter(r => r.date === date);
	const ask = async () => {
		await page.locator(".actions .side").first().click();
		await page.locator(".ride-ask button").click();
		await expect(page.locator(".ride-ask-said")).not.toHaveText("");
		await page.keyboard.press("Escape");
	};
	await page.goto("/?lang=en&again=1#day");
	await ask();
	expect(await wanted()).toEqual([{ date, station: "liwa", train: 930, people: 5, cars: 2 }]);
	const board = await page.context().newPage(); // what a driver sees, not the demo
	await board.route("https://api.open-meteo.com/**", (route) => route.abort());
	await board.goto("/business.html?lang=en#rides");
	await expect(board.locator("#rides .demo-tag")).toHaveCount(0);
	await expect(board.locator("#rides li").filter({ hasText: "5 people" }).filter({ hasText: "15:30" }).first()).toBeVisible();
	await expect(board.locator("#rides .ride-mine")).toHaveText("Your group is counted here: 5 people"); // this phone asked
	await board.close();
	await page.evaluate(async () => { const { app } = await import("/js/app.js"); app.form.arrive = "16:45"; app.keepPlan(); });
	await expect.poll(wanted).toEqual([]);
	await ask();
	expect((await wanted()).length).toBe(1);
	await page.evaluate(async () => { const { app } = await import("/js/app.js"); app.endTrip(); });
	await expect.poll(wanted).toEqual([]);
});
