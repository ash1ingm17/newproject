// WCAG 2.1 AA contrast check for the palette in style.css.
// Usage: node tools/check-contrast.js   (exits 1 on any failure)
const fs = require("fs");
const css = fs.readFileSync(__dirname + "/../style.css", "utf8");
const v = {};
for (const m of css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) v[m[1]] = m[2];

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [description, foreground, background, minimum ratio]
const W = "#ffffff";
const checks = [
  ["body text", v.ink, v.bg, 4.5], ["body text on card", v.ink, v.card, 4.5],
  ["muted text on page", v.muted, v.bg, 4.5], ["muted text on card", v.muted, v.card, 4.5],
  ["link/accent text on card", v.accent, v.card, 4.5],
  ["tag text", v.accent, v["accent-soft"], 4.5],
  ["community tag text", v["warm-ink"], v["warm-soft"], 4.5],
  ["price text", v["price-ink"], v["price-soft"], 4.5],
  ["active filter text", v["accent-ink"], v.accent, 4.5],
  ["tip submit button text", v["accent-ink"], v.accent, 4.5],
  ["hero text (gradient start)", W, v["hero-a"], 4.5], ["hero text (gradient end)", W, v["hero-b"], 4.5],
  ["search button text", v.accent, W, 4.5],
  ["search button hover text", v.accent, v["accent-soft"], 4.5],
  ["match text on hover", v.ink, v["accent-soft"], 4.5],
  ["muted text on hover", v.muted, v["accent-soft"], 4.5],
  ["input text", v.ink, W, 4.5], ["placeholder text", v.muted, W, 4.5],
  // Non-text contrast (3:1)
  ["control border vs card", v.border, W, 3], ["control border vs page", v.border, v.bg, 3],
  ["focus ring vs page", v.focus, v.bg, 3], ["focus ring vs card", v.focus, W, 3],
  ["focus ring (white) vs hero start", W, v["hero-a"], 3], ["focus ring (white) vs hero end", W, v["hero-b"], 3],
  ["search input border (white) vs hero", W, v["hero-b"], 3],
  ["active filter bg vs page", v.accent, v.bg, 3],
];

let fail = 0;
for (const [name, fg, bg, min] of checks) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (need ${min})  ${name}  ${fg} on ${bg}`);
}
console.log(fail ? `\n${fail} check(s) failed` : "\nAll contrast checks pass WCAG 2.1 AA");
process.exit(fail ? 1 : 0);
