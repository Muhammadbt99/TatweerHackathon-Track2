// The day's festival events show only when your trains leave time for the festival.
import { test, expect } from "@playwright/test";
import { LANGS, openApp, words } from "./helpers.js";

for (const lang of LANGS) {
	test(`${lang}: no festival events beside "no time for the festival"; they come back with trains that fit`, async ({ page }) => {
		const say = words(lang);
		await openApp(page, lang, "day");
		const note = page.locator(".notice.fest"), events = page.locator("#main .events");
		await expect(note).toContainText(say("festNoFit"));
		await expect(events).toHaveCount(0);
		await note.getByRole("button").click();
		await expect(note).toHaveCount(0);
		await expect(events).toContainText(say("eventsTitle"));
	});
}
