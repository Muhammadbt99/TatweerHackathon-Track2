// What is open when you get there (food.html), "Before the sand" on My day, and a ride between any two places.
import { expect, test } from "@playwright/test";
import { chooseTrain, LANGS, openApp, words } from "./helpers.js";

const at = (page, when) => page.clock.setFixedTime(new Date(`${when}+04:00`));
const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);

for (const by of ["train", "car", "bus", "taxi", "tour"])
	for (const day of ["", "&day=long"])
		test(`the example day by ${by}${day && ", a long one"} has the made-up cafe and one "I'm coming"`, async ({ page }) => {
			await page.goto(`/?demo=1&by=${by}${day}&lang=en#day`);
			await expect(page.locator("#main .ticket")).toContainText("Rimal Cafe");
			await expect(page.locator("#main [data-coming]")).toHaveCount(1);
			// "3 min to spare" is for a train or a bus: a driver has nothing to miss
			await expect(page.locator("#main .stub-facts")).toHaveCount(["train", "bus"].includes(by) ? 1 : 0);
		});

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: the open places come first, the closed ones are folded, and another time changes both`, async ({ page }) => {
		await at(page, "2026-12-26T10:00:00"); // a Saturday morning
		await page.goto(`/food.html?lang=${lang}`);
		const more = page.locator("#more"), shut = more.locator("details");
		await expect(more.locator("> .eat li").first()).toHaveText(/00:00/); // Asmaa Restaurant, 06:00 to midnight, the nearest
		await expect(shut.locator("summary")).toHaveText(say("food.openShut").trim() + " 3");
		await expect(shut).toContainText("16:00"); // when Zorba Snacks, Sables Cafe and Liwa Village open
		await expect(more.locator("> .eat .eat-open.closed")).toHaveCount(0);
		await page.selectOption("#open-when", "1020"); // 17:00
		await expect(more.locator("> .eat .eat-open.open")).toHaveCount(9);
		await expect(shut).toHaveCount(0);
		await expect(page.locator("#open-when")).toBeFocused();
		await more.locator('.eat-call[href*="asmaa"]').click(); // the words to say, for the time chosen here
		await expect(page.locator(".car-say p")).toContainText("17:00");
		await expect(page.locator("#body a.big")).toHaveAttribute("href", "tel:+97128822299");
		await expect(page.locator("#ask")).toBeHidden();
		await page.goBack();
		expect(await noSideways(page)).toBeLessThanOrEqual(0);
	});

	test(`${lang}: by car My day has Before the sand; by train with no dune it does not`, async ({ page }) => {
		await page.goto(`/?demo=1&by=car&lang=${lang}#day`);
		await expect(page.locator("#main .sand select")).toBeHidden(); // one line until you open it
		await page.locator("#main .sand summary").click();
		await expect(page.locator("#main .sand select")).toBeVisible();
		await expect(page.locator('#main .sand a[href="tel:999"]')).toBeVisible();
		await page.goto("about:blank");
		await page.goto(`/?demo=1&lang=${lang}#day`);
		await expect(page.locator("#main .ticket .stop").first()).toBeVisible();
		await expect(page.locator("#main .sand")).toHaveCount(0);
	});

	test(`${lang}: a passenger is not told to fill the tank or bring a second car`, async ({ page }) => {
		await page.goto(`/?demo=1&by=taxi&lang=${lang}#day`);
		const [driver, passenger] = await page.evaluate(async () => {
			const { sandCard } = await import("/js/before-sand.js");
			return [true, false].map((drives) => { const card = sandCard({ place: { en: "Tal Moreeb", ar: "تل مرعب" }, drives }); return [card.open, card.querySelectorAll(".sand-tips li").length, card.querySelectorAll(".sand-shops, .sand-rescue").length, card.querySelectorAll('a[href="tel:999"]').length]; });
		});
		expect(driver).toEqual([true, 5, 2, 1]);
		expect(passenger).toEqual([false, 3, 0, 1]);
	});

	test(`${lang}: by bus, 15:30 to 19:20, the festival is in the day, by taxi, and there is time to spare`, async ({ page }) => {
		await page.goto(`/?demo=1&by=bus&lang=${lang}#day`);
		await expect(page.locator("#main .ticket")).toContainText(lang === "en" ? "Liwa Village" : "قرية ليوا");
		await expect(page.locator("#main .ticket")).toContainText(lang === "en" ? "min by taxi" : "بالتاكسي");
		await expect(page.locator("#main .stub-facts p")).toHaveCount(2); // minutes to spare, and what the taxis cost
		await expect(page.locator("#main .notice.fest")).toHaveCount(0);
	});

	test(`${lang}: by bus, "Get a ride" asks for one from the bus station, and the demo sends nothing`, async ({ page }) => {
		const sent = [];
		page.on("request", (r) => { if (r.method() !== "GET") sent.push(r.url()); });
		await page.goto(`/?demo=1&by=bus&lang=${lang}#day`);
		await page.locator("#main .actions .side").first().click();
		const ride = page.locator("#sheet .any-ride");
		await expect(ride.locator('[data-key="from"]')).toHaveValue("mezairaa-bus");
		await ride.locator("button.big").click();
		await expect(ride.locator(".any-mine li")).toHaveCount(1);
		expect(sent).toEqual([]);
	});
}

test("drivers see rides from anywhere only when somebody asked", async ({ page }) => {
	await at(page, "2026-12-26T10:00:00");
	let trips = [];
	await page.route("**/api/rides", (route) => route.fulfill({ json: { ok: true, rides: [], trips } }));
	await page.goto("/drivers.html?lang=en");
	await expect(page.locator(".driver-trains li").first()).toBeVisible();
	await expect(page.locator("#rides > *")).toHaveCount(0);
	trips = [{ date: "2026-12-26", at: 1020, from: "mezairaa-bus", to: "tal-moreeb", people: 5, cars: 2, groups: 1 }];
	await page.reload();
	await expect(page.locator("#rides li")).toHaveCount(1);
	await expect(page.locator("#rides li")).toContainText("5 people");
});

for (const lang of LANGS) test(`${lang}: a place with only a phone gets the words to say, and they change with the language`, async ({ page }) => {
	const say = words(lang);
	await at(page, "2026-12-26T10:00:00");
	await openApp(page, lang);
	await chooseTrain(page, lang); // 15:30 to 19:20: Liwa Dates Shop is in the day
	await page.getByRole("button", { name: say("tell") }).first().click();
	const sheet = page.locator("dialog[open]");
	await expect(sheet.locator(".message")).toContainText(/\d\d:\d\d/);
	await expect(sheet).toContainText(say("tellCall"));
	await expect(sheet.locator("a.big")).toHaveAttribute("href", "tel:+97128820300");
	await sheet.getByRole("button", { name: lang === "en" ? "العربية" : "English" }).click();
	await expect(sheet.locator(".message")).toContainText(lang === "en" ? "السلام عليكم" : "Hello!");
	expect(await noSideways(page)).toBeLessThanOrEqual(0);
	if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/call-${lang}.png` });
});

test("the message to a friend never gives a time before the plan heads home", async ({ page }) => {
	const plan = (date) => ({ station: "liwa", by: "car", date, arrive: "12:00", depart: "20:00", people: 2, backBefore: 30 });
	for (const [date, words] of [["2026-12-26", "back by 20:00."], ["2026-12-27", "back by 20:00 on Sun"]]) {
		await page.addInitScript((form) => { localStorage.setItem("liwa.form", JSON.stringify(form)); Object.defineProperty(navigator, "share", { value: undefined }); }, plan(date));
		await page.clock.setFixedTime(new Date("2026-12-26T01:50:00+04:00"));
		await page.goto("/?lang=en#train");
		await page.reload();
		await page.locator("#main form.tray button.big").click();
		if (!await page.locator(".sand[open]").count()) await page.locator(".sand summary").click();
		await page.locator(".sand").getByRole("button", { name: "Tell someone" }).click();
		await expect(page.locator(".sand textarea")).toHaveValue(new RegExp(words));
	}
});

test("by bus there are no times to tap: the form says to type the ticket's, and plans from them", async ({ page }) => {
	await page.goto("/?demo=1&lang=en#way");
	await page.getByRole("button", { name: "Bus", exact: true }).click();
	await expect(page.locator("#time-arrive")).toHaveClass("typed");
	await expect(page.locator("main")).toContainText("Type the times on your ticket");
	await page.locator("#time-arrive").fill("11:30");
	await page.locator("#time-depart").fill("19:00");
	await page.getByRole("button", { name: "Plan my day" }).click();
	await expect(page.locator(".ticket")).toContainText("11:30");
});
