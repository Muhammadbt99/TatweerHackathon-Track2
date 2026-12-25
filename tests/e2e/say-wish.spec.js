// "I couldn't find…" in a visitor's own words: an AI sorts it into the owners' list; without one the phone offers the buttons.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { horizontalOverflow, watchProblems } from "./helpers.js";

const OAT = { what: "t-0123456789ab", name: { en: "Oat milk", ar: "حليب شوفان" }, kind: "food" };
const say = { en: { send: "Send", added: "Added for owners to see", closest: "Is it one of these? Tap it to send.", empty: "What was it? Just name the thing, such as “oat milk”." },
	ar: { send: "أرسل", added: "أُضيف ليراه أصحاب الأعمال", closest: "هل هو أحد هذه؟ اضغط عليه لإرساله.", empty: "ما هو؟ اكتب اسمه فقط، مثل «حليب شوفان»." } };

async function openBox(page, lang, { ai = true, answer = { ok: true, added: [OAT, { what: "taxi" }] }, status = 200 } = {}) {
	const sent = [];
	await page.route("**/api/ask", (r) => r.fulfill({ json: { ok: true, available: ai } }));
	await page.route("**/api/wishes", (r) => (r.request().method() === "POST" ? (sent.push(["tap", r.request().postDataJSON()]), r.fulfill({ json: { ok: true } })) : r.fulfill({ json: { ok: true, wishes: [], have: [], days: 14 } })));
	await page.route("**/api/wishes/say", (r) => { sent.push(["say", r.request().postDataJSON()]); return r.fulfill({ status, json: answer }); });
	await page.goto(`/food.html?lang=${lang}&station=liwa`);
	await page.locator("#wishes summary").click();
	return sent;
}
const box = (page) => page.locator("#wish-text");
const send = (page, lang) => page.locator(".say-wish").getByRole("button", { name: say[lang].send, exact: true });

for (const lang of ["en", "ar"]) {
	test(`${lang}: what a visitor types is sorted, shown back, and pressed below; it passes axe and fits`, async ({ page }) => {
		const problems = watchProblems(page), sent = await openBox(page, lang);
		await expect(page.locator(".say-wish .say-note")).toContainText("Claude"); // said before anything is typed
		await box(page).fill("oat milk and a taxi pls");
		await send(page, lang).click();
		await expect(page.locator(".say-wish .wish-said")).toHaveText(say[lang].added);
		await expect(page.locator(".wish-added li").first()).toHaveText(OAT.name[lang]);
		await expect(page.locator(".wish-added li")).toHaveCount(2);
		await expect(page.locator(".say-wish .wish-help a[href='tel:600535353']")).toBeVisible(); // a taxi: the number, at once
		await expect(page.locator("[data-wish=taxi]")).toHaveAttribute("aria-pressed", "true");
		await expect(box(page)).toHaveValue("");
		await page.locator("[data-wish=taxi]").click(); // already sent
		expect(sent).toEqual([["say", { station: "liwa", text: "oat milk and a taxi pls" }]]);
		const { violations } = await new AxeBuilder({ page }).include("#wishes").analyze();
		expect(violations.map((v) => v.id)).toEqual([]);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
		expect(problems).toEqual([]);
	});

	test(`${lang}: with no AI nothing typed leaves the phone, and the closest button is one tap`, async ({ page }) => {
		const sent = await openBox(page, lang, { ai: false });
		await expect(page.locator(".say-wish .say-note")).toBeHidden();
		await box(page).fill(lang === "en" ? "a toilet!" : "دورة مياه");
		await box(page).press("Enter");
		await expect(page.locator(".say-wish .wish-said")).toHaveText(say[lang].closest);
		expect(sent).toEqual([]);
		await page.locator(".say-wish-out [data-wish=toilet]").click();
		await expect(page.locator("[data-wish=toilet][aria-pressed=true]")).toHaveCount(2); // there and below
		expect(sent).toEqual([["tap", { station: "liwa", what: "toilet" }]]);
	});
}

test("the AI is busy, down, or finds nothing: the visitor is never stuck and keeps their words", async ({ page }) => {
	await openBox(page, "en", { status: 503, answer: { ok: false } });
	await box(page).fill("coffee");
	await send(page, "en").click();
	await expect(page.locator(".say-wish-out [data-wish=coffee]")).toBeVisible();
	await expect(box(page)).toHaveValue("coffee");
	await box(page).fill("a unicorn");
	await send(page, "en").click();
	await expect(page.locator(".say-wish .wish-said")).toHaveText("We have no button for that yet. Is one of these close?");
	await page.unroute("**/api/wishes/say");
	await page.route("**/api/wishes/say", (r) => r.fulfill({ json: { ok: true, added: [] } }));
	await send(page, "en").click();
	await expect(page.locator(".say-wish .wish-said")).toHaveText(say.en.empty);
	await box(page).fill("");
	await send(page, "en").click(); // nothing typed: the box is ready
	await expect(box(page)).toBeFocused();
});

test("changing the language while the AI is sorting keeps the answer", async ({ page }) => {
	await openBox(page, "en");
	await page.unroute("**/api/wishes/say");
	let answer;
	await page.route("**/api/wishes/say", async (r) => { await new Promise((go) => { answer = go; }); await r.fulfill({ json: { ok: true, added: [OAT] } }); });
	await box(page).fill("oat milk");
	await send(page, "en").click();
	await expect.poll(() => typeof answer).toBe("function");
	await page.locator("#lang").click();
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	answer();
	await expect(page.locator(".wish-added li")).toHaveText(OAT.name.ar);
});

for (const lang of ["en", "ar"]) {
	test(`${lang}: owners see one list, most asked first, and one kind at a time`, async ({ page }) => {
		const wish = (what, n, more = {}) => ({ station: "liwa", what, n, days: 2, answers: 0, hours: { 12: n }, ...more });
		await page.route("**/api/wishes", (r) => r.fulfill({ json: { ok: true, days: 14, have: [], wishes: [wish(OAT.what, 9, OAT), wish("taxi", 5), wish("coffee", 2)] } }));
		await page.goto(`/business.html?lang=${lang}`);
		const rows = page.locator("#wishes .wish-list li");
		await expect(rows).toHaveCount(3);
		await expect(rows.first()).toContainText(OAT.name[lang]);
		await page.locator("[data-group=food]").click();
		await expect(rows).toHaveCount(2);
		await page.locator("[data-group=service]").click();
		await expect(rows).toHaveCount(1);
		await expect(page.locator("[data-group=buy]")).toHaveCount(0); // nobody asked for one
		await page.locator("[data-group=all]").click();
		await expect(rows).toHaveCount(3);
		const { violations } = await new AxeBuilder({ page }).include("#wishes").analyze();
		expect(violations.map((v) => v.id)).toEqual([]);
		const { scrollWidth, innerWidth } = await horizontalOverflow(page);
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
	});
}
