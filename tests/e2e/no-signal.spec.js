// "I'm coming" on a bad connection: what the phone says is what the cafe's board has. The server here is a small map
// of what landed, so each test can lose a message, or only its answer.
import { expect, test } from "@playwright/test";
import { t } from "../../js/words.js";

const CAFE = "almaha-cafe", DAY = new Date(Date.now() + 28 * 3600000).toISOString().slice(0, 10);
const name = (word) => t(word, {}, "en");

async function phoneWith(context, net) {
	await context.route("**/api/**", async (r) => {
		const path = new URL(r.request().url()).pathname, method = r.request().method(), id = path.split("/").pop();
		if (path.endsWith("/boards")) return r.fulfill({ json: { ok: true, boards: [CAFE] } });
		if (!path.includes("/visits/")) return r.fulfill({ json: { ok: true, says: {}, reviews: {} } });
		const how = net[method] ?? "ok";
		if (how === "none") return r.abort();
		if (method === "PUT" && how !== "broken" && how !== "full") { net.board.set(id, r.request().postDataJSON()); net.puts++; }
		if (method === "DELETE" && how !== "broken") net.board.delete(id);
		if (how === "lost") return r.abort(); // it landed, its answer did not
		if (how === "full") return r.fulfill({ status: 429, json: { ok: false } });
		if (how === "broken") return r.fulfill({ status: 502, body: "<html>Bad gateway</html>" });
		return r.fulfill({ json: { ok: true, came: false, ready: false } });
	});
	await context.addInitScript(([date]) => {
		if (!localStorage.getItem("liwa.form")) localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", date, arrive: "15:30", depart: "21:20", people: 4, backBefore: 30 }));
	}, [DAY]);
	const page = await context.newPage();
	await page.goto("/?lang=en#train");
	await page.getByRole("button", { name: name("planIt") }).click();
	await order(page, [CAFE]);
	return page;
}
const order = (page, ids) => page.evaluate(async ([ids]) => { const { app } = await import("./js/app.js"); app.setOrder(ids); app.redraw(); }, [ids]);
const people = (page, n) => page.evaluate(async ([n]) => { const { app } = await import("./js/app.js"); app.form.people = n; app.saveForm(); app.redraw(); }, [n]);
const online = (page) => page.evaluate(() => dispatchEvent(new Event("online")));
const press = async (page, word) => {
	await page.locator(`[data-coming="${CAFE}"]`).click();
	await page.locator("#sheet").getByRole("button", { name: name(word), exact: true }).click();
};
const close = (page) => page.locator("#sheet .sheet-close").click();
const network = (how) => ({ board: new Map(), puts: 0, ...how });
const groups = (net) => [...net.board.values()].map((v) => v.people);

test("a login page or a broken server is no signal, and the tap still arrives once", async ({ context }) => {
	const net = network({ PUT: "broken" }), page = await phoneWith(context, net);
	await press(page, "send");
	await expect(page.locator("#sheet .waiting")).toBeVisible();
	await online(page);
	await expect(page.locator("#sheet .waiting")).toBeVisible();
	net.PUT = "ok";
	await online(page);
	await expect(page.locator("#sheet .stamp")).toBeVisible();
	await expect(page.locator("#sheet .waiting")).toHaveCount(0); // the sheet never says both
	expect(groups(net)).toEqual([4]);
	expect(net.puts).toBe(1);
});

test("the answer is lost, and Don't send meets a broken server: it is taken back all the same", async ({ context }) => {
	const net = network({ PUT: "lost", DELETE: "broken" }), page = await phoneWith(context, net);
	await press(page, "send");
	await page.locator("#sheet").getByRole("button", { name: name("dontSend") }).click();
	expect(groups(net)).toEqual([4]);
	await page.waitForTimeout(400);
	net.DELETE = "ok";
	await online(page);
	await expect.poll(() => groups(net)).toEqual([]);
});

test("a trip changed while it waits is not sent as it was", async ({ context }) => {
	const net = network({ PUT: "none" }), page = await phoneWith(context, net);
	await press(page, "send");
	await close(page);
	await people(page, 2);
	await expect(page.locator(".told.waiting")).toHaveCount(0);
	await expect(page.locator(".invite .coming")).toBeVisible();
	net.PUT = "ok";
	await online(page);
	await page.waitForTimeout(400);
	expect(net.puts).toBe(0);
	await press(page, "send");
	await expect(page.locator("#sheet .stamp")).toBeVisible();
	expect(groups(net)).toEqual([2]);
});

test("a change taken back before it went does not reach the board", async ({ context }) => {
	const net = network(), page = await phoneWith(context, net);
	await press(page, "send");
	await expect(page.locator("#sheet .stamp")).toBeVisible();
	await close(page);
	net.PUT = "none";
	await people(page, 2);
	await press(page, "sendChange");
	await expect(page.locator("#sheet .waiting")).toBeVisible();
	await close(page);
	await people(page, 4);
	net.PUT = "ok";
	await online(page);
	await page.waitForTimeout(400);
	expect(groups(net)).toEqual([4]);
	await expect(page.locator(".told")).toContainText(name("onBoard"));
});

test("a place taken out of the day while it waits: nothing stays on the board", async ({ context }) => {
	const net = network({ PUT: "lost" }), page = await phoneWith(context, net);
	await press(page, "send");
	await close(page);
	expect(groups(net)).toEqual([4]);
	await order(page, []);
	await online(page);
	await expect.poll(() => groups(net)).toEqual([]);
	await expect(page.locator(".told.lost")).toHaveCount(0);
});

test("two tabs: taken back in one is taken back in both", async ({ context }) => {
	const net = network({ PUT: "none", DELETE: "ok" }), page = await phoneWith(context, net);
	await press(page, "send");
	await close(page);
	const other = await context.newPage();
	await other.goto(page.url());
	await expect(other.locator(".told.waiting")).toBeVisible();
	await press(page, "dontSend");
	await expect(other.locator(".told.waiting")).toHaveCount(0);
	net.PUT = "ok";
	await online(other); await online(page);
	await page.waitForTimeout(400);
	expect(groups(net)).toEqual([]);
});

test("a full train stops waiting, and says so", async ({ context }) => {
	const net = network({ PUT: "none" }), page = await phoneWith(context, net);
	await press(page, "send");
	await close(page);
	net.PUT = "full";
	for (let n = 0; n < 4; n++) { await online(page); await page.waitForTimeout(150); }
	await expect(page.locator(".told.waiting")).toHaveCount(0);
	await expect(page.locator("#toast, .toast").first()).toContainText(name("notSent"));
});

for (const signal of ["ok", "none"]) test(`End my trip: no cafe goes on expecting them (signal: ${signal})`, async ({ context }) => {
	const net = network(), page = await phoneWith(context, net);
	await press(page, "send");
	await expect(page.locator("#sheet .stamp")).toBeVisible();
	await close(page);
	expect(groups(net)).toEqual([4]);
	net.DELETE = signal;
	page.on("dialog", (d) => d.accept());
	await Promise.all([page.waitForNavigation(), page.evaluate(async () => { const { app } = await import("./js/app.js"); app.endTrip(); })]);
	if (signal === "none") { expect(groups(net)).toEqual([4]); net.DELETE = "ok"; await page.reload(); }
	await expect.poll(() => groups(net)).toEqual([]);
	await expect.poll(() => page.evaluate(() => localStorage.getItem("liwa.sent") ?? "{}")).toBe("{}");
});
