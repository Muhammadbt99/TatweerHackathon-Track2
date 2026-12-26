// "Did this plan help?": asked on Now once the train home has gone, sent with only the date, the station
// and the answer, and asked once per trip.
import { expect, test } from "@playwright/test";

const trip = { station: "liwa", date: "2026-12-19", arrive: "15:30", depart: "19:20", people: 2, backBefore: 30 };

test("after the train home has gone, Now asks once whether the plan helped, and sends only the answer", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-19T11:00:00Z")); // 15:00 in the UAE
	await page.addInitScript((form) => {
		if (sessionStorage.seeded) return;
		sessionStorage.seeded = 1;
		localStorage.setItem("liwa.lang", '"en"');
		localStorage.setItem("liwa.form", JSON.stringify(form));
	}, trip);
	const sent = [];
	await page.route("**/api/feedback", async (route) => {
		sent.push(route.request().postDataJSON());
		await route.fulfill({ contentType: "application/json", body: '{"ok":true}' });
	});
	await page.goto("/#day");
	await page.waitForTimeout(500); // sooner than this, it is the second half of a double tap
	await page.getByRole("button", { name: "Start my day" }).click();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "now");
	await expect(page.locator(".feedback")).toHaveCount(0); // not during the day

	await page.clock.setFixedTime(new Date("2026-12-19T15:30:00Z")); // 19:30: the 19:20 has gone
	await expect(page.locator(".feedback h2")).toHaveText("Did this plan help?");
	await page.getByRole("button", { name: "Yes" }).click();
	await page.getByLabel("What would have made it better? (optional)").fill("More cafes near the fort");
	await page.getByRole("button", { name: "Send", exact: true }).click();
	await expect(page.locator(".feedback-thanks")).toBeVisible();
	expect(sent).toEqual([{ helped: true, words: "More cafes near the fort", date: "2026-12-19", station: "liwa" }]);

	await page.reload();
	await expect(page.locator("body")).toHaveAttribute("data-screen", "now");
	await page.waitForTimeout(1500);
	await expect(page.locator(".feedback")).toHaveCount(0); // asked once per trip
});

test("with no connection it says so, and lets you try again", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-19T11:00:00Z"));
	await page.addInitScript((form) => {
		if (sessionStorage.seeded) return;
		sessionStorage.seeded = 1;
		localStorage.setItem("liwa.lang", '"en"');
		localStorage.setItem("liwa.form", JSON.stringify(form));
	}, trip);
	await page.route("**/api/feedback", (route) => route.abort());
	await page.goto("/#day");
	await page.waitForTimeout(500); // sooner than this, it is the second half of a double tap
	await page.getByRole("button", { name: "Start my day" }).click();
	await page.clock.setFixedTime(new Date("2026-12-19T15:30:00Z"));
	await page.getByRole("button", { name: "Not really" }).click();
	await page.getByRole("button", { name: "Send", exact: true }).click();
	await expect(page.locator(".feedback-said")).toHaveText("Not sent: no connection. Try again.");
	await expect(page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
});
