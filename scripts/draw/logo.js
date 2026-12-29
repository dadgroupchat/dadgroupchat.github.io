// Logo options: dad / group / chat in three rows with three level dots. Letters are outlines, so no font is needed. Run: node scripts/draw/logo.js
import { create } from 'fontkitten';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url), out = new URL('logo-options/', root); mkdirSync(out, { recursive: true });
const font = create(readFileSync(new URL('public/fonts/poppins-latin-600-normal.woff2', root)));
const n = (v) => Math.round(v * 10) / 10;
// one word at (x, baseline y), upright, with its right edge
function word(s, x, y, k = 1, keep = () => true) {
  let d = '', at = x, right = x;
  for (const g of [...s].map((c) => font.glyphForCodePoint(c.codePointAt(0)))) {
    // each contour is its own piece, so the bowls of d and a can be filled
    for (const c of g.path.toSVG().split(/(?=M)/)) if (keep(c)) d += c.replace(/([MLQC])([^MLQCZ]*)/g, (_, op, v) => op + v.trim().split(/[ ,]+/).map(Number).map((p, i) => n(i % 2 ? y - p * k : at + p * k)).join(' '));
    right = at + g.bbox.maxX * k; at += g.advanceWidth * k - 14 * k;
  }
  return { d, right, at };
}
const dots = (x, y, r, gap, c, lit, on = 1) => [0, 1, 2].map((i) => `<circle cx="${n(x + r + i * gap)}" cy="${n(y)}" r="${r}" fill="${i === on ? lit : c}"/>`).join('');
const p = (d, c) => `<path d="${d}" fill="${c}"/>`;
const B1 = 740, B2 = 1500, B3 = 2390, X = -33; // baselines; letters start flush at 0
const stack = (c) => p(word('dad', X, B1).d + word('group', X, B2).d + word('chat', X, B3).d, c);
const W = word('group', X, B2).right, dadR = word('dad', X, B1).right, chatR = word('chat', X, B3).right;
const bowl = (x, y, k, c) => `<ellipse cx="${n(x + 322.5 * k)}" cy="${n(y - 277 * k)}" rx="${n(150 * k)}" ry="${n(167 * k)}" fill="${c}"/>`;
const step = 678 - 14;
const MARKS = {
  1: { name: 'dots underneath', w: W, h: 2390 + 520, art: (c, l) => stack(c) + dots(0, 2390 + 345, 150, 420, c, l) },
  2: { name: 'still typing', w: chatR + 130 + 300 * 2 + 220, h: 2510, art: (c, l) => stack(c) + dots(chatR + 130, B3 - 105, 105, 300, c, l) },
  3: { name: 'dad is typing', w: W, h: 2510, art: (c, l) => stack(c) + dots(dadR + 150, B1 - 277, 112, (W - dadR - 150 - 224) / 2, c, l) },
  4: { name: 'dots inside dad', w: W, h: 2510, art: (c, l) => [0, 1, 2].map((i) => bowl(X + i * step, B1, 1, l)).join('') + stack(c) },
};
// 64 x 64 icons on the ink disc
const d = (x, y, k, c) => p(word('d', x, y, k).d, c);
const ICONS = {
  1: (c, l) => dots(8.6, 32, 6.8, 16.6, c, l),
  2: (c, l) => d(18.6, 38.5, .0415, c) + dots(17.2, 48.5, 3.7, 11.1, c, l),
  3: (c, l) => dots(14, 20.5, 4.6, 13.4, c, l) + `<rect x="14" y="29" width="36" height="8" rx="4" fill="${c}"/><rect x="14" y="41.5" width="25" height="8" rx="4" fill="${c}"/>`,
  4: (c, l) => bowl(14.6, 49, .0508, l) + d(14.6, 49, .0508, c),
};
const NAVY = '#17304A', CREAM = '#F4EEE2', CLAY = '#E0532A', HONEY = '#F5B83D';
const svg = (w, h, s, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${h}" role="img" aria-label="${label}">${s}</svg>`;
for (const k in MARKS) {
  const m = MARKS[k];
  writeFileSync(new URL(`${k}-logo-light.svg`, out), svg(m.w, m.h, m.art(NAVY, CLAY), 'the dad group chat'));
  writeFileSync(new URL(`${k}-logo-dark.svg`, out), svg(m.w, m.h, m.art(CREAM, HONEY), 'the dad group chat'));
  writeFileSync(new URL(`${k}-icon.svg`, out), svg(64, 64, `<circle cx="32" cy="32" r="32" fill="${NAVY}"/>` + ICONS[k](CREAM, HONEY), 'the dad group chat'));
}
const css = `@font-face{font-family:P;src:url(../public/fonts/poppins-latin-500-normal.woff2)}*{box-sizing:border-box}body{margin:0;background:#fff;color:${NAVY};font:500 15px/20px P;padding:32px;width:1400px}
.o{display:grid;grid-template-columns:250px 1fr;gap:28px;padding:26px 0;border-top:1px solid #C9BFAE}.o>div:first-child b{display:block;font-size:22px;line-height:28px;margin-bottom:18px}.big{height:170px}
.h{display:flex;align-items:center;justify-content:space-between;padding:12px 32px;background:${CREAM};color:#3F5266;margin-bottom:10px}.h.k{background:#0E1C2B;color:#C9BFAE}.h img{height:62px}.h span{word-spacing:18px}
.i{display:flex;align-items:center;gap:22px;margin-top:16px}.tab{display:flex;align-items:center;gap:9px;background:#E9EBEE;border-radius:8px 8px 0 0;padding:9px 40px 9px 12px;font:13px/16px system-ui;color:#222}`;
writeFileSync(new URL('index.html', out), `<!doctype html><meta charset="utf-8"><title>logo options</title><style>${css}</style>` + Object.keys(MARKS).map((k) => `<section class="o"><div><b>${k}. ${MARKS[k].name}</b><img class="big" src="${k}-logo-light.svg"></div><div>${['light', 'dark'].map((t) => `<div class="h ${t === 'dark' ? 'k' : ''}"><img src="${k}-logo-${t}.svg"><span>podcast newsletter about</span></div>`).join('')}<div class="i"><img src="${k}-icon.svg" width="96"><img src="${k}-icon.svg" width="48"><img src="${k}-icon.svg" width="32"><img src="${k}-icon.svg" width="16"><div class="tab"><img src="${k}-icon.svg" width="16">the dad group chat</div></div></div></section>`).join(''));

// The picks: logo 2 for the header, the three dots for every icon.
const { default: sharp } = await import('sharp'), pick = MARKS[2];
writeFileSync(new URL('src/components/Logo.astro', root), `---
// Made by scripts/draw/logo.js. Letters take the text color; the middle dot is clay by day and honey by night.
---
<svg class="logo" viewBox="0 0 ${n(pick.w)} ${pick.h}" aria-hidden="true">${pick.art('currentColor', 'var(--lit)')}</svg>
`);
const icon = (ground) => svg(64, 64, ground + ICONS[1](CREAM, HONEY), 'the dad group chat');
const disc = icon(`<circle cx="32" cy="32" r="32" fill="${NAVY}"/>`), square = icon(`<rect width="64" height="64" fill="${NAVY}"/>`);
writeFileSync(new URL('public/favicon.svg', root), disc);
const png = (s, size, to) => sharp(Buffer.from(s), { density: 72 * size / 64 }).resize(size, size).png().toFile(new URL(to, root).pathname);
await Promise.all([png(disc, 48, 'public/favicon-48.png'), png(square, 180, 'public/apple-touch-icon.png'), png(square, 800, 'logo-options/profile-picture-800.png')]);
