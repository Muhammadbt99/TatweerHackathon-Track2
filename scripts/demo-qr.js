// Draws demo/qr.svg: the QR code on the demo's last card, which opens the live app.
//
//   node scripts/demo-qr.js     writes demo/qr.svg (a test checks the file matches this script)
//
// The encoder is qrcode-generator by Kazuhiko Arase (MIT, demo/vendor/). It runs here, once,
// so the demo page needs no QR code library and no internet.

import { writeFileSync } from "node:fs";
import { qrcode } from "../demo/vendor/qrcode-generator.mjs";
import { isMain } from "./main.js";

export const LIVE = "https://muhammadbt99.github.io/TatweerHackathon-Track2/";
const QUIET = 4; // the empty border a phone camera needs, in squares

// One path of dark squares on a cream square, with its quiet zone.
export function qrSvg(text = LIVE) {
	const code = qrcode(0, "M"); // 0: the smallest size that fits. M: still reads with 15% of it damaged
	code.addData(text);
	code.make();
	const n = code.getModuleCount();
	const size = n + 2 * QUIET;
	const squares = [];
	for (let row = 0; row < n; row++) {
		for (let col = 0; col < n; col++) {
			if (code.isDark(row, col)) squares.push(`M${col + QUIET} ${row + QUIET}h1v1h-1z`);
		}
	}
	return [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">`,
		`<rect width="${size}" height="${size}" fill="#fbf0da"/>`,
		`<path fill="#0b1430" d="${squares.join("")}"/>`,
		"</svg>",
		"",
	].join("\n");
}

if (isMain(import.meta.url)) {
	writeFileSync(new URL("../demo/qr.svg", import.meta.url), qrSvg());
	console.log("Wrote demo/qr.svg");
}
