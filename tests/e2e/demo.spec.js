// The self-playing demo (demo/): the real app in a big phone, and the cafe's screen and the business page in a
// tablet that comes in only for the scenes about them.
// It plays faster here (?speed=), so a few scenes fit in one test.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, settle, watchProblems } from "./helpers.js";
import { CAPTIONS } from "../../demo/captions.js";

const scene = (page) => page.evaluate(() => document.body.dataset.scene);
const progress = (page) => page.locator("#progress").getAttribute("aria-valuenow").then(Number);
const phone = (page) => page.frameLocator("#phone");

// Wait for a scene to be on screen, its steps done and its caption's numbers read (data-ready).
async function reach(page, id, timeout = 40_000) {
	await page.waitForFunction(
		(id) => document.body.dataset.scene === id && document.body.dataset.ready === "true",
		id,
		{ timeout },
	);
}
const IDS = ["home", "train", "day", "cost", "coming", "board", "arrivals", "now", "help", "food", "business", "listing", "close"];
const N = IDS.length;
const at = (id) => IDS.indexOf(id);

// The middle of a box lies inside another box.
const inside = (box, outer) => {
	const x = box.x + box.width / 2, y = box.y + box.height / 2;
	return x >= outer.x && x <= outer.x + outer.width && y >= outer.y && y <= outer.y + outer.height;
};

// Open the demo. Not waiting for every frame to load, or the first scene could be over already.
const open = (page, url) => page.goto(url, { waitUntil: "domcontentloaded" });

// Most checks do not depend on the window size, so they run once, in the desktop project.
const desktopOnly = (testInfo) => test.skip(testInfo.project.name !== "desktop-1280", "the same at every size");

test.describe("demo", () => {
	test("the demo shows no scroll bars, in itself or in its frames; the site's are in its colours", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo/?lang=en");
		await reach(page, "home");
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth)).toBe("none");
		await expect(phone(page).locator("#demo-bare")).toHaveCount(1);
		await page.goto("/");
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarColor)).toMatch(/229, 176, 76/);
	});

	test("a caption appears once, with its numbers, and is never swapped for another while it shows", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(90_000);
		await page.addInitScript(() => {
			window.__lines = [];
			new MutationObserver(() => {
				const main = document.getElementById("main");
				if (main && main.textContent) window.__lines.push([document.body.dataset.scene, main.textContent]);
			}).observe(document, { subtree: true, childList: true, characterData: true });
		});
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "coming");
		const lines = await page.evaluate(() => window.__lines);
		for (const id of ["train", "day", "cost"]) {
			const shown = [...new Set(lines.filter(([scene]) => scene === id).map(([, text]) => text))];
			expect(shown, `${id} showed ${shown.length} different sentences`).toHaveLength(1);
			if (id !== "train") expect(shown[0]).toMatch(/\d/); // that one has no numbers in it
		}
	});

	test("Space pauses even after a button was clicked, and a language switch keeps what the scene opened", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(90_000);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "train");
		await page.getByRole("button", { name: "Next" }).click();
		await reach(page, "day");
		await page.keyboard.press("Space");
		await expect(page.locator("body")).toHaveClass(/paused/);
		await expect(page.locator("#progress")).toHaveAttribute("aria-valuetext", "Scene 3 of 13");
		await page.keyboard.press("Space");
		await reach(page, "cost");
		await page.keyboard.press("Space");
		await page.getByRole("button", { name: "عربي", exact: true }).click();
		await reach(page, "cost");
		await expect(phone(page).locator("html")).toHaveAttribute("dir", "rtl");
		await expect(phone(page).locator("#main details.cost")).toHaveAttribute("open", "");
		await expect(page.locator("#main")).toContainText("512");
	});

	test("plays the real app through at least 4 scenes, with no errors and nothing sent", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(120_000);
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
		await expect(phone(page).locator("body.is-demo")).toHaveCount(1);
		// it moves on by itself...
		await reach(page, "train");
		// ...and here we pause it and step through with Next, so a slow computer cannot miss a scene
		await page.getByRole("button", { name: "Pause" }).click();
		const captions = new Set([await page.locator("#main").textContent()]);
		for (const id of ["day", "cost", "coming", "board"]) {
			await page.getByRole("button", { name: "Next" }).click();
			await reach(page, id);
			captions.add(await page.locator("#main").textContent());
		}
		expect(captions.size, "every scene has its own caption").toBe(5);
		// the numbers in the captions come off the real screens
		await expect(page.locator("#main")).toContainText(/\d+/);
		await expect(page.frameLocator("#board").locator("#owner-more .totals .stat:first-child dd strong")).toHaveText(/[1-9]/);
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
		await expect(page.locator("body")).toHaveClass(/paused/);
		const stopped = await progress(page);
		await page.waitForTimeout(1500);
		expect(await progress(page)).toBe(stopped);
		expect(await scene(page)).toBe("train");

		await page.keyboard.press("Space");
		await expect(page.locator("body")).not.toHaveClass(/paused/);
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
		await expect(page.frameLocator("#board").locator("#owner-more .totals .stat:first-child dd strong")).toHaveText(/[1-9]/);
		await expect(page.frameLocator("#board").locator("#lines .line:not(.blank)")).toHaveCount(1);
	});

	test("EN/AR switches the captions, the controls and the app in the phone", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		await page.keyboard.press("Space"); // stay on Home, so a busy machine cannot move on mid-check
		await page.getByRole("button", { name: "عربي", exact: true }).click();
		await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
		await expect(page.locator("#main")).toHaveText(CAPTIONS.home.main.ar);
		await expect(page.locator("#pause")).toContainText("تشغيل"); // paused, so it offers to play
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
		test.setTimeout(240_000);
		const problems = watchProblems(page);
		await open(page, "/demo/?lang=en&speed=10");
		await reach(page, "now", 90_000);
		// the pretend clock runs the day on to "Leave now", and stops there
		await page.waitForFunction(() => document.getElementById("main").textContent.includes("Leave now"), null, { timeout: 30_000 });
		await expect(phone(page).locator("body")).toHaveAttribute("data-phase", "leave");
		// the last card shows for a second at this speed: seen as it comes, not after a busy machine has moved on
		await page.waitForFunction(() => document.body.dataset.scene === "close" && !document.getElementById("honest").hidden, null, { timeout: 90_000 });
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

	test("the food scene opens the food page in demo mode, fills a made-up example's basket, and sends nothing", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(150_000);
		const api = [];
		page.on("request", (request) => { if (request.url().includes("/api/")) api.push(request.url()); });
		await open(page, "/demo/?lang=en&speed=4");
		await reach(page, "home");
		await page.keyboard.press("Space");
		for (const id of IDS.slice(1, at("food") + 1)) {
			await page.keyboard.press("ArrowRight");
			await reach(page, id, 60_000);
		}
		const food = phone(page);
		await expect(food.locator("#examples .food-card").first().locator(".demo-tag")).toHaveText("Example: made up");
		await expect(food.locator("#examples .food-card").first().locator(".example-message")).toContainText("2 × Chicken machboos", { timeout: 15_000 });
		await expect(page.locator("#main")).toHaveText(/^Menus with prices\. \u2068?Bait Al Rutab Kitchen\u2069?\sis an example, and says so\.$/);
		expect(await page.locator("#phone").evaluate((f) => f.contentWindow.location.search)).toContain("demo=1");
		expect(api, "the demo never talks to the server").toEqual([]);
	});

	test("the captions fit their space in every scene, at laptop and TV sizes", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(300_000);
		const sizes = [[1280, 800], [1366, 768], [1920, 1080]];
		for (const lang of ["en", "ar"]) {
			await open(page, `/demo/?lang=${lang}&speed=4`);
			await reach(page, "home");
			await page.keyboard.press("Space");
			for (const [i, id] of IDS.entries()) {
				if (i > 0) {
					await page.keyboard.press(lang === "ar" ? "ArrowLeft" : "ArrowRight");
					await reach(page, id, 60_000);
				}
				for (const [width, height] of sizes) {
					await page.setViewportSize({ width, height });
					await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // the demo has fitted itself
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
		for (const id of ["phone", "board", "biz"]) await expect(page.locator(`#${id}`)).toHaveAttribute("inert", "");
	});

	for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080]]) {
		test(`fits ${width}×${height} with no scrolling: one big phone, and the story beside it`, async ({ page }, testInfo) => {
			desktopOnly(testInfo);
			await page.setViewportSize({ width, height });
			for (const lang of ["en", "ar"]) {
				await open(page, `/demo/?lang=${lang}&speed=3`);
				await reach(page, "home");
				const { scrollWidth, innerWidth } = await horizontalOverflow(page);
				expect(scrollWidth, `${lang}: ${scrollWidth}px wide in a ${innerWidth}px window`).toBeLessThanOrEqual(innerWidth);
				const handset = await page.locator("#handset").boundingBox();
				const caption = await page.locator("#caption").boundingBox();
				const band = await page.locator("#band").boundingBox();
				expect(handset.height, `${lang}: the phone is as tall as the window allows`).toBeGreaterThan(height * 0.8);
				expect(handset.y).toBeGreaterThanOrEqual(0);
				expect(handset.y + handset.height, `${lang}: the whole phone is on screen`).toBeLessThanOrEqual(height);
				// the story stands beside the phone, never over it: right of it in English, left of it in Arabic
				for (const box of [caption, band]) {
					if (lang === "en") expect(box.x).toBeGreaterThanOrEqual(handset.x + handset.width);
					else expect(box.x + box.width).toBeLessThanOrEqual(handset.x);
				}
				expect(band.y + band.height, `${lang}: the buttons are on screen`).toBeLessThanOrEqual(height);
				// the headline is big enough to read from a couple of metres
				const size = await page.locator("#main").evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
				expect(size).toBeGreaterThanOrEqual(height >= 900 ? 56 : 44);
			}
		});
	}

	test("the cafe's screen comes in only for the scenes about it, as big as the phone", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(180_000);
		await page.setViewportSize({ width: 1440, height: 900 });
		await open(page, "/demo/?lang=en&speed=4");
		await reach(page, "home");
		await page.keyboard.press("Space");
		const shown = (selector) => page.locator(selector).evaluate((n) => getComputedStyle(n).visibility === "visible" && Number(getComputedStyle(n).opacity) > 0.5);
		for (const [i, id] of IDS.entries()) {
			if (i > 0) {
				await page.keyboard.press("ArrowRight");
				await reach(page, id, 60_000);
			}
			await page.waitForTimeout(900); // the devices glide into place
			const tablet = ["board", "arrivals", "business", "listing"].includes(id);
			expect(await shown(".wall-side"), `${id}: the cafe's screen ${tablet ? "shows" : "is away"}`).toBe(tablet);
			// the phone: big on its own, small beside the board while it sends, away for the others
			expect(await shown(".phone-side"), `${id}: the phone`).toBe(!tablet || id === "board");
			if (tablet) {
				const box = await page.locator("#wall").boundingBox();
				expect(box.height, `${id}: the tablet is big`).toBeGreaterThan(600);
			}
		}
	});

	test("the Sound button: off until somebody taps, then on; the choice is kept, and it is a real toggle", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		await open(page, "/demo/?lang=en&speed=3");
		await reach(page, "home");
		const button = page.getByRole("button", { name: "Sound", exact: true });
		await expect(button).toHaveAttribute("aria-pressed", "false"); // nothing may play before a tap
		await expect(button).toContainText("off");
		await page.locator("#heading").click(); // the first tap anywhere turns it on
		await expect(button).toHaveAttribute("aria-pressed", "true");
		await expect(button).toContainText("on");
		await button.click();
		await expect(button).toHaveAttribute("aria-pressed", "false");
		// after a reload, a tap anywhere no longer turns it on: off was chosen
		await page.reload({ waitUntil: "domcontentloaded" });
		await reach(page, "home");
		await page.locator("#heading").click();
		await expect(button).toHaveAttribute("aria-pressed", "false");
		await button.focus();
		await page.keyboard.press("Enter");
		await expect(button).toHaveAttribute("aria-pressed", "true");
		expect(await page.evaluate(() => localStorage.getItem("liwa.sound.demo"))).toBe("on");
	});

	test("on a phone, the caption and then one frame, the one the scene is about, fitting the screen", async ({ page }, testInfo) => {
		test.skip(testInfo.project.name === "desktop-1280", "a phone-sized window");
		test.setTimeout(90_000);
		for (const lang of ["en", "ar"]) {
			await open(page, `/demo/?lang=${lang}&speed=4`);
			await reach(page, "home");
			await page.keyboard.press("Space");
			for (const [id, shown, hidden] of [["home", "#handset", "#wall"], ["board", "#wall", "#handset"]]) {
				if (id !== "home") {
					for (let i = 0; i < at("board"); i++) await page.keyboard.press(lang === "ar" ? "ArrowLeft" : "ArrowRight");
					await reach(page, id, 60_000);
				}
				await page.evaluate(() => scrollTo(0, 0));
				const { scrollWidth, innerWidth } = await horizontalOverflow(page);
				expect(scrollWidth, `${lang} ${id}: sideways scrolling`).toBeLessThanOrEqual(innerWidth);
				await expect(page.locator(hidden)).toBeHidden();
				const caption = await page.locator("#caption").boundingBox();
				const box = await page.locator(shown).boundingBox();
				const height = page.viewportSize().height;
				expect(caption.y + caption.height, `${lang} ${id}: the caption is above the frame`).toBeLessThanOrEqual(box.y + 1);
				expect(box.x).toBeGreaterThanOrEqual(0);
				expect(box.x + box.width).toBeLessThanOrEqual(innerWidth);
				if (height >= 700) expect(box.y + box.height, `${lang} ${id}: the whole frame is on the first screen`).toBeLessThanOrEqual(height + 1);
				else expect(box.y, `${lang} ${id}: on the smallest phones the frame stays big enough to read, and starts on the first half`).toBeLessThanOrEqual(height * 0.55);
			}
			// the board is drawn at a phone's width, so its words are a readable size
			const scale = await page.locator("#board").evaluate((n) => n.getBoundingClientRect().width / n.offsetWidth);
			expect(scale).toBeGreaterThan(0.6);
		}
	});

	test("quick presses all count: 3 Backs, 20 Nexts, 20 Backs, and Next during the slow Now", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(120_000);
		const problems = watchProblems(page);
		await open(page, "/demo/?lang=en&speed=2");
		await reach(page, "home");
		await page.keyboard.press("Space");
		for (let i = 0; i < at("arrivals"); i++) await page.keyboard.press("ArrowRight");
		await reach(page, "arrivals", 60_000);
		// each press moves on from the last press, even while a scene is getting ready
		for (let i = 0; i < 3; i++) await page.locator("#back").click();
		await expect(page.locator("#count")).toHaveText(`Scene ${at("arrivals") - 2} of ${N}`); // at once
		await reach(page, IDS[at("arrivals") - 3], 60_000);
		for (let i = 0; i < 20; i++) await page.locator("#next").click();
		await reach(page, IDS[(at("arrivals") - 3 + 20) % N], 60_000);
		for (let i = 0; i < 20; i++) await page.locator("#back").click();
		await reach(page, IDS[(((at("arrivals") - 3) % N) + N) % N], 60_000);
		// Now takes seconds (the day plays on to "Leave now"); Next answers at once all the same
		for (let i = 0; i < at("now") - at("arrivals") + 3; i++) await page.keyboard.press("ArrowRight");
		await page.waitForFunction(() => document.body.dataset.scene === "now");
		await page.waitForTimeout(800);
		await page.keyboard.press("ArrowRight");
		await expect(page.locator("#count")).toHaveText(`Scene ${at("help") + 1} of ${N}`, { timeout: 500 });
		await reach(page, "help", 60_000);
		expect(problems).toEqual([]);
	});

	test("the arrivals scene shows the arrival line, with the ring around its train", async ({ page }, testInfo) => {
		desktopOnly(testInfo);
		test.setTimeout(150_000);
		for (const [width, height] of [[1920, 1080], [1280, 800]]) {
			for (const lang of ["en", "ar"]) {
				await page.setViewportSize({ width, height });
				await open(page, `/demo/?lang=${lang}&speed=3`);
				await reach(page, "home");
				await page.keyboard.press("Space");
				for (let i = 0; i < at("arrivals"); i++) await page.keyboard.press(lang === "ar" ? "ArrowLeft" : "ArrowRight");
				await reach(page, "arrivals", 60_000);
				const wall = await page.locator("#wall").boundingBox();
				const line = await page.frameLocator("#board").locator("#lines .line:not(.blank)").boundingBox();
				const spot = await page.locator("#spot").boundingBox();
				expect(inside(line, wall), `${lang} ${width}: the arrival line is in the frame`).toBe(true);
				expect(spot, `${lang} ${width}: the ring shows`).not.toBeNull();
				expect(inside(spot, wall), `${lang} ${width}: the ring is in the frame`).toBe(true);
				expect(inside(spot, line), `${lang} ${width}: the ring is on the line`).toBe(true);
			}
		}
	});

	for (const name of ["board", "business"]) {
		test(`if ${name}.html fails to open, nothing throws and the keys still work`, async ({ page }, testInfo) => {
			desktopOnly(testInfo);
			test.setTimeout(60_000);
			const errors = [];
			page.on("pageerror", (error) => errors.push(error.message));
			await page.route(`**/${name}.html*`, (route) => route.abort());
			await open(page, "/demo/?lang=en&speed=3");
			await reach(page, "home", 30_000);
			await page.keyboard.press("Space");
			await page.keyboard.press("ArrowRight");
			await reach(page, "train", 30_000);
			await page.keyboard.press("ArrowLeft");
			await expect(page.locator("#count")).toHaveText(`Scene 1 of ${N}`);
			expect(errors).toEqual([]);
		});
	}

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

	test("the app does not link to the demo or play by itself: the demo lives at /demo/ only", async ({ page }) => {
		await page.goto("/?lang=en#home");
		await expect(page.locator('a[href*="demo/"]')).toHaveCount(0);
		await expect(page.locator("#example")).toBeHidden(); // no example data without ?demo=1
	});
});
