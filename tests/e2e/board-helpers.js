// Shared by board.spec.js and join.spec.js: the example's board, an audience phone, and axe.
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { settle } from "./helpers.js";

// The board and an audience phone, in one browser, sharing a room as the stage's pages do.
export async function openBoard(page, lang, room = "e2e") {
	await page.goto(`/board.html?demo=1&room=${room}&lang=${lang}`);
	await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
	await expect(page.locator("#owner .trains li").first()).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
}

export async function tapFromAudience(context, lang, room = "e2e", people = 3) {
	const phone = await context.newPage();
	await phone.goto(`/join.html?demo=1&room=${room}&lang=${lang}`);
	await phone.locator(".chips button").nth(people - 1).click();
	await phone.locator(".join-send").click();
	await expect(phone.locator(".stamp")).toBeVisible();
	return phone;
}

export async function seriousProblems(page) {
	await settle(page);
	const { violations } = await new AxeBuilder({ page }).analyze();
	return violations.filter((v) => ["serious", "critical"].includes(v.impact))
		.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `   ${n.target.join(" ")}`).join("\n")}`).join("\n");
}
