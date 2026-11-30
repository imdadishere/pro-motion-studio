// Split a single-path wordmark into glyph groups (subpaths whose x-ranges overlap = same glyph).
// Usage: node split-glyphs.mjs in.svg out.json
import fs from 'fs';
const [, , inFile, outFile] = process.argv;
const d = fs.readFileSync(inFile, 'utf8').match(/ d="([^"]+)"/)[1];
const subs = d.split(/(?=M)/).map((s) => s.trim()).filter(Boolean);
const box = (s) => {
  let cmd = '';
  let cur = [0, 0];
  const toks = s.match(/[MLCHVZ]|-?[\d.]+(?:e-?\d+)?/g);
  let i = 0;
  const xs = [];
  const ys = [];
  while (i < toks.length) {
    const t = toks[i];
    if (/[MLCHVZ]/.test(t)) { cmd = t; i++; continue; }
    if (cmd === 'H') { cur[0] = +t; i++; } else if (cmd === 'V') { cur[1] = +t; i++; } else { cur = [+toks[i], +toks[i + 1]]; i += 2; }
    xs.push(cur[0]); ys.push(cur[1]);
  }
  return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
};
const items = subs.map((s) => ({d: s, ...box(s)})).sort((a, b) => a.x0 - b.x0);
const glyphs = [];
const isDot = (g) => g.y1 < 80;
for (const it of items) {
  const g = glyphs.find((g) => it.x0 < g.x1 - 1 && it.x1 > g.x0 + 1 && isDot(g) === isDot(it));
  if (g) { g.d += it.d; g.x0 = Math.min(g.x0, it.x0); g.x1 = Math.max(g.x1, it.x1); g.y0 = Math.min(g.y0, it.y0); g.y1 = Math.max(g.y1, it.y1); } else glyphs.push({...it});
}
glyphs.sort((a, b) => a.x0 - b.x0 || a.y0 - b.y0);
const r = (v) => +v.toFixed(1);
fs.writeFileSync(outFile, JSON.stringify(glyphs.map((g) => ({d: g.d, x0: r(g.x0), x1: r(g.x1), y0: r(g.y0), y1: r(g.y1)})), null, 1));
console.log(outFile, glyphs.map((g) => `${g.x0.toFixed(0)}-${g.x1.toFixed(0)} y${g.y0.toFixed(0)}-${g.y1.toFixed(0)}`).join(' | '));
