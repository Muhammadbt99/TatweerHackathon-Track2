// Keeps the docs honest for judges: no broken links, and the English and Arabic READMEs in step.
//
//   node scripts/check-docs.js     prints "Docs OK" or every problem, and exits 1 if there is one
//
// It checks:
//   - every link to a file in this repo (README.md, README.ar.md, docs/*.md, evidence/*.md) points to a real file
//   - each README links to the other
//   - both READMEs have the same numbered sections (## 1. to ## 8.)
//   - both have the <!-- FEATURES --> ... <!-- /FEATURES --> block, with the same number of lines in it
//   - the English and Arabic video captions have the same cues at the same times

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isMain } from "./main.js";

export const FEATURES = /<!-- FEATURES -->([\s\S]*?)<!-- \/FEATURES -->/;

// Links to our own files: [text](path) and ![alt](path), leaving out web addresses and #anchors.
export function localLinks(markdown) {
	const links = [];
	for (const [, target] of markdown.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
		if (/^[a-z]+:/i.test(target) || target.startsWith("#")) continue;
		links.push(decodeURI(target.split("#")[0].split("?")[0]));
	}
	return links;
}

export const sections = (markdown) => [...markdown.matchAll(/^## (\d+)\./gm)].map((m) => Number(m[1]));

export function featureLines(markdown) {
	const block = FEATURES.exec(markdown);
	return block ? block[1].split("\n").filter((l) => /^\s*- /.test(l)).length : null;
}

// The start and end times of every caption cue, in order.
export const cueTimes = (srt) => [...srt.matchAll(/^\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}$/gm)].map((m) => m[0]);

export const CAPTIONS = ["docs/video-captions.en.srt", "docs/video-captions.ar.srt"];

// files: { "README.md": text, ... }. exists(path) says whether a repo path is real.
export function checkDocs(files, exists) {
	const problems = [];
	for (const [file, text] of Object.entries(files)) {
		const folder = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
		for (const link of localLinks(text)) {
			const path = new URL(link, `file:///${folder}`).pathname.slice(1);
			if (!exists(path)) problems.push(`${file}: the link "${link}" goes nowhere`);
		}
	}
	const en = files["README.md"], ar = files["README.ar.md"];
	if (en === undefined || ar === undefined) return [...problems, "README.md and README.ar.md must both exist"];
	if (!localLinks(en).includes("README.ar.md")) problems.push("README.md does not link to README.ar.md");
	if (!localLinks(ar).includes("README.md")) problems.push("README.ar.md does not link to README.md");
	const want = [1, 2, 3, 4, 5, 6, 7, 8];
	for (const [name, text] of [["README.md", en], ["README.ar.md", ar]]) {
		if (sections(text).join() !== want.join()) problems.push(`${name}: sections should be ## 1. to ## 8., in order (found ${sections(text).join(", ") || "none"})`);
	}
	const [fe, fa] = [featureLines(en), featureLines(ar)];
	if (fe === null || fa === null) problems.push("both READMEs need the <!-- FEATURES --> ... <!-- /FEATURES --> block");
	else if (fe !== fa) problems.push(`the FEATURES block has ${fe} lines in English but ${fa} in Arabic`);
	const [ce, ca] = CAPTIONS.map((path) => files[path]);
	if (ce !== undefined && ca !== undefined && cueTimes(ce).join() !== cueTimes(ca).join()) {
		problems.push(`the video captions are out of step: ${cueTimes(ce).length} cues in English, ${cueTimes(ca).length} in Arabic, and their times must match`);
	}
	return problems;
}

export function loadDocs(root = new URL("../", import.meta.url)) {
	const files = {};
	const add = (path) => { files[path] = readFileSync(new URL(path, root), "utf8"); };
	for (const path of ["README.md", "README.ar.md"]) if (existsSync(new URL(path, root))) add(path);
	for (const folder of ["docs", "evidence"]) {
		for (const name of readdirSync(new URL(`${folder}/`, root)).filter((n) => n.endsWith(".md"))) add(`${folder}/${name}`);
	}
	for (const path of CAPTIONS) if (existsSync(new URL(path, root))) add(path);
	return { files, exists: (path) => existsSync(new URL(path, root)) };
}

function main() {
	const { files, exists } = loadDocs();
	const problems = checkDocs(files, exists);
	if (problems.length) {
		console.log(`${problems.length} problem(s) in the docs:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
		return 1;
	}
	console.log(`Docs OK: ${Object.keys(files).length} files, every link to a repo file works, and both READMEs are in step.`);
	return 0;
}

if (isMain(import.meta.url)) process.exitCode = main();
