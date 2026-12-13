// Judges read the docs first: no broken links, and the README keeps its eight sections.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkDocs, cueTimes, featureLines, loadDocs, localLinks, sections } from "../scripts/check-docs.js";

const body = (other) => [
	`[other](${other})`,
	...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `## ${n}. Part`),
	"<!-- FEATURES -->", "- one", "- two", "<!-- /FEATURES -->",
].join("\n");
const real = new Set(["README.md", "docs/a.md", "docs/screenshots/x.png"]);
const exists = (path) => real.has(path);

describe("checking the docs", () => {
	it("finds no problem in our real docs", () => {
		const { files, exists: there } = loadDocs();
		assert.deepEqual(checkDocs(files, there), []);
	});

	it("only follows links to our own files", () => {
		assert.deepEqual(localLinks("[a](docs/a.md#top) ![b](x.png) [c](https://x.org) [d](#note) [e](mailto:x@y.z)"), ["docs/a.md", "x.png"]);
	});

	it("reads the numbered sections and the feature lines", () => {
		assert.deepEqual(sections(body("x")), [1, 2, 3, 4, 5, 6, 7, 8]);
		assert.equal(featureLines(body("x")), 2);
		assert.equal(featureLines("no block"), null);
	});

	it("passes a README with its eight sections and working links", () => {
		assert.deepEqual(checkDocs({ "README.md": body("docs/a.md") }, exists), []);
	});

	it("finds a broken link, worked out from the file's own folder", () => {
		const files = { "README.md": body("docs/a.md"), "docs/b.md": "[ok](screenshots/x.png) [bad](missing.md)" };
		assert.deepEqual(checkDocs(files, exists), ["docs/b.md: the link \"missing.md\" goes nowhere"]);
	});

	it("notices when the README loses a section or its features block", () => {
		const broken = body("docs/a.md").replace("## 8. Part", "").replace("<!-- FEATURES -->", "");
		const problems = checkDocs({ "README.md": broken }, exists);
		assert.ok(problems.some((p) => /README.md: sections should be/.test(p)));
		assert.ok(problems.some((p) => /FEATURES/.test(p)));
	});

	it("notices when the Arabic captions fall out of step with the English ones", () => {
		const cue = (n, from, to) => `${n}\n00:00:${from},000 --> 00:00:${to},000\nWords\n`;
		const en = cue(1, "00", "05") + "\n" + cue(2, "05", "09");
		assert.deepEqual(cueTimes(en), ["00:00:00,000 --> 00:00:05,000", "00:00:05,000 --> 00:00:09,000"]);
		const readmes = { "README.md": body("docs/a.md") };
		const same = { ...readmes, "docs/video-captions.en.srt": en, "docs/video-captions.ar.srt": en };
		assert.deepEqual(checkDocs(same, exists), []);
		const late = { ...same, "docs/video-captions.ar.srt": cue(1, "00", "05") + "\n" + cue(2, "06", "09") };
		assert.ok(checkDocs(late, exists).some((p) => /captions are out of step: 2 cues in English, 2 in Arabic/.test(p)));
	});
});
