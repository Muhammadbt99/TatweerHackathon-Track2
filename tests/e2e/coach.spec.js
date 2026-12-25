// A tour of 40: plan the day like anybody, then write to each place that it can seat them.
import { test, expect } from "@playwright/test";

test("a tour guide holds plus to 40, plans the day, and the message asks if there is room", async ({ page }) => {
	await page.clock.setFixedTime(new Date("2026-12-26T08:00:00+04:00"));
	await page.addInitScript(() => { if (!localStorage.getItem("liwa.form")) localStorage.setItem("liwa.form", JSON.stringify({ station: "liwa", by: "tour", start: "town-liwa", date: "2026-12-27", arrive: "10:00", depart: "21:00", people: 12, backBefore: 30 })); });
	await page.goto("/?lang=en#train");
	const box = page.locator(".stepper"), plus = box.getByRole("button").last();
	await plus.click();
	await expect(box.locator("output")).toHaveText("15");
	for (let i = 0; i < 4; i++) await plus.click();
	await expect(box.locator("output")).toHaveText("40");
	await page.locator(".one-cafe").click(); // one place only: it knows you are 40
	await expect(page.locator('[data-key="people"]')).toHaveValue("40");
	await page.goBack();
	await page.locator("#main form.tray button.big").click();
	await page.locator(".tell").first().click();
	await expect(page.locator(".message")).toContainText("40 people");
	await expect(page.locator(".message")).toContainText("room for all of us");
	await page.goto("/?lang=en#train"); // back to the form: still 40, and never 40 in a taxi
	await expect(box.locator("output")).toHaveText("40");
});

test("holding plus keeps counting", async ({ page }) => {
	await page.goto("/?by=tour&lang=en#train");
	const output = page.locator(".stepper output"), plus = page.locator(".stepper button").last();
	await plus.scrollIntoViewIfNeeded();
	const box = await plus.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await expect.poll(async () => Number(await output.textContent())).toBeGreaterThan(8);
	await page.mouse.up();
	const n = await output.textContent();
	await page.waitForTimeout(400);
	await expect(output).toHaveText(n); // it stops when you let go
});
