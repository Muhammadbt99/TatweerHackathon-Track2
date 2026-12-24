// The cafe's screen left on all evening: it stays lit, a warning stays long enough to read, a clock that is put back
// does not stop the taps, and a line for visitors changed on one phone is the line on the other.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { openBoard, tapFromAudience } from "./board-helpers.js";

test.beforeEach(({}, testInfo) => { test.skip(testInfo.project.name !== "phone-390", "one phone size is enough"); });

test("it asks again when the phone takes the screen's light back", async ({ page }) => {
	await page.addInitScript(() => {
		window.asked = 0;
		const wakeLock = { request: async () => { window.asked++; return (window.lock = { released: false }); } };
		Object.defineProperty(navigator, "wakeLock", { value: wakeLock });
	});
	await openBoard(page, "en", "evening1");
	await expect.poll(() => page.evaluate(() => window.asked)).toBe(1);
	await page.evaluate(() => { window.lock.released = true; });
	await expect.poll(() => page.evaluate(() => window.asked), { timeout: 15000 }).toBe(2);
});

test("a tap still works after the phone's clock is put back, and its warning stays to be read", async ({ page, context }) => {
	await openBoard(page, "en", "evening2");
	await tapFromAudience(context, "en", "evening2", 4);
	const mark = page.locator(".line:not(.blank) .mark:visible").first();
	await expect(mark).toBeVisible();
	await page.waitForTimeout(1000);
	await page.evaluate(() => { const real = Date.now; Date.now = () => real() - 3600000; });
	await mark.click({ force: true }); // marked as "not yet" until the train is in, and a tap says why
	await expect(page.locator("#trouble")).toBeVisible();
	await page.waitForTimeout(3000);
	await expect(page.locator("#trouble")).toBeVisible();
	await expect(page.locator("#trouble")).toBeHidden({ timeout: 8000 });
});

test("a line saved on one phone replaces the old one on the other, but not what is being typed", async ({ browser }, testInfo) => {
	const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-evening-")), db = join(folder, "visits.db");
	const port = String(8520 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", "almaha-cafe"], { encoding: "utf8" }).match(/board\.html#\S+/)[0];
		const board = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
		await board.goto(`${site}/${link}`);
		const other = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
		await other.goto(`${site}/${link}`);
		const save = async (phone, note) => {
			await phone.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; });
			await phone.locator("#say-note").fill(note);
			await phone.locator('#owner [data-status="open"], #owner button').filter({ hasText: /^Open$/ }).first().click();
		};
		await save(board, "Fresh cake");
		await expect(other.locator("#say-note")).toHaveValue("Fresh cake", { timeout: 20000 });
		await save(other, "Kitchen closes 22:00");
		await expect(board.locator("#say-note")).toHaveValue("Kitchen closes 22:00", { timeout: 20000 });
		await board.locator("#say-note").fill("Half typed");
		await save(other, "Closed early");
		await board.waitForTimeout(6000);
		await expect(board.locator("#say-note")).toHaveValue("Half typed");
	} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
});
