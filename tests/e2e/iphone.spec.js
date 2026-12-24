// What an iPhone does differently: its calendar only takes a file that comes from a website.
import { expect, test } from "@playwright/test";

test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", hasTouch: true, isMobile: true });

test("on an iPhone, “Add to my calendar” opens a calendar file from our own site", async ({ page }) => {
	await page.goto("/together.html?demo=1&lang=en");
	const file = page.waitForRequest(/\/api\/calendar\/[0-9a-f]{32}\.ics$/);
	await page.evaluate(async () => {
		const { giveCalendar } = await import("./js/ics.js");
		giveCalendar("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n", "x.ics");
	});
	const answer = await page.request.get((await file).url());
	expect(answer.status()).toBe(200);
	expect(answer.headers()["content-type"]).toContain("text/calendar");
	expect(await answer.text()).toContain("BEGIN:VCALENDAR");
});
