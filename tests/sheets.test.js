import { describe, it } from "node:test";
import assert from "node:assert/strict";

describe("phone numbers in the ride sheet", () => {
	it("are written one way: 600 and 800 numbers in two groups, landlines as 02 894 8000", async () => {
		const { phoneShown } = await import("../js/words.js");
		assert.equal(phoneShown("600535353"), "600 53 53 53");
		assert.equal(phoneShown("80022739"), "800 22739");
		assert.equal(phoneShown("+97128948000"), "02 894 8000");
		assert.equal(phoneShown("999"), "999");
	});
});
