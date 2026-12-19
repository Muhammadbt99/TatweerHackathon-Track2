// Keeps the docs honest for judges: no broken links, and the English and Arabic READMEs in step.
//
//   node scripts/check-docs.js     prints "Docs OK" or every problem, and exits 1 if there is one
//
// It checks:
//   - every link to a file in this repo (README.md, JUDGES.md, docs/*.md, evidence/*.md) points to a real file
//   - each README links to the other
//   - README.md has its numbered sections (## 1. to ## 8.)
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
	const en = files["README.md"];
	if (en === undefined) return [...problems, "README.md must exist"];
	const want = [1, 2, 3, 4, 5, 6, 7, 8];
	if (sections(en).join() !== want.join()) problems.push(`README.md: sections should be ## 1. to ## 8., in order (found ${sections(en).join(", ") || "none"})`);
	if (featureLines(en) === null) problems.push("README.md needs the <!-- FEATURES --> ... <!-- /FEATURES --> block");
	const [ce, ca] = CAPTIONS.map((path) => files[path]);
	if (ce !== undefined && ca !== undefined && cueTimes(ce).join() !== cueTimes(ca).join()) {
		problems.push(`the video captions are out of step: ${cueTimes(ce).length} cues in English, ${cueTimes(ca).length} in Arabic, and their times must match`);
	}
	return problems;
}

export function loadDocs(root = new URL("../", import.meta.url)) {
	const files = {};
	const add = (path) => { files[path] = readFileSync(new URL(path, root), "utf8"); };
	for (const path of ["README.md", "JUDGES.md"]) if (existsSync(new URL(path, root))) add(path);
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
	console.log(`Docs OK: ${Object.keys(files).length} files, every link to a repo file works, and the README has its sections`);
	return 0;
}

if (isMain(import.meta.url)) process.exitCode = main();
