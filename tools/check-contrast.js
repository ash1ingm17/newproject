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
  ["body text on page", v.ink, v.bg, 4.5], ["body text on surface", v.ink, v.surface, 4.5],
  ["muted text on page", v.muted, v.bg, 4.5], ["muted text on surface", v.muted, v.surface, 4.5],
  ["accent text/link on page", v.accent, v.bg, 4.5], ["accent link on hover (white)", v["accent-hover"], v.bg, 4.5],
  ["button text", v["accent-ink"], v.accent, 4.5], ["button hover text", v["accent-ink"], v["accent-hover"], 4.5],
  ["active category pill text", v["accent-ink"], v.accent, 4.5],
  ["free badge text", v["accent-soft-ink"], v["accent-soft"], 4.5],
  ["community badge text", v["warm-ink"], v["warm-soft"], 4.5],
  ["badge text on white", v.ink, W, 4.5],
  ["input text", v.ink, W, 4.5], ["placeholder on white", v.muted, W, 4.5],
  ["ink on hover surface", v.ink, v.surface, 4.5], ["muted on hover surface", v.muted, v.surface, 4.5],
  // Non-text contrast (3:1)
  ["control border vs page", v.border, v.bg, 3], ["control border vs surface", v.border, v.surface, 3],
  ["focus ring vs page", v.focus, v.bg, 3], ["focus ring vs surface", v.focus, v.surface, 3],
  ["saved heart (accent) vs white button", v.accent, W, 3], ["heart outline (ink) vs white button", v.ink, W, 3],
  ["active pill vs page", v.accent, v.bg, 3],
  ["trust tick (accent) vs page", v.accent, v.bg, 3],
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
