// A small CSV reader with no dependencies. It copes with what Excel and PowerShell write:
// a BOM at the start, Windows line endings, quoted cells with commas, and "" inside quotes.

export function parseCsv(text) {
	const rows = [];
	let row = [], cell = "", quoted = false;
	const source = text.replace(/^﻿/, "");
	for (let i = 0; i < source.length; i++) {
		const c = source[i];
		if (quoted) {
			if (c === "\"" && source[i + 1] === "\"") { cell += "\""; i++; }
			else if (c === "\"") quoted = false;
			else cell += c;
		} else if (c === "\"") quoted = true;
		else if (c === ",") { row.push(cell); cell = ""; }
		else if (c === "\n" || c === "\r") {
			if (c === "\r" && source[i + 1] === "\n") i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = "";
		} else cell += c;
	}
	if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
	return rows.filter((r) => r.some((x) => x.trim() !== "")); // skip blank lines
}

// The first row names the columns. Every other row becomes { column: value }, trimmed.
export function readTable(text) {
	const [header = [], ...rows] = parseCsv(text);
	const names = header.map((h) => h.trim().toLowerCase());
	return {
		columns: names,
		rows: rows.map((r, i) => ({
			line: i + 2, // the line number people see in Excel
			extra: r.length > names.length,
			...Object.fromEntries(names.map((n, j) => [n, (r[j] ?? "").trim()])),
		})),
	};
}
