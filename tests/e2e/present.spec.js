// Presenter mode: the stage's whole story with a clicker, one step for each press.
import { expect, test } from "@playwright/test";
import { peopleText, t } from "../../js/words.js";
import { seriousProblems } from "./board-helpers.js";
import { LANGS, horizontalOverflow } from "./helpers.js";

test.beforeEach(({ page }) => page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: {} })));

const DOUBLE = 520; // two presses closer than half a second are one (js/present.js TWICE)
const at = (page, n) => expect(page.locator("#at")).toHaveText(`\u2066${n} / 7\u2069`);
const parts = (page) => {
	const stage = page.frameLocator("#frames iframe.on");
	return { stage, phone: stage.frameLocator("#phone"), cafe: stage.frameLocator("#cafe") };
};
async function open(page, lang = "en") {
	await page.goto(`/present.html?lang=${lang}`);
	await expect(parts(page).phone.locator("#main form.tray")).toBeVisible();
	await expect(page.locator("#frames iframe")).toHaveCount(2); // and one behind it, for Back
}

// Everything somebody would see: both pages' words, where they are scrolled to, which sheet is open and what is switched on.
const picture = (page) =>
	page.evaluate(() => {
		const stage = document.querySelector("#frames iframe.on").contentDocument;
		const one = (id) => {
			const page = stage.getElementById(id).contentDocument;
			// the flip digits keep an old number on a face nobody sees, so we read the words without them
			const flaps = [...page.querySelectorAll(".flaps, .flap")], were = flaps.map((e) => e.style.display);
			for (const e of flaps) e.style.display = "none";
			const words = page.body.innerText.replace(/\s+/g, " ");
			flaps.forEach((e, i) => { e.style.display = were[i]; });
			return { words, top: Math.round(page.defaultView.scrollY), screen: page.body.dataset.screen, sheet: !!page.querySelector("dialog[open]"),
				pressed: [...page.querySelectorAll("[aria-pressed],[aria-disabled],[disabled]")].map((e) => [e.getAttribute("aria-pressed"), e.getAttribute("aria-disabled"), e.disabled].join()).join(" ") };
		};
		return { phone: one("phone"), cafe: one("cafe"), guide: stage.getElementById("guide").innerText, view: stage.body.dataset.view };
	});
// the same picture. A row that still glows is a pixel or two taller, so the scroll may differ by that much and no more
const same = (now, then) => {
	const flat = (p) => ({ ...p, phone: { ...p.phone, top: 0 }, cafe: { ...p.cafe, top: 0 } });
	expect(flat(now)).toEqual(flat(then));
	for (const side of ["phone", "cafe"]) expect(Math.abs(now[side].top - then[side].top), `${side} scrolled to`).toBeLessThanOrEqual(3);
};
const isAgain = (page, then) => expect(async () => same(await picture(page), then)).toPass({ timeout: 15_000 });
// a press counts once the last step has stopped moving
async function press(page, key, n) {
	await page.waitForTimeout(DOUBLE);
	await still(page);
	await page.keyboard.press(key);
	await at(page, n);
}
const still = (page) => expect(page.locator("#bar[data-moving]")).toHaveCount(0, { timeout: 20_000 });

for (const lang of LANGS)
	test(`${lang}: Next tells the whole story, and Back shows each step exactly as it was`, async ({ page }, info) => {
		test.setTimeout(120_000);
		const problems = [];
		page.on("pageerror", (e) => problems.push(e.message));
		await open(page, lang);
		const { stage, phone, cafe } = parts(page), w = (key, v = {}) => t(key, v, lang), wide = page.viewportSize().width >= 900;
		const seen = [await picture(page)];
		const shows = [null,
			() => expect(phone.locator("[data-coming]").first()).toBeInViewport(),
			() => expect(phone.locator(".coming-sheet > .big")).toBeVisible(),
			() => expect(cafe.locator("#owner-sum .trains li").first()).toContainText(peopleText(4, lang)),
			() => expect(phone.locator(".coming-sheet .stamp")).toHaveText(w("cafeReady")),
			() => expect(cafe.locator("#lines .line:not(.blank) .mark")).toHaveAttribute("aria-disabled", "false"),
			() => expect(phone.locator(".coming-sheet .stamp")).toHaveText(w("hereNow"))];
		const keys = ["PageDown", "ArrowRight", "Space", "ArrowDown", "PageDown", "PageDown"];
		for (let n = 1; n <= 6; n++) {
			await press(page, keys[n - 1], n + 1);
			await shows[n]();
			await still(page);
			seen.push(await picture(page));
			await page.screenshot({ path: info.outputPath(`${n + 1}.png`) });
		}
		if (!wide) await expect(stage.locator("#cafe")).toBeVisible(); // the last tap is on the board
		await page.keyboard.press("PageDown"); // the end is the end
		await at(page, 7);
		await expect(page.locator("#next")).toHaveAttribute("aria-disabled", "true");
		const back = ["PageUp", "ArrowLeft", "ArrowUp", "PageUp", "PageUp", "PageUp"];
		for (let n = 5; n >= 0; n--) {
			await press(page, back[n], n + 1);
			await isAgain(page, seen[n]);
		}
		expect(problems).toEqual([]);
	});

test("nothing moves until Next, however long you talk", async ({ page }) => {
	await page.clock.install();
	await open(page);
	const before = await picture(page);
	await page.clock.fastForward("10:00");
	await still(page);
	expect(await picture(page)).toEqual(before);
	await at(page, 1);
});

test("a double press is one step, a held key too, and Next during a motion only finishes it", async ({ page }) => {
	test.setTimeout(90_000);
	await open(page);
	await page.keyboard.press("PageDown");
	await page.keyboard.press("PageDown");
	await at(page, 2);
	await still(page);
	await at(page, 2);
	await page.keyboard.down("PageDown");
	for (let i = 0; i < 6; i++) { await page.keyboard.down("PageDown"); await page.waitForTimeout(150); } // the key repeats itself
	await page.keyboard.up("PageDown");
	await at(page, 3);
	await page.waitForTimeout(DOUBLE);
	await page.locator("#next").dblclick();
	await at(page, 4);
	await still(page);
	await page.keyboard.press("Home");
	await at(page, 1);
	await still(page);
	await page.waitForTimeout(DOUBLE);
	// the plan slides in, then scrolls to "I'm coming" after a moment: a second press goes straight there
	await page.keyboard.press("PageDown");
	await expect(parts(page).phone.locator("[data-coming]").first()).toBeAttached({ timeout: 20_000 });
	await page.waitForTimeout(DOUBLE + 20);
	const midway = await page.locator("#bar[data-moving]").count(); // a slow computer may have finished already: then it is simply the next step
	await page.keyboard.press("PageDown");
	await expect(parts(page).phone.locator("[data-coming]").first()).toBeInViewport({ timeout: midway ? 350 : 7000 });
	await expect(page.locator("#at")).toHaveText(midway ? /[23] \/ 7/ : /3 \/ 7/);
	// two quick Backs are one Back
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("5");
	await at(page, 5);
	await expect(parts(page).phone.locator(".coming-sheet .stamp")).toHaveText(t("cafeReady", {}, "en"));
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("PageUp");
	await page.keyboard.press("PageUp");
	await still(page);
	await at(page, 4);
});

test("the keys work after somebody taps inside the phone or on the board, and the story follows their taps", async ({ page }) => {
	await open(page);
	const { stage, phone, cafe } = parts(page), wide = page.viewportSize().width >= 900;
	await phone.locator("#main").click({ position: { x: 5, y: 5 } });
	await press(page, "PageDown", 2);
	await still(page);
	await phone.locator("[data-coming]").first().click(); // by hand
	await at(page, 3);
	await press(page, "Space", 4);
	await expect(cafe.locator("#lines .line:not(.blank)")).toHaveCount(1);
	await still(page);
	if (!wide) await stage.locator("#cafe").waitFor();
	await cafe.locator("#owner-sum").click({ position: { x: 5, y: 5 } });
	await press(page, "PageUp", 3);
	await expect(parts(page).phone.locator(".coming-sheet > .big")).toBeVisible();
	// they wander off in the app: Next still shows the next step
	await still(page);
	await parts(page).phone.locator(".sheet-close").click();
	await page.evaluate(() => { document.querySelector("#frames iframe.on").contentDocument.getElementById("phone").contentWindow.location.hash = "home"; });
	await at(page, 1);
	await press(page, "PageDown", 2);
	await expect(parts(page).phone.locator("[data-coming]").first()).toBeVisible({ timeout: 12_000 });
});

test("the row's buttons do the same, and pass axe", async ({ page }, info) => {
	test.setTimeout(90_000);
	await open(page);
	for (const lang of LANGS) {
		await expect(page.locator("html")).toHaveAttribute("lang", lang);
		for (const id of ["restart", "back", "next", "hall", "lang"]) {
			const box = await page.locator(`#${id}`).boundingBox();
			expect(box.width, id).toBeGreaterThanOrEqual(44);
			expect(box.height, id).toBeGreaterThanOrEqual(44);
			await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
		}
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect(await seriousProblems(page)).toBe("");
		await page.locator("#next").click();
		await at(page, 2);
		await still(page);
		await page.screenshot({ path: info.outputPath(`${lang}.png`) });
		await page.waitForTimeout(DOUBLE);
		await page.locator("#back").click();
		await at(page, 1);
		await still(page);
		await page.waitForTimeout(DOUBLE);
		await page.keyboard.press("Space"); // not Back again
		await at(page, 2);
		await still(page);
		await page.locator("#restart").click();
		await at(page, 1);
		await still(page);
		if (lang === "en") await page.locator("#lang").click();
		await expect(parts(page).phone.locator("html")).toHaveAttribute("lang", "ar");
	}
});

test("with no internet it goes on, forwards and back, and opens again", async ({ page, context }) => {
	test.setTimeout(90_000);
	await open(page);
	await expect(page.locator("#saved")).not.toHaveAttribute("hidden", "", { timeout: 40_000 }); // everything is on this computer
	await context.setOffline(true);
	await press(page, "PageDown", 2);
	await still(page);
	await press(page, "6", 6);
	await expect(parts(page).cafe.locator("#lines .line:not(.blank) .mark")).toHaveAttribute("aria-disabled", "false", { timeout: 15_000 });
	await still(page);
	await press(page, "PageUp", 5);
	await expect(parts(page).phone.locator(".coming-sheet .stamp")).toHaveText(t("cafeReady", {}, "en"), { timeout: 15_000 });
	await page.reload();
	await expect(parts(page).phone.locator("#main form.tray")).toBeVisible();
	await context.setOffline(false);
});

test("Fill the train has a stage of its own, and the story waits as it was", async ({ page, browser }) => {
	test.setTimeout(60_000);
	await open(page);
	await press(page, "3", 3);
	await still(page);
	const before = await picture(page);
	await page.keyboard.press("f");
	const hall = page.frameLocator("#frames iframe.on").locator("#hall");
	await expect(hall).toBeVisible();
	const href = (await hall.getByRole("img").first().getAttribute("aria-label")).match(/http\S+/)[0];
	const other = await browser.newContext({ locale: "en-GB" }), phone = await other.newPage();
	await phone.goto(href);
	await phone.locator(".join-send").click();
	await expect(hall.locator(".coach i.lit")).toHaveCount(2);
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("PageDown"); // the train goes
	await expect(hall).toHaveAttribute("data-step", "left", { timeout: 8000 });
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("PageDown"); // the cafe is ready
	await expect(phone.locator(".stamp")).toHaveText(t("cafeReady", {}, "en"), { timeout: 8000 });
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("PageDown"); // the cafe's board
	await expect(hall).toBeHidden();
	await expect(parts(page).cafe.locator("#lines .line:not(.blank)")).toHaveCount(1);
	await page.waitForTimeout(DOUBLE);
	await page.keyboard.press("PageDown"); // back to the story
	await at(page, 3);
	await isAgain(page, before);
	await other.close();
});

test("stage.html?present=1 leads here, with its language", async ({ page }) => {
	await page.goto("/stage.html?present=1&lang=ar");
	await expect(page).toHaveURL(/present\.html\?present=1&lang=ar/);
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(parts(page).phone.locator("html")).toHaveAttribute("lang", "ar");
});
