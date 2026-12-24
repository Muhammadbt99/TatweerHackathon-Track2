// Past trips on this phone, a link that shows a day to family, the weather and what to bring, the festival
// on the chosen day, and the owner's trains with a ready post. All on 19 Dec 2026, a festival Saturday.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SATURDAY = new Date("2026-12-19T06:00:00Z"); // 10:00 in the UAE
const FORECAST = { daily: { time: ["2026-12-19"], temperature_2m_max: [31.2], temperature_2m_min: [13.6], precipitation_sum: [0], wind_speed_10m_max: [34] } };

test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(SATURDAY);
	await page.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: FORECAST }));
});

test("starting a day keeps it in past trips, which plans it again and shares a link to it", async ({ page }) => {
	await page.goto("/?lang=en#train");
	await expect(page.locator(".events-day")).toContainText("Festival that day: Nitro Circus");
	const chips = page.locator(".times .chips");
	await chips.nth(0).getByRole("button", { name: "15:30", exact: true }).click();
	await chips.nth(1).getByRole("button", { name: "21:20", exact: true }).click();
	await page.getByRole("button", { name: "Plan my day" }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "day");
	// the forecast for the day, and what to bring for it
	await expect(page.locator(".weather")).toContainText("Up to 31° in the day, 14° at night.");
	await expect(page.locator(".weather li")).toHaveText([/Warm/, /warm layer/, /Windy/]);
	const places = await page.locator(".ticket .stop.place").count();
	await page.waitForTimeout(500); // sooner than this, it is the second half of a double tap
	await page.getByRole("button", { name: "Start my day" }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "now");
	await expect(page.locator(".weather")).toHaveCount(0); // said once, on My day

	const [kept] = await page.evaluate(() => JSON.parse(localStorage.getItem("liwa.trips")));
	expect(kept).toMatchObject({ station: "liwa", date: "2026-12-19", arrive: 930, depart: 1280 });
	expect(kept.order).toHaveLength(places);

	// End my trip forgets the plan, not the past trips
	page.once("dialog", (d) => d.accept());
	await page.getByRole("button", { name: "End my trip" }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "home");
	await expect(page.locator(".trip-card")).toHaveCount(0);
	const history = page.locator(".history");
	await expect(history.getByRole("heading", { name: "Your past trips" })).toBeVisible();
	await expect(history).toContainText("Liwa · Sat 19 Dec");
	await expect(history).toContainText("15:30–21:20");
	expect((await new AxeBuilder({ page }).include(".history").analyze()).violations).toEqual([]);

	// the link opens the same day, read-only
	await page.evaluate(() => { navigator.share = undefined; });
	await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
	await history.getByRole("button", { name: "Share" }).click();
	const link = await page.evaluate(() => navigator.clipboard.readText());
	expect(link).toMatch(/\/trip\.html#[A-Za-z0-9_-]+$/);
	await page.goto(link);
	await expect(page.locator("#title")).toHaveText("Our day in Liwa");
	await expect(page.locator("#line li")).toHaveCount(places + 3);
	await expect(page.locator("#line li").first()).toContainText("15:30");
	await expect(page.locator("#line li").last()).toContainText("21:20");
	await expect(page.locator(".weather")).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

	// plan it again: same trains and places, from today
	await page.goto("/?lang=en#home");
	await page.locator(".history").getByRole("button", { name: "Plan this again" }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "train");
	await expect(page.locator("#time-arrive")).toHaveValue("15:30");
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem("liwa.order")))).toEqual(kept.order);
});

test("a broken trip link says so", async ({ page }) => {
	await page.goto("/trip.html?lang=en#nonsense");
	await expect(page.locator("#lede")).toHaveText("This link is not a day we can show. Ask for it again.");
});

test("a business owner sees about how many visitors come by train today, and each train still to come with a ready post", async ({ page }) => {
	const shop = { id: "0123456789abcdef", name: "Umm Saeed Kitchen", kind: "stall", about: null, lat: 23.14, lon: 53.77, station: "liwa", cover: null,
		phone: null, whatsapp: null, menu: [], today: { status: "open", soldOut: [] } };
	const counts = Object.fromEntries(["view", "scan", "menu", "directions", "share", "order"].map((w) => [w, { today: 0, days14: 0 }]));
	await page.route("**/api/listings/0123456789abcdef", (route) => route.fulfill({ json: { ok: true, listing: shop, shown: true, counts } }));
	await page.addInitScript(() => { localStorage.setItem("liwa.listing", JSON.stringify({ id: "0123456789abcdef", key: "k" })); navigator.share = undefined; });
	await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/mine.html?lang=en");
	// the same estimate as business.html, for today at the business's station, and for each train still to come
	await expect(page.locator(".own-expect strong")).toHaveText(/^About [\d,]+ visitors at Liwa station$/);
	await expect(page.locator(".own-expect span")).toHaveText(/^Likely between [\d,]+ and [\d,]+$/);
	const trains = page.locator(".own-trains li");
	await expect(trains).toHaveText([/15:30 train arrives\s*about [\d,]+ on it/, /16:45 train arrives/, /18:40 train arrives/]); // 09:20 has come and gone
	await expect(page.getByRole("link", { name: "The next two weeks" })).toHaveAttribute("href", "business.html?lang=en");
	await trains.first().getByRole("button", { name: "Post for this train" }).click();
	const text = await page.evaluate(() => navigator.clipboard.readText());
	expect(text).toMatch(/^Umm Saeed Kitchen: open for the 15:30 train at Liwa station\. Menu and directions: .*\/l\/0123456789abcdef$/);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
