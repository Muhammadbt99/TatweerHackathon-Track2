// Host anything: a host makes a gathering, a guest on another phone answers, and the host's screen counts them.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, words } from "./helpers.js";

const HOST = `g=${"e".repeat(16)}&key=${"e".repeat(32)}`;
const fits = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const clean = async page => expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: host, guest and host again, on two phones`, async ({ page, browser }) => {
		await page.goto(`/together.html?lang=${lang}`);
		await page.getByRole("link", { name: say("together.make") }).click();
		await page.getByRole("button", { name: say("together.form.send") }).click();
		await expect(page.locator("#news")).toHaveText(say("together.wrong.title")); // says what is missing, and where
		// The limit is said only to someone who goes over it, and goes away when they shorten it.
		const name = page.locator("form input[type=text]").nth(0);
		await name.fill("a".repeat(60));
		await expect(page.locator("#news")).toHaveText("");
		await name.fill("a".repeat(61));
		await expect(page.locator("#news")).toHaveText(say("together.wrong.titleLong"));
		await expect(page.locator("#news")).toBeInViewport();
		await page.getByRole("button", { name: say("together.form.send") }).click();
		await expect(page.locator("#news")).toHaveText(say("together.wrong.titleLong"));
		await name.fill("Farm <b>morning</b>");
		await expect(page.locator("#news")).toHaveText("");
		await page.locator("form input[type=text]").nth(1).fill("The gate");
		await page.locator("form textarea").first().fill("20 chairs");
		await clean(page);
		expect(await fits(page)).toBeLessThanOrEqual(0);
		await page.getByRole("button", { name: say("together.form.send") }).click();
		await expect(page.locator(".to-total strong")).toHaveText("0");
		await expect(page.locator("h1")).toHaveText("Farm <b>morning</b>");
		const link = page.url().split("&key=")[0];

		const phone = await browser.newPage();
		await phone.goto(link);
		await phone.getByRole("button", { name: new RegExp(say("together.ask.more")) }).first().click();
		await phone.getByRole("button", { name: say("together.needs.lift") }).click();
		await phone.getByText(say("together.ask.else"), { exact: true }).click(); // the rest wait behind a tap, and both answers are kept
		await phone.getByRole("button", { name: say("together.needs.steps") }).click();
		await phone.getByRole("button", { name: new RegExp(`${say("together.ask.more")}.*chairs`) }).click();
		await phone.getByRole("button", { name: say("together.ask.send") }).click();
		await expect(phone.locator(".to-done")).toBeVisible();

		await expect(page.locator(".to-total strong")).toHaveText("3"); // by itself, with no reload
		await expect(page.locator(".to-pick li")).toHaveCount(1); // which train to meet, how many people, how many cars
		await expect(page.locator(".to-pick li")).toContainText(say("together.host.car1"));
		await expect(page.locator(".to-totals").nth(1)).toContainText(say("together.needs.steps"));
		await page.locator(".to-group").click();
		await expect(page.locator(".to-group")).toHaveAttribute("aria-pressed", "true");
		await phone.reload();
		await phone.getByRole("button", { name: say("together.ask.cancel") }).click();
		await expect(page.locator(".to-total strong")).toHaveText("0");

		await page.getByRole("button", { name: say("together.statuses.off") }).click();
		await page.getByRole("button", { name: say("together.host.tell") }).click();
		await expect(page.locator("#news")).toHaveText(say("together.host.told"));
		await phone.reload();
		await expect(phone.locator(".to-status")).toContainText(say("together.statuses.off"));
		await expect(phone.locator(".to-ask")).toHaveCount(0);
		await phone.goto(`${link}&key=${"0".repeat(32)}`); // a guest cannot open the host's screen
		await phone.reload();
		await expect(phone.locator("#page")).toContainText(say("together.problem.key"));
		await phone.close();
	});

	test(`${lang}: the example works and sends nothing`, async ({ page }) => {
		const sent = [];
		page.on("request", r => { if (r.url().includes("/api/")) sent.push(r.url()); });
		await page.goto(`/together.html?demo=1&lang=${lang}#${HOST}`);
		await expect(page.locator("#example")).toBeVisible();
		await expect(page.locator(".to-total strong")).toHaveText("40");
		await clean(page);
		expect(await fits(page)).toBeLessThanOrEqual(0);
		await page.emulateMedia({ media: "print" }); // the poster: its name, when, where and the code
		await expect(page.locator(".to-invite .qr-svg")).toBeVisible();
		await expect(page.locator("h1")).toBeVisible();
		await expect(page.locator(".to-live")).toBeHidden();
		await page.emulateMedia({ media: "screen" });
		await page.getByRole("button", { name: say("together.host.guest") }).click();
		await expect(page.locator(".to-ask")).toBeVisible();
		await clean(page);
		expect(await fits(page)).toBeLessThanOrEqual(0);
		await page.getByRole("button", { name: say("together.ask.send") }).click();
		await expect(page.locator(".to-count")).toContainText("42");
		await page.goBack();
		await expect(page.locator(".to-total strong")).toHaveText("42");
		expect(sent).toEqual([]);
	});
}

for (const lang of LANGS) {
	const say = words(lang);
	test(`${lang}: a host sees the last train home while choosing the time, and so does the guest`, async ({ page }) => {
		await page.clock.setFixedTime(new Date("2026-12-24T10:00:00Z"));
		await page.goto(`/together.html?lang=${lang}#new`);
		const home = page.locator(".to-home");
		await page.locator("input[type=date]").fill("2026-12-26");
		await page.locator("input[type=time]").fill("18:00");
		await expect(home).toContainText("00:55");
		await expect(home).toContainText("00:25");
		await clean(page);
		await page.locator("select").selectOption("");
		await expect(home).toHaveCount(0); // not near a station: nothing to say
		await page.locator("select").selectOption("liwa");
		if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/host-${lang}.png`, fullPage: true });
		await page.locator("form input[type=text]").nth(0).fill("Iftar");
		await page.locator("form input[type=text]").nth(1).fill("The hall");
		await page.getByRole("button", { name: say("together.form.send") }).click();
		await expect(home).toContainText("00:55");
		const link = page.url().split("&key=")[0];
		await page.goto("about:blank");
		await page.goto(link);
		await expect(page.locator(".to-ask")).toBeVisible();
		await expect(home).toContainText("00:55");
		expect(await fits(page)).toBeLessThanOrEqual(0);
	});
}

test("What’s on names the festival’s events today, and only while it is on", async ({ page }) => {
	await page.route("**/api/gatherings", (route) => route.fulfill({ json: { ok: true, gatherings: [] } }));
	await page.clock.setFixedTime(new Date("2026-12-26T16:30:00+04:00"));
	await page.goto("/together.html?lang=en");
	await expect(page.locator(".to-fest")).toContainText("At the Liwa Festival today");
	await expect(page.locator(".to-fest")).toContainText("Liwa Drift");
	await expect(page.locator(".to-fest")).not.toContainText("Fitness tour"); // that is on the 29th
	await expect(page.locator(".to-cards")).not.toContainText("Nothing public yet");
	await page.clock.setFixedTime(new Date("2027-01-04T16:30:00+04:00"));
	await page.reload();
	await expect(page.locator(".to-cards")).toContainText("Nothing public yet");
	await expect(page.locator(".to-fest")).toHaveCount(0);
});
