import { chromium } from "@playwright/test";
const [out, lang, w, h] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5]];
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
const errs = []; p.on("pageerror", e => errs.push(String(e))); p.on("console", m => m.type() === "error" && errs.push(m.text()));
await p.goto(`http://localhost:8181/demo/?lang=${lang}&speed=2`);
const seen = new Set(); const t0 = Date.now();
while (seen.size < 13 && Date.now() - t0 < 150000) {
  const id = await p.locator("body").getAttribute("data-scene");
  if (id && !seen.has(id)) {
    // let the scene settle: its steps, then numbers
    await p.waitForTimeout(id === "now" ? 9000 : 2600);
    const cap = (await p.locator("#caption").innerText()).replace(/\s+/g, " ");
    console.log(`[${id}] ${cap}`);
    await p.screenshot({ path: `${out}/${lang}-${w}-${String(seen.size).padStart(2, "0")}-${id}.png` });
    seen.add(id);
  }
  await p.waitForTimeout(200);
}
console.log("scenes:", seen.size, "errors:", errs.length ? errs : "none");
await b.close();
