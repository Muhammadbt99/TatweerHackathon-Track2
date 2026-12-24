// The app opened after the festival: one train a day, then no timetable at all.
import { expect, test } from "@playwright/test";

const at = (page, when) => page.clock.install({ time: new Date(`${when}:00+04:00`) });
const only = (page, trains) => page.route("**/data/stations.json", async (route) => {
	const answer = await route.fetch(), body = await answer.json();
	body.trains = trains(body.trains);
	await route.fulfill({ response: answer, json: body });
});
const pilot = () => [["in", "abu-dhabi", "14:25", "liwa", "16:03"], ["home", "liwa", "19:35", "abu-dhabi", "21:15"]].map(([id, fromStation, departs, toStation, arrives]) =>
	({ id, fromStation, departs, toStation, arrives, validFrom: "2027-01-04", validTo: "2027-01-20" }));

test("one train a day: no word of others, and no “Plan from now” once the last one home is too close", async ({ page }) => {
	await at(page, "2027-01-05T18:40");
	await only(page, pilot);
	await page.goto("/?lang=en#train");
	await page.locator("#time-arrive").fill("16:03");
	await page.locator("#time-depart").fill("19:35");
	await page.locator("#time-depart").blur();
	await expect(page.locator("#time-arrive")).toHaveValue("16:03");
	await expect(page.getByRole("button", { name: "Plan from now" })).toHaveCount(0);
	await expect(page.getByText("More trains stop here")).toHaveCount(0);
});

test("no timetable: the app stays on today and asks for the times on your ticket", async ({ page }) => {
	await at(page, "2027-01-22T08:00");
	await only(page, pilot);
	await page.goto("/?lang=en#train");
	await expect(page.locator(".day-shown")).toContainText("22 Jan");
	await page.locator(".stick .big").click();
	await expect(page.locator(".toast")).toContainText("Type the times on your ticket");
	await page.goto("/business.html?lang=en");
	await expect(page.locator("#day")).toContainText("no train timetable for these two weeks");
	await expect(page.locator("#days")).toBeHidden();
});
