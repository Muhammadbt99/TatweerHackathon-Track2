// The guest checks in: the cafe's changing code, the page it opens on the guest's phone, and the example's own button.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";
import { PROOF_WORDS, hereLink, proofWord } from "../../js/proof.js";
import { cafeNow, makeCarVisit, newId } from "../../js/visits.js";
import { LANGS, horizontalOverflow, watchProblems, words } from "./helpers.js";
import { openBoard, seriousProblems } from "./board-helpers.js";

const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");
const CAFE = "almaha-cafe", CODE = "A".repeat(16);

test("on our server: a guest scans the board's code and is marked as here, and the board says the guest did it", async ({ page, browser }, info) => {
	test.skip(info.project.name === "desktop-1280", "phones");
	const folder = mkdtempSync(join(tmpdir(), "qadimoon-checkin-")), db = join(folder, "visits.db");
	const port = String(8620 + info.workerIndex), site = `http://127.0.0.1:${port}`;
	const server = spawn(python, ["serve.py", port, "--db", db], { stdio: "ignore" });
	const context = await browser.newContext({ viewport: page.viewportSize() });
	try {
		await expect.poll(() => fetch(site).then((r) => r.status, () => 0)).toBe(200);
		const link = execFileSync(python, ["serve.py", port, "--db", db, "--owner-yes", CAFE], { encoding: "utf8" }).match(/board\.html(#\S+)/)[1];
		const { date, minutes } = cafeNow(Date.now()), visit = makeCarVisit({ id: newId(), place: CAFE, date, at: Math.floor(minutes), people: 3, demo: false });
		const { id, ...body } = visit;
		expect((await context.request.put(`${site}/api/visits/${id}`, { data: body })).status()).toBe(200);

		await page.goto(`${site}/board.html?lang=en${link}`);
		await expect(page.locator(".line:not(.blank)")).toHaveCount(1);
		const asked = page.waitForResponse("**/api/boards/*/code");
		await page.locator("#checkin summary").click();
		const { code } = await (await asked).json();
		await expect(page.locator("#checkin .qr-svg")).toBeVisible();
		await expect(page.locator("#checkin .checkin-scan")).toHaveCount(0); // only the example has that button

		// a phone with no visit: what to do, and nothing is marked
		const phone = await context.newPage(), problems = watchProblems(phone), scan = hereLink(`${site}/board.html`, CAFE, code);
		await phone.goto(scan);
		await expect(phone.locator("h2")).toHaveText(proofWord("none"));
		await expect(phone.getByRole("link", { name: proofWord("plan") })).toHaveAttribute("href", `./?go=${CAFE}&lang=en`);
		// the guest's own phone
		await phone.evaluate((v) => localStorage.setItem("liwa.car", JSON.stringify({ id: v.id, visit: v, came: false, ready: false })), visit);
		await phone.reload();
		await expect(phone.locator(".stamp")).toHaveText(t("hereNow"));
		await expect(phone.locator("h1")).not.toHaveText(t("appName"));
		expect(await phone.evaluate(() => JSON.parse(localStorage.getItem("liwa.car")).came)).toBe(true);
		await phone.screenshot({ path: info.outputPath("here-done.png"), animations: "disabled" });
		await phone.reload(); // twice is fine
		await expect(phone.locator(".stamp")).toBeVisible();
		expect(problems).toEqual([]);

		await expect(page.locator(".line.here .scanned")).toBeVisible();
		await page.locator("#more-word").click();
		await expect(page.locator(".scan-count")).toContainText(proofWord("count", { n: 1, of: 1 }));
		await page.reload(); // it stays open on a wall screen
		await expect(page.locator("#checkin .qr-svg")).toBeVisible();
	} finally { await context.close(); server.kill(); rmSync(folder, { recursive: true, force: true }); }
});

for (const lang of LANGS) {
	const w = words(lang), say = (key, vars) => proofWord(key, vars, lang);

	test(`${lang}: the example's code is labelled, and the guest's side can be played`, async ({ page }, info) => {
		await openBoard(page, lang);
		await page.locator("#checkin summary").click();
		await expect(page.locator("#checkin .qr-svg")).toHaveAttribute("aria-label", say("code"));
		await expect(page.locator("#checkin")).toContainText(say("example"));
		const button = page.getByRole("button", { name: say("scan") });
		expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
		await page.locator("#checkin").scrollIntoViewIfNeeded();
		await page.screenshot({ path: info.outputPath(`checkin-${lang}.png`) });
		expect(await seriousProblems(page)).toBe("");
		await button.click();
		await expect(page.locator("#trouble")).toHaveText(say("nobody"));
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
	});

	test(`${lang}: on the stage the guest's scan does what "They came" does, and the phone hears it`, async ({ page }, info) => {
		test.slow(); // the whole stage, start to end
		await page.goto(`/stage.html?demo=1&lang=${lang}`);
		const phone = page.frameLocator("#phone"), cafe = page.frameLocator("#cafe"), wide = page.viewportSize().width >= 900;
		await phone.getByRole("button", { name: w("planIt") }).click();
		await phone.locator("[data-coming]").first().click();
		await phone.locator(".coming-sheet > .big").click();
		if (!wide) await page.locator("#show-cafe").click();
		await cafe.locator("#checkin summary").click();
		const scan = cafe.getByRole("button", { name: say("scan") });
		await scan.click(); // their train is not in yet
		await expect(cafe.locator("#trouble")).toContainText("15:30");
		await expect(cafe.locator(".line.here")).toHaveCount(0);
		await page.locator("#guide-ready").click();
		await page.locator("#guide-skip").click();
		await scan.click();
		await expect(cafe.locator(".line.here .scanned")).toBeVisible();
		await expect(page.locator("#guide-text")).toHaveText(w("guide.came"));
		await cafe.locator(".line.here").scrollIntoViewIfNeeded();
		await page.screenshot({ path: info.outputPath(`stage-scanned-${lang}.png`) });
		if (!wide) await page.locator("#show-phone").click();
		await expect(phone.locator(".coming-sheet .stamp")).toHaveText(w("hereNow"));
	});

	test(`${lang}: the guest's page says what to do, whatever went wrong`, async ({ page }, info) => {
		const { date } = cafeNow(Date.now()), visit = { id: "a".repeat(32), place: CAFE, date, people: 2, expected: 955, trainIn: 930, trainHome: 1160, demo: false };
		await page.addInitScript((v) => localStorage.setItem("liwa.sent", JSON.stringify({ [v.place]: { id: v.id, visit: v } })), visit);
		let status = 200;
		await page.route("**/api/here/*", (route) => (status ? route.fulfill({ status, json: { ok: status === 200 } }) : route.abort()));
		const link = `/here.html?lang=${lang}#place=${CAFE}&code=${CODE}`;
		for (const [answer, title] of [[403, "old"], [425, "early"], [404, "none"], [429, "busy"], [503, "offline"], [0, "offline"]]) {
			status = answer;
			await page.goto("about:blank");
			await page.goto(link);
			await expect(page.locator("h2")).toHaveText(say(title));
			await page.screenshot({ path: info.outputPath(`here-${title}-${lang}.png`), animations: "disabled" });
		}
		expect(await seriousProblems(page)).toBe("");
		status = 200;
		await page.getByRole("button", { name: w("retry") }).click();
		await expect(page.locator(".stamp")).toHaveText(w("hereNow"));
		expect(await page.evaluate((p) => JSON.parse(localStorage.getItem("liwa.sent"))[p].came, CAFE)).toBe(true);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		// the next scan lands in the same tab
		status = 403;
		await page.evaluate((hash) => { location.hash = hash; }, `place=${CAFE}&code=${"B".repeat(16)}`);
		await expect(page.locator("h2")).toHaveText(say("old"));
		await page.goto(`/here.html?lang=${lang}`);
		await page.reload();
		await expect(page.locator("h2")).toHaveText(say("bad"));
		await page.goto(`/here.html?demo=1&lang=${lang}#place=example-cafe&code=${CODE}`);
		await expect(page.locator("h2")).toHaveText(PROOF_WORDS[lang].demo);
	});
}

test("a code the board can no longer renew is taken away, not left on the screen", async ({ page }) => {
	let left = 1500, up = true;
	await page.route("**/api/boards/tal-moreeb", (route) => route.fulfill({ json: { ok: true, visits: [], say: null, now: Date.now() } }));
	await page.route("**/api/boards/tal-moreeb/counts", (route) => route.fulfill({ json: { ok: true, counts: [] } }));
	await page.route("**/api/boards/tal-moreeb/code", (route) => (up ? route.fulfill({ json: { ok: true, code: CODE, left, every: 30000 } }) : route.abort()));
	await page.goto("/board.html?lang=en#place=tal-moreeb&key=test");
	await page.locator("#checkin summary").click();
	await expect(page.locator("#checkin .qr-svg")).toBeVisible();
	up = false;
	await expect(page.locator("#checkin .qr-svg")).toHaveCount(0);
	await expect(page.locator("#checkin")).toContainText(proofWord("lost"));
	up = true; left = 30000;
	await expect(page.locator("#checkin .qr-svg")).toBeVisible();
});
