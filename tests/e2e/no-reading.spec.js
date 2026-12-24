// A busy cafe worker who reads numbers but few words: an arrow says more or fewer, each button has its own
// picture, and a lost connection is at the top of the screen, wherever the page is scrolled to.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { openBoard, tapFromAudience } from "./board-helpers.js";
import { LANGS } from "./helpers.js";

const picture = (where) => where.locator("use").first();
const arrow = (page, way) => page.locator(`#owner .train-people use[href="#i-${way}"]`);

for (const lang of LANGS) {
	test(`${lang}: an arrow up for a new group, an arrow down when they cancel, and it goes away again`, async ({ page, context }) => {
		await openBoard(page, lang, "noread");
		await expect(page.locator("#owner .train-people .icon")).toHaveCount(0);
		const phone = await tapFromAudience(context, lang, "noread", 4);
		await expect(arrow(page, "up")).toHaveCount(1);
		await expect(picture(page.locator("#owner .ready").first())).toHaveAttribute("href", "#i-cup");
		await expect(picture(page.locator(".line:not(.blank) .mark:visible").first())).toHaveAttribute("href", "#i-people");
		await page.evaluate(() => scrollTo(0, 0));
		if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/nr-up-${lang}.png` });
		await phone.getByRole("button", { name: t("cancelVisit", {}, lang) }).click();
		await expect(arrow(page, "down")).toHaveCount(1);
		if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/nr-down-${lang}.png` });
		await expect(page.locator("#owner .train-people .icon")).toHaveCount(0, { timeout: 12000 });
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	});
}

test("a lost connection shows at the top of the phone, and goes when it is back", async ({ browser }, testInfo) => {
	test.skip(testInfo.project.name !== "phone-390", "one phone size is enough");
	const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-noread-")), db = join(folder, "visits.db");
	const port = String(8500 + testInfo.workerIndex), site = `http://127.0.0.1:${port}`;
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", "almaha-cafe"], { encoding: "utf8" }).match(/board\.html#\S+/)[0];
		const cafe = await browser.newContext({ viewport: { width: 390, height: 844 } }), board = await cafe.newPage();
		await board.goto(`${site}/${link}`);
		await expect(board.locator("#owner")).toBeVisible();
		await expect(board.locator("#trouble")).toBeHidden();
		await cafe.setOffline(true);
		await expect(board.locator("#trouble")).toBeVisible({ timeout: 20000 });
		for (const y of [0, 600]) {
			await board.evaluate((to) => scrollTo(0, to), y);
			expect((await board.locator("#trouble").boundingBox()).y).toBeLessThan(5);
		}
		await board.evaluate(() => scrollTo(0, 0));
		if (process.env.SHOT) await board.screenshot({ path: `${process.env.SHOT}/nr-lost.png` });
		await cafe.setOffline(false);
		await expect(board.locator("#trouble")).toBeHidden({ timeout: 20000 });
		await cafe.close();
	} finally { server.kill(); rmSync(folder, { recursive: true, force: true }); }
});
