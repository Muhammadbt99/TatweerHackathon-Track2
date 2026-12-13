// Browser tests. `npm test` stays the zero-dependency unit tests; these run with `npm run test:e2e`.
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 8137); // PORT=8xxx lets two copies of the repo test at once
const CI = Boolean(process.env.CI);
// Windows and the setup-python action call it "python"; plain Linux often only has "python3".
const python = process.env.PYTHON ?? (spawnSync("python", ["--version"]).status === 0 ? "python" : "python3");

// The three sizes we promise to support. The tests run once at each size, in English and in Arabic.
const sizes = { "phone-320": [320, 640], "phone-390": [390, 844], "desktop-1280": [1280, 800] };

export default defineConfig({
	testDir: "./tests/e2e",
	fullyParallel: true,
	forbidOnly: CI,
	retries: CI ? 1 : 0,
	workers: CI ? 2 : undefined,
	reporter: [["list"], ["html", { open: "never" }]],
	timeout: 30_000,
	expect: { timeout: 7_000 },
	use: {
		baseURL: `http://127.0.0.1:${PORT}`,
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
	},
	projects: Object.entries(sizes).map(([name, [width, height]]) => ({
		name,
		use: { ...devices["Desktop Chrome"], viewport: { width, height } },
	})),
	webServer: {
		// the visits file goes in the system's temporary folder, never in the repo's private/
		command: `${python} serve.py ${PORT} --db "${join(tmpdir(), `qadimoon-e2e-${PORT}`, "visits.db")}"`,
		url: `http://127.0.0.1:${PORT}/`,
		reuseExistingServer: !CI,
		timeout: 30_000,
	},
});
