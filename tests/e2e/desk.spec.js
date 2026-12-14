// On a wide screen the app sits inside a phone on the desk (css/desk.css), and the space beside it works:
// the name and the screen's big number, the self-playing demo, a QR code for a real phone, and the three doors.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, SCREENS, openApp, settle, walkToNow, watchProblems, words } from "./helpers.js";

// These set their own window sizes, so one project is enough.
const once = (info) => test.skip(info.project.name !== "desktop-1280", "sets its own window sizes");

const inside = (inner, outer) =>
	inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5;
const overlaps = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
const rect = (page, selector) => page.locator(selector).first().evaluate((e) => e.getBoundingClientRect().toJSON());

async function open(page, lang, screen) {
	if (screen === "now") await walkToNow(page, lang);
	else await openApp(page, lang, screen);
}

// laptops (1280 by 800, 1366 by 650 with the browser's bars, 1440 by 900), a big screen, and a window just over 900 wide
const SIZES = [[1280, 800], [1920, 1080], [1440, 900], [1366, 650], [960, 700], [900, 700]];

for (const lang of LANGS) {
	test.describe(`[${lang}] the phone on the desk`, () => {
		test("every screen sits whole inside the phone, with the demo, the QR code and the doors beside it", async ({ page }, info) => {
			once(info);
			test.setTimeout(120_000);
			const w = words(lang);
			const problems = watchProblems(page);
			for (const [width, height] of SIZES) {
				await page.setViewportSize({ width, height });
				for (const screen of SCREENS) {
					await open(page, lang, screen);
					const at = `${width}x${height} ${screen}`;
					const view = { left: 0, top: 0, right: width, bottom: height };
					const phone = await rect(page, "#phone");
					expect(inside(phone, view), `${at}: the phone ${JSON.stringify(phone)} is cut off`).toBe(true);
					// a phone's width (390 px and its edge), and wider on a tall screen, up to 460 px: grown, never scaled
					expect(phone.width, `${at}: the phone is a phone`).toBeGreaterThanOrEqual(413.5);
					expect(phone.width, `${at}: the phone is a phone`).toBeLessThanOrEqual(484.5);
					if (height >= 1000) expect(phone.width, `${at}: a tall screen has a big phone`).toBeGreaterThan(470);
					expect(phone.height, `${at}: the phone is as tall as fits`).toBeGreaterThan(Math.min(860, height - 60));
					for (const part of ["#phone .bar", "#phone .status", "#main"]) {
						const box = await rect(page, part);
						expect(box.left >= phone.left && box.right <= phone.right, `${at}: ${part} is wider than the phone`).toBe(true);
					}
					expect(inside(await rect(page, "#phone .bar"), phone), `${at}: the bar is outside the phone`).toBe(true);
					if (screen === "day") expect(inside(await rect(page, ".actions"), phone), `${at}: Start my day is outside the phone`).toBe(true);
					if (screen === "train") {
						// a short phone keeps the bar below the train times until they scroll clear, as on a real one
						if (await page.locator(".stick.waits").count()) {
							await page.mouse.move(phone.left + phone.width / 2, phone.top + phone.height / 2);
							await page.mouse.wheel(0, 300);
							await expect(page.locator(".stick"), `${at}: Plan my day never floats`).not.toHaveClass(/waits/);
						}
						const bar = await rect(page, ".stick");
						expect(inside(bar, phone), `${at}: Plan my day is outside the phone`).toBe(true);
						for (const chip of await page.locator(".times .chips button").all()) {
							const box = await chip.evaluate((e) => e.getBoundingClientRect().toJSON());
							if (box.bottom > phone.top && box.top < phone.bottom) expect(overlaps(box, bar), `${at}: ${await chip.textContent()} is under Plan my day`).toBe(false);
						}
					}

					const desk = page.locator("#desk");
					await expect(desk).toBeVisible();
					const deskBox = await rect(page, "#desk");
					expect(overlaps(deskBox, phone), `${at}: the words beside the phone run under it`).toBe(false);
					expect(inside(deskBox, view), `${at}: the words beside the phone leave the window`).toBe(true);
					const fits = await desk.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1);
					expect(fits, `${at}: the words beside the phone need scrolling`).toBe(true);

					const watch = desk.getByRole("link", { name: w("desk.watch") });
					await expect(watch).toBeVisible();
					await expect(watch).toHaveAttribute("href", `demo/?lang=${lang}`);
					await expect(desk.getByRole("img", { name: w("desk.code") })).toBeVisible();
					for (const door of ["desk.visitors", "desk.owners", "desk.locals"]) await expect(desk.getByRole("link", { name: w(door) })).toBeVisible();
					await expect(desk.locator(".desk-tag")).toHaveText(w("tagline"));
					// targets stay 44px: the phone is never scaled down
					for (const button of await page.locator("#nav button, #lang, #desk a").all()) {
						const box = await button.boundingBox();
						expect(box.height, `${at}: ${await button.textContent()} is too small to tap`).toBeGreaterThanOrEqual(44);
					}
					const { scrollWidth, scrollHeight } = await page.evaluate(() => ({ scrollWidth: document.scrollingElement.scrollWidth, scrollHeight: document.scrollingElement.scrollHeight }));
					expect(scrollWidth, `${at}: the page scrolls sideways`).toBeLessThanOrEqual(width);
					expect(scrollHeight, `${at}: the page scrolls`).toBeLessThanOrEqual(height);
				}
			}
			expect(problems).toEqual([]);
		});

		test("My day keeps its big leave-by time beside the phone, and the QR code opens this screen in this language", async ({ page }, info) => {
			once(info);
			await open(page, lang, "day");
			const time = await page.locator("#skyline .sky-huge").textContent();
			await expect(page.locator("#desk-sky .desk-sky-huge")).toHaveText(time);
			await expect(page.locator("#desk-sky")).toHaveAttribute("aria-hidden", "true"); // the phone already says it
			// on localhost the code points at the live site: the same screen, the same language
			await expect(page.locator("#desk .desk-url")).toHaveText("track2.technebula.org");
		});

		test("the sheet and the toast open over the phone, not elsewhere on the desk", async ({ page }, info) => {
			once(info);
			for (const [width, height] of [[1280, 800], [1920, 1080]]) {
				await page.setViewportSize({ width, height });
				await open(page, lang, "home");
				const phone = await rect(page, "#phone");
				await page.getByRole("button", { name: words(lang)("sources") }).click();
				await expect(page.locator("#sheet")).toBeVisible();
				await settle(page);
				expect(inside(await rect(page, "#sheet"), phone), `${width}: the sheet leaves the phone`).toBe(true);
				await page.keyboard.press("Escape");
				await page.locator("#nav button[aria-disabled=true]").last().click({ force: true }); // "Now" before the day: a toast says why
				await expect(page.locator("#toast")).toHaveClass(/on/);
				expect(inside(await rect(page, "#toast"), phone), `${width}: the toast leaves the phone`).toBe(true);
			}
		});

		test("typing a time, then clicking the demo beside the phone, opens the demo at the first click", async ({ page }, info) => {
			once(info);
			await open(page, lang, "train");
			const box = page.locator(".time input").first();
			await box.fill("15:30");
			await page.locator("#desk").getByRole("link", { name: words(lang)("desk.watch") }).click(); // leaving the box redraws the screen
			await expect(page).toHaveURL(/\/demo\//);
		});

		test("axe finds nothing on the desk", async ({ page }, info) => {
			once(info);
			for (const screen of SCREENS) {
				await open(page, lang, screen);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), screen).toEqual([]);
			}
		});

		test("on a phone or a tablet nothing changes: no frame, no desk", async ({ page }, info) => {
			once(info);
			for (const [width, height] of [[390, 844], [768, 1024], [899, 900]]) {
				await page.setViewportSize({ width, height });
				await open(page, lang, "home");
				await expect(page.locator("#desk")).toBeHidden();
				await expect(page.locator("#phone .status")).toBeHidden();
				expect(await page.locator("#phone").evaluate((e) => getComputedStyle(e).display)).toBe("contents");
			}
		});
	});
}
