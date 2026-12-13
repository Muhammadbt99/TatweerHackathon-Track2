// The self-playing demo (demo/): the real app in a phone, the cafe's screen and the gap map beside it.
// It plays faster here (?speed=), so a few scenes fit in one test.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, settle, watchProblems } from "./helpers.js";
import { CAPTIONS } from "../../demo/captions.js";

const scene = (page) => page.evaluate(() => document.body.dataset.scene);
const progress = (page) => page.locator("#progress").getAttribute("aria-valuenow").then(Number);
const phone = (page) => page.frameLocator("#phone");

// Wait for a scene to be on screen with its caption drawn.
async function reach(page, id, timeout = 40_000) {
	await page.waitForFunction(
		(id) => document.body.dataset.scene === id && !document.getElementById("caption").classList.contains("changing"),
		id,
		{ timeout },
	);
}

// Open the demo. Not waiting for every frame to load, or the first scene could be over already.
const open = (page, url) => page.goto(url, { waitUntil: "domcontentloaded" });

// Most checks do not depend on the window size, so they run once, in the desktop project.
const desktopOnly = (testInfo) => test.skip(testInfo.project.name !== "desktop-1280", "the same at every size");

test.describe("demo", () => {
	test("plays the real app through at least 4 scenes, with no errors and nothing sent", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(90_000);
		const problems = watchProblems(page);
		const api = [];
		page.on("request", (request) => { if (request.url().includes("/api/")) api.push(request.url()); });
		page.on("download", (download) => problems.push(`download: ${download.suggestedFilename()}`));
		await page.addInitScript(() => { window.print = () => { throw new Error("the demo must never print"); }; });

		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		await expect(page.locator("#main")).toHaveText(CAPTIONS.home.main.en);
		// the phone shows the real app, on Home, in demo mode
		await expect(phone(page).locator("#main .home .door").first()).toBeVisible();
		await expect(phone(page).locator("#example")).toBeVisible();
		// it moves on by itself...
		await reach(page, "train");
		// ...and here we pause it and step through with Next, so a slow computer cannot miss a scene
		await page.getByRole("button", { name: "Pause" }).click();
		const captions = new Set([await page.locator("#main").textContent()]);
		for (const id of ["day", "coming", "board"]) {
			await page.getByRole("button", { name: "Next" }).click();
			await reach(page, id);
			captions.add(await page.locator("#main").textContent());
		}
		expect(captions.size, "every scene has its own caption").toBe(4);
		// the numbers in the captions come off the real screens
		await expect(page.locator("#main")).toContainText(/\d+/);
		await expect(page.frameLocator("#board").locator("#owner-sum .totals .stat:first-child dd strong")).toHaveText(/[1-9]/);
		await expect(phone(page).locator("#sheet .card.stamped")).toBeVisible(); // the demo visit is on the board

		expect(api, "the demo never talks to the Visitor Board server").toEqual([]);
		expect(problems).toEqual([]);
	});

	test("Pause stops the progress, and Space plays again", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(60_000);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "train");
		await page.getByRole("button", { name: "Pause" }).click();
		await expect(page.locator("#pause")).toHaveAttribute("aria-pressed", "true");
		const stopped = await progress(page);
		await page.waitForTimeout(1500);
		expect(await progress(page)).toBe(stopped);
		expect(await scene(page)).toBe("train");

		await page.keyboard.press("Space");
		await expect(page.locator("#pause")).toHaveAttribute("aria-pressed", "false");
		await expect.poll(() => progress(page)).toBeGreaterThan(stopped);
	});

	test("the arrow keys go back and next, and still work after the phone opens a sheet", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(90_000);
		await open(page, "/demo/?lang=en&speed=4");
		await reach(page, "coming");
		await page.keyboard.press("Space"); // pause, so the demo does not move on by itself
		await page.keyboard.press("ArrowRight");
		await reach(page, "board");
		await page.keyboard.press("ArrowLeft");
		await reach(page, "coming");
		// going back starts the example again, so "I'm coming" is offered and sent only once
		await expect(phone(page).locator("#sheet .coming-sheet")).toBeVisible();
		await page.keyboard.press("ArrowRight");
		await reach(page, "board");
		await expect(page.frameLocator("#board").locator("#owner-sum .totals .stat:first-child dd strong")).toHaveText(/[1-9]/);
		await expect(page.frameLocator("#board").locator("#lines .line:not(.blank)")).toHaveCount(1);
	});

	test("EN/AR switches the captions, the controls and the app in the phone", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		await page.getByRole("button", { name: "عربي", exact: true }).click();
		await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
		await expect(page.locator("#main")).toHaveText(CAPTIONS.home.main.ar);
		await expect(page.locator("#pause")).toContainText("إيقاف");
		await expect(phone(page).locator("html")).toHaveAttribute("lang", "ar");
		await expect(page.frameLocator("#board").locator("html")).toHaveAttribute("lang", "ar");
		await page.getByRole("button", { name: "EN", exact: true }).click();
		await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
		await expect(phone(page).locator("html")).toHaveAttribute("lang", "en");
	});

	test("switching language while the phone shows what it will send still sends it", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(60_000);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "coming");
		await page.keyboard.press("Space");
		await page.getByRole("button", { name: "عربي", exact: true }).click();
		await page.getByRole("button", { name: "التالي" }).click();
		await reach(page, "board");
		await expect(page.frameLocator("#board").locator("#lines .line:not(.blank)")).toHaveCount(1);
		await expect(page.locator("#main")).toContainText(/[1-9]/);
	});

	test("after the last scene it starts again with fresh example data, round and round", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(180_000);
		const problems = watchProblems(page);
		await open(page, "/demo/?lang=en&speed=10");
		await reach(page, "now", 90_000);
		// the pretend clock runs the day on to "Leave now", and stops there
		await page.waitForFunction(() => document.getElementById("main").textContent.includes("Leave now"), null, { timeout: 30_000 });
		await expect(phone(page).locator("body")).toHaveAttribute("data-phase", "leave");
		await reach(page, "close", 90_000);
		await expect(page.locator("#honest")).toBeVisible();
		await reach(page, "home", 30_000);
		await page.keyboard.press("Space"); // pause on the first scene, so a busy machine cannot race past it
		await expect(phone(page).locator("#main .home .door").first()).toBeVisible();
		await expect(page.frameLocator("#board").locator("#lines .line:not(.blank)")).toHaveCount(0);
		await page.keyboard.press("Space");
		await reach(page, "board", 60_000);
		await expect(page.frameLocator("#board").locator("#lines .line:not(.blank)")).toHaveCount(1);
		expect(problems).toEqual([]);
	});

	test("works with no signal once it has been opened", async ({ page, context }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(90_000);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		// the app in the phone saves every file listed in sw.js, the demo's own files too
		await page.evaluate(async () => {
			const worker = await navigator.serviceWorker.ready;
			const saved = await new Promise((done) => {
				const line = new MessageChannel();
				line.port1.onmessage = ({ data }) => done(data.missing);
				worker.active.postMessage({ type: "saved?" }, [line.port2]);
			});
			if (saved !== 0) throw new Error(`${saved} files not saved`);
		});
		await context.setOffline(true);
		await page.reload({ waitUntil: "domcontentloaded" });
		await reach(page, "home");
		await reach(page, "train");
		await expect(phone(page).locator("#main form.tray")).toBeVisible();
		await context.setOffline(false);
	});

	test("the captions fit their space in every scene, at laptop and TV sizes", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(180_000);
		const sizes = [[1280, 800], [1366, 768], [1920, 1080]];
		for (const lang of ["en", "ar"]) {
			await open(page, `/demo/?lang=${lang}&speed=4`);
			await reach(page, "home");
			await page.keyboard.press("Space");
			for (const [i, id] of ["home", "train", "day", "coming", "board", "arrivals", "now", "gaps", "close"].entries()) {
				if (i > 0) {
					await page.keyboard.press(lang === "ar" ? "ArrowLeft" : "ArrowRight");
					await reach(page, id, 60_000);
				}
				for (const [width, height] of sizes) {
					await page.setViewportSize({ width, height });
					const { scroll, client } = await page.locator("#caption").evaluate((n) => ({ scroll: n.scrollHeight, client: n.clientHeight }));
					expect(scroll, `${lang} ${id} at ${width}×${height}: the caption is cut off`).toBeLessThanOrEqual(client + 1);
				}
			}
		}
	});

	test("nobody can press the app inside the frames", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		const box = await page.locator("#handset").boundingBox();
		const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className, [box.x + box.width / 2, box.y + box.height / 2]);
		expect(hit).toBe("shield");
		for (const id of ["phone", "board", "gaps"]) await expect(page.locator(`#${id}`)).toHaveAttribute("inert", "");
	});

	for (const [width, height] of [[1280, 800], [1920, 1080]]) {
		test(`fits ${width}×${height} with no sideways scrolling, phone and screen side by side`, async ({ page }, testInfo) => {
			desktopOnly(testInfo);
			await page.setViewportSize({ width, height });
			for (const lang of ["en", "ar"]) {
				await open(page, `/demo/?lang=${lang}&speed=3`);
				await reach(page, "home");
				const { scrollWidth, innerWidth } = await horizontalOverflow(page);
				expect(scrollWidth, `${lang}: ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
				const handset = await page.locator("#handset").boundingBox();
				const wall = await page.locator("#wall").boundingBox();
				expect(Math.abs(handset.y - wall.y), "side by side").toBeLessThan(80);
				expect(handset.y + handset.height, "the phone ends above the captions").toBeLessThanOrEqual((await page.locator("#band").boundingBox()).y + 1);
			}
		});
	}

	test("on a phone, the captions, the phone and the cafe's screen stack, with no sideways scrolling", async ({ page }, testInfo) => {
		test.skip(testInfo.project.name === "desktop-1280", "a phone-sized window");
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		const caption = await page.locator("#caption").boundingBox();
		const handset = await page.locator("#handset").boundingBox();
		const wall = await page.locator("#wall").boundingBox();
		expect(caption.y).toBeLessThan(handset.y);
		expect(handset.y + handset.height).toBeLessThanOrEqual(wall.y);
		expect(handset.x).toBeGreaterThanOrEqual(0);
		expect(handset.x + handset.width).toBeLessThanOrEqual(innerWidth);
		await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
	});

	test("prefers-reduced-motion: the captions change without moving", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		expect(await page.locator("#caption").evaluate((n) => getComputedStyle(n).transitionDuration)).toBe("0s");
	});

	for (const lang of ["en", "ar"]) {
		test(`[${lang}] axe: no serious or critical problems`, async ({ page }, testInfo) => {
			desktopOnly(testInfo);
			test.setTimeout(60_000);
			await open(page, `/demo/?lang=${lang}&speed=3`);
			await reach(page, "train");
			await page.keyboard.press("Space");
			await settle(page);
			const { violations } = await new AxeBuilder({ page }).analyze();
			const serious = violations.filter((v) => ["serious", "critical"].includes(v.impact));
			expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
		});
	}

	test("/demo without its slash opens the demo", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo?lang=ar&speed=3");
		await expect(page).toHaveURL(/\/demo\/\?lang=ar/);
		await reach(page, "home");
		await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	});

	test("Home links to the demo", async ({ page }) => {
		await page.goto("/?demo=1&lang=en#home");
		const link = page.getByRole("link", { name: /Watch the demo/ });
		await expect(link).toHaveAttribute("href", "demo/?lang=en");
	});
});
