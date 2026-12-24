// The whole way, on two phones and a real server of its own: an owner says yes (one command), a visitor taps
// "I'm coming", and it is on the cafe's screen. Nothing in data/places.json is changed.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { peopleText, t } from "../../js/words.js";

const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");
const CAFE = "almaha-cafe";

// tomorrow, and 6 January 2027 (one train each way a day from 4 January) while the server still takes that date
const DAYS = [["tomorrow", new Date(Date.now() + 28 * 3600000).toISOString().slice(0, 10)], ["after the festival trains", "2027-01-06"]];

for (const lang of ["en", "ar"]) for (const [when, date] of DAYS) {
	test(`[${lang}] an owner says yes, and a visitor's tap for ${when} reaches the cafe's screen`, async ({ browser }, testInfo) => {
		test.skip(testInfo.project.name !== "phone-390", "one phone size is enough for the journey");
		test.skip(date < DAYS[0][1], "this day has passed");
		const folder = mkdtempSync(join(tmpdir(), "qadimoon-yes-")), db = join(folder, "visits.db");
		const port = String(8500 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
		const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
		try {
			await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
			const said = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", CAFE], { encoding: "utf8" });
			const link = said.match(/board\.html#\S+/)[0];

			const visitor = await browser.newContext({ viewport: { width: 390, height: 844 } }), cafe = await browser.newContext({ viewport: { width: 390, height: 844 } });
			const phone = await visitor.newPage(), board = await cafe.newPage();
			await board.goto(`${site}/board.html?lang=${lang}${link.slice(link.indexOf("#"))}`);
			await phone.addInitScript(([date]) => {
				if (localStorage.getItem("liwa.form")) return;
				localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 4, backBefore: 30 }));
			}, [date]);
			await phone.goto(`${site}/?lang=${lang}#train`);
			await phone.getByRole("button", { name: t("planIt", {}, lang) }).click();
			const add = phone.locator(`[data-coming="${CAFE}"]`);
			if (!await add.count()) { // not in the suggested day: the visitor adds it
				await phone.evaluate(async ([id]) => { const { app } = await import("./js/app.js"); app.setOrder([id]); app.redraw(); }, [CAFE]);
			}
			await add.click();
			await phone.getByRole("button", { name: t("send", {}, lang), exact: true }).click();
			await expect(phone.locator(".coming-sheet .stamp")).toBeVisible();
			await expect(board.getByText(t("board.later", {}, lang))).toBeVisible({ timeout: 6000 });
			await expect(board.locator("#owner")).toContainText(peopleText(4, lang), { timeout: 6000 });
			await phone.screenshot({ path: testInfo.outputPath("phone.png") });
			await board.screenshot({ path: testInfo.outputPath("board.png"), fullPage: true });
			await visitor.close(); await cafe.close();
		} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
	});
}

test("the tap arrives but the answer is lost: out of the day, the phone still offers to cancel it", async ({ browser }, testInfo) => {
	test.skip(testInfo.project.name !== "phone-390", "one phone size is enough for the journey");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-lost-")), db = join(folder, "visits.db");
	const port = String(8500 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", CAFE], { encoding: "utf8" }).match(/board\.html#\S+/)[0];
		const visitor = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), cafe = await browser.newContext({ serviceWorkers: "block" });
		const phone = await visitor.newPage(), board = await cafe.newPage();
		await board.goto(`${site}/board.html?lang=en${link.slice(link.indexOf("#"))}`);
		await phone.addInitScript(([date]) => {
			if (!localStorage.getItem("liwa.form")) localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 4, backBefore: 30 }));
		}, [DAYS[0][1]]);
		await phone.goto(`${site}/?lang=en#train`);
		await phone.getByRole("button", { name: t("planIt", {}, "en") }).click();
		const order = (ids) => phone.evaluate(async ([ids]) => { const { app } = await import("./js/app.js"); app.setOrder(ids); app.redraw(); }, [ids]);
		await order([CAFE]);
		await phone.route("**/api/visits/*", async (route) => {
			if (route.request().method() !== "PUT") return route.continue();
			await route.fetch(); // it lands
			await route.abort(); // the answer does not
		});
		await phone.locator(`[data-coming="${CAFE}"]`).click();
		await phone.getByRole("button", { name: t("send", {}, "en"), exact: true }).click();
		await expect(phone.locator(".coming-sheet .waiting")).toBeVisible();
		await expect(board.locator("#owner")).toContainText(peopleText(4, "en"), { timeout: 6000 });
		await phone.locator("#sheet .sheet-close").click();
		await order([]);
		await phone.locator(".told.lost button").click();
		await phone.locator(".coming-sheet .big").click();
		await expect(phone.locator(".told.lost")).toHaveCount(0);
		await expect(board.locator("#owner")).not.toContainText(peopleText(4, "en"), { timeout: 6000 });
		await visitor.close(); await cafe.close();
	} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
});

for (const lang of ["en", "ar"]) {
	test(`[${lang}] no signal on the train: the button is still there, and the tap sends itself later`, async ({ browser }, testInfo) => {
		test.skip(testInfo.project.name !== "phone-390", "one phone size is enough for the journey");
		const folder = mkdtempSync(join(tmpdir(), "qadimoon-desert-")), db = join(folder, "visits.db");
		const port = String(8500 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
		const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
		try {
			await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
			const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", CAFE], { encoding: "utf8" }).match(/board\.html#\S+/)[0];
			const visitor = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), cafe = await browser.newContext({ serviceWorkers: "block" });
			const phone = await visitor.newPage(), board = await cafe.newPage();
			await board.goto(`${site}/board.html?lang=${lang}${link.slice(link.indexOf("#"))}`);
			await phone.addInitScript(([date]) => {
				if (!localStorage.getItem("liwa.form")) localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 4, backBefore: 30 }));
			}, [DAYS[0][1]]);
			await phone.goto(`${site}/?lang=${lang}#train`);
			await phone.getByRole("button", { name: t("planIt", {}, lang) }).click();
			await phone.evaluate(async ([id]) => { const { app } = await import("./js/app.js"); app.setOrder([id]); app.redraw(); }, [CAFE]);
			await expect(phone.locator(`[data-coming="${CAFE}"]`)).toBeVisible();

			const noSignal = (route) => route.abort();
			await phone.route("**/api/**", noSignal);
			await phone.reload(); // the app is opened again in the desert
			const row = phone.locator(`[data-coming="${CAFE}"]`), send = phone.getByRole("button", { name: t("send", {}, lang), exact: true });
			await row.click();
			await send.click();
			await expect(phone.locator(".coming-sheet .waiting")).toBeVisible();
			await phone.screenshot({ path: testInfo.outputPath("waiting-sheet.png") });

			// "Don't send" means it: nothing goes when the signal is back
			await phone.locator("#sheet").getByRole("button", { name: t("dontSend", {}, lang) }).click();
			await expect(phone.locator(".told.waiting")).toHaveCount(0);
			const puts = [];
			phone.on("request", (r) => { if (r.method() === "PUT") puts.push(r.url()); });
			await phone.unroute("**/api/**", noSignal);
			await phone.evaluate(() => dispatchEvent(new Event("online")));
			await expect(phone.locator(".invite .coming")).toBeVisible();
			await phone.waitForTimeout(600);
			expect(puts).toHaveLength(0);

			// pressed again with no signal, and this time it goes by itself, once
			await phone.route("**/api/**", noSignal);
			await row.click();
			await send.click();
			await phone.locator("#sheet .sheet-close").click();
			await expect(phone.locator(".told.waiting")).toBeVisible();
			await phone.screenshot({ path: testInfo.outputPath("waiting-row.png"), fullPage: true });
			await expect(board.locator("#owner")).not.toContainText(peopleText(4, lang));
			await phone.unroute("**/api/**", noSignal);
			await phone.evaluate(() => dispatchEvent(new Event("online")));
			await expect(phone.locator(".told.waiting")).toHaveCount(0);
			await expect(phone.locator(".told")).toContainText(t("onBoard", {}, lang));
			await expect(board.locator("#owner")).toContainText(peopleText(4, lang), { timeout: 6000 });
			await visitor.close(); await cafe.close();
		} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
	});
}

test("Don't send, pressed while the waiting tap is on its way, leaves nothing on the board", async ({ browser }, testInfo) => {
	test.skip(testInfo.project.name !== "phone-390", "one phone size is enough for the journey");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-race-")), db = join(folder, "visits.db");
	const port = String(8500 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", CAFE], { encoding: "utf8" }).match(/board\.html#\S+/)[0];
		const visitor = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), cafe = await browser.newContext({ serviceWorkers: "block" });
		const phone = await visitor.newPage(), board = await cafe.newPage();
		await board.goto(`${site}/board.html?lang=en${link.slice(link.indexOf("#"))}`);
		await phone.addInitScript(([date]) => {
			if (!localStorage.getItem("liwa.form")) localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 4, backBefore: 30 }));
		}, [DAYS[0][1]]);
		await phone.goto(`${site}/?lang=en#train`);
		await phone.getByRole("button", { name: t("planIt", {}, "en") }).click();
		await phone.evaluate(async ([id]) => { const { app } = await import("./js/app.js"); app.setOrder([id]); app.redraw(); }, [CAFE]);
		let up = false, landed = false;
		await phone.route("**/api/visits/*", async (route) => {
			if (!up) return route.abort();
			if (route.request().method() !== "PUT") return route.continue();
			await new Promise((done) => setTimeout(done, 1500)); // a slow signal
			await route.continue(); landed = true;
		});
		await phone.locator(`[data-coming="${CAFE}"]`).click();
		await phone.getByRole("button", { name: t("send", {}, "en"), exact: true }).click();
		await expect(phone.locator(".coming-sheet .waiting")).toBeVisible();
		up = true;
		await phone.evaluate(() => dispatchEvent(new Event("online")));
		await phone.locator("#sheet").getByRole("button", { name: t("dontSend", {}, "en") }).click();
		await expect.poll(() => landed, { timeout: 5000 }).toBe(true);
		await board.waitForTimeout(3500);
		await expect(board.locator("#owner")).not.toContainText(peopleText(4, "en"));
		await expect(phone.locator(".invite .coming")).toBeVisible();
		await visitor.close(); await cafe.close();
	} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
});
