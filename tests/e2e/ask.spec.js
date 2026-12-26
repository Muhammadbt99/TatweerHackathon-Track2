// Ask about Liwa: a visitor asks, the answer shows under the question, a follow-up carries the earlier one,
// and without a key on the server (as here) the page and its links say nothing is available.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function answering(page, answers) {
	const asked = [];
	await page.route("**/api/ask", async (route) => {
		if (route.request().method() === "GET") return route.fulfill({ json: { ok: true, available: true } });
		asked.push(route.request().postDataJSON());
		const next = answers.shift();
		if (typeof next === "number") return route.fulfill({ status: next, json: { ok: false } });
		return route.fulfill({ json: { ok: true, answer: next } });
	});
	return asked;
}

test("a visitor asks, sees the answer, and a follow-up carries the earlier question", async ({ page }) => {
	const asked = await answering(page, ["The 14:10 train reaches Liwa at 15:30. Trust the time on your ticket.", "About 75 minutes by car."]);
	await page.goto("/ask.html?lang=en");
	await expect(page.getByRole("heading", { name: "Ask about Liwa" })).toBeVisible();
	await expect(page.locator("#note")).toContainText("Claude, an AI service");
	await page.getByLabel("Your question").fill("When does the afternoon train arrive?");
	await page.getByRole("button", { name: "Ask", exact: true }).click();
	await expect(page.locator(".ask-a")).toContainText(/The 14:10 train reaches Liwa at 15:30/);
	await expect(page.getByLabel("Your question")).toHaveValue("");
	await page.getByRole("button", { name: "How do I get to Tal Moreeb from the station?" }).click();
	await expect(page.locator(".ask-a")).toHaveCount(2);
	expect(asked[0]).toEqual({ question: "When does the afternoon train arrive?", lang: "en", before: [] });
	expect(asked[1].before).toEqual([{ question: "When does the afternoon train arrive?", answer: "The 14:10 train reaches Liwa at 15:30. Trust the time on your ticket." }]);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("Arabic, a declined question and a busy server each get a plain line", async ({ page }) => {
	await answering(page, [null, 429]);
	await page.goto("/ask.html?lang=ar");
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await page.getByLabel("سؤالك").fill("مرحبا");
	await page.getByRole("button", { name: "اسأل", exact: true }).click();
	await expect(page.locator(".ask-a.none")).toContainText("لا أستطيع الإجابة");
	await page.getByLabel("سؤالك").fill("مرحبا");
	await page.getByRole("button", { name: "اسأل", exact: true }).click();
	await expect(page.locator("#status")).toHaveText("كثيرون يسألون الآن. حاول بعد دقيقة.");
});

test("with no key on the server there is no form, and Home shows no Ask link", async ({ page }) => {
	await page.goto("/ask.html?lang=en");
	await expect(page.locator("#status")).toHaveText("Asking is not available right now. Everything else in the app works.");
	await expect(page.locator("#form")).toBeHidden();
	await page.goto("/?lang=en");
	await expect(page.locator(".doors")).toBeVisible();
	await expect(page.getByRole("link", { name: /Ask about Liwa/ })).toHaveCount(0);
});

test("Home shows the Ask link when the server can answer", async ({ page }) => {
	await answering(page, []);
	await page.goto("/?lang=en");
	await page.getByRole("link", { name: /Ask about Liwa/ }).click();
	await expect(page).toHaveURL(/ask\.html\?lang=en/);
});
