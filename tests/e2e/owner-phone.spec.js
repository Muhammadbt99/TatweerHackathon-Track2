// A cafe owner's phone: old, on a weak signal, and sometimes with the tab closed.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";

const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");
const CAFE = "almaha-cafe";
test.use({ serviceWorkers: "block" }); // so the test decides what the phone gets

test("an owner's board survives a weak signal, a closed tab and an old phone, and stops when they say no", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "phone-390", "one phone size is enough");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-owner-")), db = join(folder, "visits.db");
	const port = String(8520 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
	const run = (word) => execFileSync(python, ["serve.py", port, "--db", db, word, CAFE], { encoding: "utf8" });
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = run("--owner-yes").match(/board\.html(#\S+)/)[1];
		await page.addInitScript(() => { delete AbortSignal.timeout; }); // a phone from 2021

		let weak = true;
		await page.route("**/data/places.json", (route) => (weak ? route.abort() : route.continue()));
		await page.goto(`${site}/board.html?lang=en${link}`);
		await expect(page.locator("#trouble")).toHaveText(t("board.lost"));
		weak = false;
		await expect(page.getByText(t("board.live"), { exact: true })).toBeVisible({ timeout: 12000 });
		await expect(page.locator("#trouble")).toBeHidden();

		await page.goto("about:blank");
		await page.goto(`${site}/board.html?lang=en`); // the address without its ending
		await expect(page.getByText(t("board.live"), { exact: true })).toBeVisible();

		run("--owner-no");
		await expect(page.locator("#trouble")).toHaveText(t("board.badKey"), { timeout: 8000 });
		expect(await page.evaluate(() => localStorage.getItem("liwa.board"))).toBe("null");
	} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
});
