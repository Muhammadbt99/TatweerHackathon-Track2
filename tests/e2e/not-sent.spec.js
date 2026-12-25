// "Not sent yet": Now says so while a tap waits for a signal, and car.html still sends, or cancels, after it was closed.
import { expect, test } from "@playwright/test";
import { LANGS, horizontalOverflow } from "./helpers.js";
import { NOT_SENT_WORDS } from "../../js/not-sent.js";
import { t } from "../../js/words.js";

const CAFE = "almaha-cafe", DATE = "2026-12-26";
const at = (page, when) => page.clock.setFixedTime(new Date(`${DATE}T${when}:00+04:00`));
const online = (page) => page.evaluate(() => dispatchEvent(new Event("online")));

// Our server: `net.up` is the signal, `net.board` what landed.
async function server(page) {
	const net = { up: true, board: new Map(), puts: 0 };
	await page.route("**/api/**", (r) => {
		const path = new URL(r.request().url()).pathname, method = r.request().method(), id = path.split("/").pop();
		if (!net.up) return r.abort();
		if (method === "PUT") { net.board.set(id, r.request().postDataJSON()); net.puts++; }
		if (method === "DELETE") net.board.delete(id);
		return r.fulfill({ json: path.endsWith("/boards") ? { ok: true, boards: [CAFE] } : { ok: true, says: {}, reviews: {}, came: false, ready: false } });
	});
	return net;
}

for (const lang of LANGS) test(`${lang}: Now says "not sent yet", then sends it once, and says "not cancelled yet" too`, async ({ page }) => {
	const words = NOT_SENT_WORDS[lang], net = await server(page);
	await at(page, "15:40");
	await page.goto(`/?lang=${lang}#home`);
	await page.evaluate(([date, cafe]) => {
		const trip = { station: "liwa", date, people: 2, backBefore: 30, arrive: 930, depart: 1280 };
		localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 2, backBefore: 30 }));
		localStorage.setItem("liwa.order", JSON.stringify([cafe]));
		localStorage.setItem("liwa.planFor", JSON.stringify(JSON.stringify(["liwa", date, 930, 1280])));
		localStorage.setItem("liwa.day", JSON.stringify({ trip, stops: [{ id: cafe, arrive: 970, begin: 970, leave: 1060 }], leaveBy: 1200, leaveStation: 940, back: 1230, left: 0, skipped: [] }));
	}, [DATE, CAFE]);
	await page.goto("about:blank");
	await page.goto(`/?lang=${lang}#day`);
	await expect(page.locator(`[data-coming="${CAFE}"]`)).toBeVisible();
	net.up = false;
	await page.locator(`[data-coming="${CAFE}"]`).click();
	await page.locator("#sheet button.big").click();
	await expect(page.locator("#sheet .waiting")).toBeVisible();
	await page.goto(`/?lang=${lang}#now`);
	await page.reload();
	const news = page.locator("#main .now-buttons .news"), start = words.send.replace("{place}", "").trim();
	await expect(news).toContainText(start);
	if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/not-sent-${lang}-${page.viewportSize().width}.png`, fullPage: true });
	expect((await horizontalOverflow(page)).scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);
	net.up = true;
	await online(page);
	await expect(news).toHaveCount(0);
	await online(page);
	expect([net.board.size, net.puts]).toEqual([1, 1]);

	net.up = false;
	await page.goto(`/?lang=${lang}#day`);
	await page.locator(`[data-coming="${CAFE}"]`).click();
	await page.locator("#sheet").getByRole("button", { name: t("cancelVisit", {}, lang) }).click();
	await page.goto(`/?lang=${lang}#now`);
	await expect(news).toContainText(words.cancel.replace("{place}", "").trim());
	net.up = true;
	await online(page);
	await expect(news).toHaveCount(0);
	expect(net.board.size).toBe(0);
});

test("a driver's tap with no signal goes when the page is opened again, once, and so does a cancel", async ({ page }) => {
	const net = await server(page);
	await at(page, "10:00");
	await page.goto("/car.html?lang=en");
	await page.locator('[data-key="people"]').selectOption("5");
	net.up = false;
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	await page.goto("/food.html?lang=en");
	await page.goto("/car.html?lang=en"); // still nothing
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	await expect(page.locator('[data-key="people"]')).toHaveValue("5");
	await page.goto("about:blank");
	net.up = true;
	await page.goto("/car.html?lang=en");
	await expect(page.locator(".stamp")).toBeVisible();
	expect([net.puts, ...[...net.board.values()].map((v) => v.people)]).toEqual([1, 5]);

	net.up = false;
	await page.getByRole("button", { name: "Cancel my visit" }).click();
	await expect(page.locator("#body")).toContainText("We’ll cancel it when you’re online");
	await page.goto("about:blank");
	net.up = true;
	await page.goto("/car.html?lang=en");
	await expect(page.locator(".join-send")).toBeVisible();
	expect(net.board.size).toBe(0);
	expect(await page.evaluate(() => [localStorage.getItem("liwa.car"), localStorage.getItem("liwa.carLater")])).toEqual(["null", "null"]);
});

test("opened after the time has passed: it says it was not sent, and sends nothing", async ({ page }) => {
	const net = await server(page);
	await at(page, "10:00");
	await page.goto("/car.html?lang=en");
	await page.locator('[data-key="at"]').selectOption({ index: 1 });
	net.up = false;
	await page.locator(".join-send").click();
	await expect(page.locator("#body")).toContainText("Waiting for signal");
	await page.goto("about:blank");
	net.up = true;
	await at(page, "17:00");
	await page.goto("/car.html?lang=en");
	await expect(page.locator("#body")).toContainText(NOT_SENT_WORDS.en.past);
	await expect(page.locator(".join-send")).toBeEnabled();
	expect(net.puts).toBe(0);
});
