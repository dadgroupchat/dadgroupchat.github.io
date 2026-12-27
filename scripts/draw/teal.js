// Teal cutouts and wide scenes, built from the figures in scenes.js. Run: node scripts/draw/teal.js
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { N, B, C, Y, G, O, P, L, LI, W, R, rnd, reseed, pts, curve, path } from './ink.js';
const only = process.argv.slice(2); // names to redraw; all when empty
process.argv[2] = 'B'; process.argv[3] = 'parts';
const { sheets } = await import('./scenes.js'), { Paper, NIGHT } = await import('./paper.js');
const out = new URL(`../../public/art/${NIGHT ? 'night' : 'teal'}/`, import.meta.url); mkdirSync(out, { recursive: true });
const from = { fishA: 'fishing', fishB: 'fishing', box: 'fishing', back: 'trail', front: 'trail', little: 'ballpark', big: 'ballpark', far: 'window', near: 'window', listen: 'beach', tell: 'beach' };
const fig = (n) => sheets[from[n]].part(n);
class Wide extends Paper {
  constructor(vb, clear) { super(vb, 'B', { [Y]: Y }); if (clear) this.o = []; for (const k in sheets) for (const a of sheets[k].d) this.d.add(a); }
  place(n, k, dx, dy) { return this.put(`<g transform="translate(${dx} ${dy}) scale(${k})">${fig(n)}</g>`); }
  current(p, gap, stagger = 0, col) { for (let i = 0; i < 9; i++) { const o = (i - 4) * gap, q = p.map(([x, y, g = 1]) => ({ x, y: y + o * g })); q[0].x += stagger * ((i * 5) % 9) / 9; q.at(-1).x -= stagger * ((i * 7) % 9) / 9; this.fine(q, col); } return this; }
  ring(x, y, k = 1) { for (const [r, c] of [[58, W], [50, B], [38, W], [32, P], [20, W], [14, N]]) this.raw(`<ellipse cx="${x}" cy="${y}" rx="${r * k}" ry="${r * k * .27}" fill="${c}"/>`); return this; }
  bank(w, y = 92) {
    this.cut(`-40,-20! ${w + 40},-20! ${w + 40},${y}! ${w * .8},${y - 8} ${w * .62},${y + 6} ${w * .4},${y - 6} ${w * .2},${y + 5} -40,${y - 4}!`, N, [{ a: 68 }], 0);
    for (let x = 10; x < w; x += 58) this.leaf(x + rnd() * 22, y - 12, -1.57 + (rnd() - .5) * .9, 34 + rnd() * 22, rnd() < .3 ? Y : L); return this;
  }
  stones(x0, x1, top, bot) {
    const cols = Math.round((x1 - x0) / 140), V = [];
    this.cut(`${x0 - 40},${top(x0)}! ${(x0 + x1) / 2},${top((x0 + x1) / 2)} ${x1 + 40},${top(x1)}! ${x1 + 40},${bot + 60}! ${x0 - 40},${bot + 60}!`, N, [], 0);
    const n = Math.max(1, Math.round((bot - top(x0)) / 78));
    for (let j = 0; j <= n; j++) { V.push([]); for (let i = 0; i <= cols + 1; i++) { const x = x0 - 60 + i * (x1 - x0 + 120) / (cols + 1) + (j % 2 ? 50 : 0) + (rnd() - .5) * 64; V[j].push([x, top(x) + 9 + (bot + 30 - top(x)) * j / n + (j ? (rnd() - .5) * 34 : 0)]); } }
    const col = ['rock', 'rock', 'rock2', 'rock', 'rock', 'rock2', 'rock', 'rock', 'rock']; let k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i <= cols; i++) { const q = [V[j][i], [(V[j][i][0] + V[j][i + 1][0]) / 2, Math.min(V[j][i][1], V[j][i + 1][1]) + (j ? -8 : 1)], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]], cx = q.reduce((a, p) => a + p[0], 0) / 5, cy = q.reduce((a, p) => a + p[1], 0) / 5; this.cut(q.map(([x, y]) => `${x + (cx - x) * .09},${y + (cy - y) * .13}`).join(' '), col[k++ % 9], [{ a: 12 + rnd() * 60 }]); }
    return this;
  }
}
const jobs = [];
const print = (n, s, w, trim) => (only.length && !only.includes(n)) || jobs.push((async () => {
  let r = sharp(Buffer.from(s.svg()), { density: Math.min(300, 72 * w / Number(s.vb.split(' ')[2])), unlimited: true });
  if (trim) r = sharp(await r.png().toBuffer()).trim({ threshold: 1 });
  const i = await r.webp({ quality: 84 }).toFile(new URL(n + '.webp', out).pathname); console.log(n, i.width, i.height, Math.round(i.size / 1024) + 'KB');
})());
// single figures on clear paper
for (const n of ['back', 'front', 'little', 'big', 'listen', 'tell', 'near']) { const s = new Wide(sheets[from[n]].vb, true); s.put(fig(n)); print(n, s, { back: 3000, front: 1500, little: 1500, big: 1200, listen: 2000, tell: 1600, near: 1200 }[n], true); }
// black water, each brother's line dropping into its own ripple; the line turns cream where it crosses the water
Wide.prototype.water = function (top, y1, rings, lines) {
  const [x, , w] = this.vb.split(' ').map(Number), [x0, x1] = [x - 30, x + w + 30];
  const shape = `${x0},${y1}! ${top.replace(/^(\S+)/, '$1!').replace(/(\S+)$/, '$1!')} ${x1},${y1}!`, q = path(curve(pts(shape)));
  this.cut(shape, N, [{ a: 3 }], 0); this.ripple?.(); for (const g of rings) this.ring(...g);
  this.raw(`<clipPath id="water"><path d="${q}"/></clipPath>`);
  for (const l of lines) this.line(l, this.m.thread, 2.8).put('<g clip-path="url(#water)">').line(l, W, 2.8).put('</g>'); return this;
};
{ // phones: the two fishing from the ledge
  reseed(6); const s = new Wide('60 90 1010 740');
  s.ripple = () => s.current([[30, 520], [300, 500], [560, 530], [820, 500], [1100, 524]], 17, 0, L);
  s.water('30,440 300,424 560,446 820,424 1100,442', 860, [[492, 592, .85], [622, 500, .62]], ['436,311 476,300 500,390 492,592', '737,158 700,168 652,300 622,500']);
  s.stones(60, 1070, (x) => 664 + Math.sin(x / 130) * 6, 830).place('fishA', 1, 0, 0).place('fishB', 1, 0, 0); print('pair', s, 1400);
}
reseed(77);
for (const [n, d, fl] of [['sprig-1', ['100,400 90,300 130,190 105,80', '190,400 200,320 170,240', '30,400 30,330 55,260'], [[104, 66, 17], [168, 226, 14]]], ['sprig-2', ['110,400 130,300 90,200 120,100', '40,400 50,310 20,230'], [[122, 86, 17], [18, 216, 14]]]]) { const s = new Wide('-60 0 340 410', true); s.m[Y] = s.m[P]; d.forEach((q, i) => s.vine(q, { l: i ? 40 : 52, w: 4, step: 7 })); fl.forEach((f) => s.flower(...f)); print(n, s, 420, true); }
{ // fishing: a line each, a ripple each, words in the middle
  reseed(5); const s = new Wide('0 0 1600 720');
  s.ripple = () => s.current([[-20, 660], [300, 636], [620, 656], [980, 650], [1300, 632], [1620, 654]], 13, 0, L);
  s.water('-20,592 300,572 620,596 980,590 1300,568 1620,588', 760, [[596, 658, 1.15], [1010, 634, .95]], ['374,313 412,300 440,420 500,560 596,658', '1285,190 1236,196 1212,390 1130,550 1010,634']);
  s.stones(-40, 400, (x) => 652 + Math.max(0, x - 180) * .16, 730).stones(1210, 1640, (x) => 662 + Math.max(0, 1400 - x) * .14, 730);
  s.place('fishA', .95, -40, 18).place('fishB', .95, 585, 40).place('box', .82, 712, 116); print('between', s, 1900);
}
// one "between them" scene for each photo: a brother on each side, open paper in the middle
Wide.prototype.lane = function (p, w) { // a path seen lying down
  const e = (k) => p.map(([x, y, g]) => `${x},${y + k * w * g}`); this.cut([...e(-1), ...e(1).reverse()].join(' '), W, [{ a: 8 }], 0);
  for (let i = -3; i <= 3; i++) this.fine(p.map(([x, y, g]) => ({ x, y: y + i / 3.6 * w * g }))); return this;
};
{ // the path
  reseed(61); const s = new Wide('0 0 1600 720');
  s.cut('-20,520! 200,500 480,528 800,540! 1100,528 1380,500 1620,512! 1620,740! -20,740!', '#DDF27A', [{ a: 74 }], 0).cut('-20,500! 220,474 500,506 800,520 1100,506 1380,470 1620,488! 1620,530! 1380,520 1100,548 800,560 500,548 200,520 -20,540!', N, [{ a: 84 }], 0);
  s.lane([[-40, 716, 1.3], [260, 690, 1.2], [560, 640, 1], [860, 664, .8], [1120, 660, .62], [1330, 612, .44], [1480, 566, .26], [1540, 524, .12]], 34);
  for (const [x, y, k, c] of [[60, 484, 1.1, C], [1130, 506, .7, L], [1540, 484, 1.2, C]]) s.cut([[-30, 6], [-42, -20], [-24, -30], [-20, -54], [4, -62], [20, -46], [38, -38], [34, -10], [26, 6]].map(([a, b]) => `${x + a * k},${y + b * k}`).join(' '), c, [{ a: 70 }]);
  s.place('back', 1.15, 950, 24).place('front', .78, -170, -40);
  for (const [d, l] of [['20,740 40,650 14,570', 46], ['100,740 84,680 112,620', 40], ['420,740 440,700 424,660', 30], ['1190,740 1204,700 1184,664', 30], ['1500,740 1484,660 1512,590', 46], ['1580,740 1566,640 1588,560', 50]]) s.vine(d, { l, w: Math.max(2.6, l * .09), step: Math.round(l / 7) });
  s.m[Y] = s.m[P]; for (const f of [[12, 554, 15], [114, 606, 13], [423, 648, 10], [1183, 652, 10], [1514, 574, 15], [1589, 544, 16]]) s.flower(...f); print('between-path', s, 1900);
}
{ // the ballpark
  reseed(67); const s = new Wide('0 0 1600 720');
  s.cut('-20,452! 400,424 800,414 1200,424 1620,450! 1620,640! -20,640!', B, [{ a: -14 }], 0).cut('420,620! 800,452! 1180,620!', O, [{ a: 20 }], 0).cut('570,620! 800,520! 1030,620!', '#8EDB4A', [{ a: -14 }], 0).line('420,620 800,452!', W, 5).line('800,452! 1180,620', W, 5);
  for (let x = 14; x < 1600; x += 62) s.raw(`<path d="M${x} 396L${x + 10} 396L${x + 10} 622L${x} 622Z" fill="${N}" stroke="#fff" stroke-width="3" paint-order="stroke"/>`);
  s.cut('-20,384! 1620,380! 1620,404! -20,408!', N, [{ a: 0 }], 0).cut('-20,612! 1620,609! 1620,642! -20,645!', N, [{ a: 0 }], 0);
  for (let i = 0; i < 110; i++) { const x = rnd() * 1600, y = 656 + rnd() * 62, a = rnd() * 6; s.raw(`<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 4).toFixed(1)}" stroke="${[N, L, C, P, Y][i % 5]}" stroke-width="2.6" stroke-linecap="round"/>`); }
  s.stroke('486,370 660,352 860,344 1096,356', P, 5).raw(`<circle cx="1116" cy="356" r="17" fill="${W}" stroke="${N}" stroke-width="3.5"/><path d="M1106 346C1112 352 1112 360 1106 366M1126 346C1120 352 1120 360 1126 366" stroke="${R}" stroke-width="2.6" fill="none"/>`);
  s.place('little', .86, 90, 22).place('big', .74, 960, 16); print('between-ballpark', s, 1900);
}
{ // the plane: the middle window is built on the page, so the words can sit in it
  reseed(71); const s = new Wide('0 0 1600 760');
  s.raw(`<rect width="1600" height="760" fill="${s.m.wall[0]}"/>`);
  for (const x of [452, 1148]) s.line(`${x},-10 ${x - 7},220 ${x},480 ${x + 6},660`, C, 5);
  const pane = (x, y, w, h, id, draw) => { // one cabin window
    const box = (k) => { const r = 104 - k, X = [x + k + r, x + w - k - r], Y0 = [y + k + r, y + h - k - r]; return [[1, 0, -90], [1, 1, 0], [0, 1, 90], [0, 0, 180]].flatMap(([i, j, a]) => Array.from({ length: 10 }, (_, n) => { const t = (a + n * 10) * Math.PI / 180; return [X[i] + r * Math.cos(t), Y0[j] + r * Math.sin(t)]; })); };
    const pt = (p, i) => p.join(',') + (i % 10 % 9 ? '' : '!');
    s.cut(box(0).map(pt).join(' '), W, [{ a: 40 }]); const q = box(26);
    s.cut(q.map(pt).join(' '), 'sky', [{ a: 10 }], 0).raw(`<clipPath id="${id}"><path d="M${q.map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L')}Z"/></clipPath><g clip-path="url(#${id})">`); draw(); s.raw('</g>');
  };
  pane(56, 60, 356, 480, 'wl', () => { s.current([[40, 170], [180, 140], [300, 176], [430, 150]], 13); s.cut('190,250! 214,214 262,216 288,184 336,190 360,220 430,212! 430,262!', W, [{ a: 10 }]); });
  pane(1186, 60, 356, 480, 'wr', () => { s.current([[1170, 128], [1300, 104], [1430, 138], [1560, 116]], 9); });
  s.cut('-30,622! 400,632 800,626! 1200,634 1630,624! 1630,790! -30,790!', N, [{ a: 3 }], 0).line('-20,636 400,646 800,640 1200,648 1620,638', L, 4);
  for (let i = 0; i < 12; i++) s.line(`${520 + i * 34},684 ${530 + i * 34},726`, L, 5);
  // the seat in front, tray up, card in the pocket
  s.cut('1510,300! 1640,280! 1640,790! 1590,790! 1540,600', W, [{ a: 24 }]).cut('1500,300! 1504,190 1530,100 1580,64 1640,56! 1640,300!', B, [{ a: 70 }]).cut('1556,470! 1640,450! 1640,560!', P, [], 0).cut('1548,500! 1640,540! 1640,790! 1600,790! 1560,640', N, [{ a: 40 }]);
  // their row
  s.cut('-30,330! 70,262 140,340 196,440! 226,560 250,690 262,790! -30,790!', N, [{ a: 72 }]).cut('-30,70! 50,84 102,120 122,176 110,226 74,280 50,330 -30,380!', B, [{ a: 78 }]).stroke('58,340 132,430 178,560 206,740', P, 6);
  s.place('far', 1.3, 60, -210).place('near', 1.05, 1010, -285); print('between-plane', s, 1900);
}
{ // lockers along the ceiling
  reseed(72); const s = new Wide('0 0 1600 74', true);
  s.cut('-30,-20! 1630,-20! 1630,58! 1200,64 800,57 400,65 -30,58!', N, [{ a: 3 }], 0).line('-20,46 400,52 800,45 1200,51 1620,45', Y, 4);
  for (let x = 130; x < 1600; x += 268) s.line(`${x},-6 ${x + 3},44`, L, 3).cut(`${x + 112},22! ${x + 156},21! ${x + 155},32! ${x + 113},33!`, P, [], 0);
  print('lockers', s, 1900);
}
{ // the wing, for the bottom of the middle window
  reseed(75); const s = new Wide('0 0 1000 250', true);
  s.current([[-20, 70], [260, 40], [560, 84], [820, 50], [1020, 74]], 11);
  s.cut('-20,270! -20,196! 60,176 110,186 160,150 240,146 290,178 370,172 420,204 520,270!', W, [{ a: 10 }], 0);
  s.cut('1030,116! 700,140 420,160 236,172! 232,186 440,204 720,232 1030,280!', N, [{ a: 6 }]).cut('1030,150! 760,164 560,176! 780,196 1030,226!', B, [{ a: 12 }], 0).line('1000,190 700,184 330,180', Y, 3.4);
  s.cut('236,178! 176,64! 204,58! 286,170!', P, [{ a: 70 }]); print('wing', s, 1100);
}
{ // the beach
  reseed(73); const s = new Wide('0 0 1600 720');
  s.current([[-20, 400, 1.2], [260, 360], [560, 420, .8], [860, 446, .5], [1140, 410, .8], [1400, 350], [1620, 400, 1.2]], 15);
  s.cut('20,470! 80,396 180,360 262,370 296,404! 258,392 226,406 222,434 244,458! 140,450 70,458!', N, [{ a: -28 }]).cut('1620,430! 1560,392 1500,388 1460,412! 1494,408 1514,424 1508,446! 1560,442 1620,450!', N, [{ a: 14 }]);
  const lip = '-20,500 130,482 280,508 440,490 600,524 760,506 920,528 1080,500 1240,516 1400,484 1620,496';
  s.cut(`${lip.replace(/^(\S+)/, '$1!')}! 1620,740! -20,740!`, 'foam', [{ a: 20 }], 0).line(lip, N, 4);
  s.cut('-20,534! 130,514 280,540 440,522 600,556 760,538 920,560 1080,532 1240,548 1400,516 1620,528! 1620,740! -20,740!', 'sand', [{ a: -6 }], 0);
  for (let i = 0; i < 80; i++) { const x = rnd() * 1600, y = 580 + rnd() * 134; s.raw(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.4 + rnd() * 1.8).toFixed(1)}" fill="${N}"/>`); }
  for (const [x, y, a] of [[1090, 672, -78], [1000, 648, -100], [910, 676, -80], [820, 650, -98], [730, 676, -82]]) s.raw(`<g transform="translate(${x} ${y}) rotate(${a}) scale(.8)"><path d="M0 -20C12 -20 13 -4 8 6C12 18 8 28 0 28C-8 28 -11 18 -8 6C-13 -4 -12 -20 0 -20Z" fill="${O}"/><g fill="${O}"><circle cx="-9" cy="-26" r="3"/><circle cx="-2" cy="-29" r="3"/><circle cx="5" cy="-28" r="2.6"/><circle cx="11" cy="-24" r="2.4"/></g></g>`);
  s.place('listen', 1.02, 90, -18).place('tell', 1.02, 660, 128); print('between-beach', s, 1900);
}
{ // s1
  reseed(9); const s = new Wide('0 0 1600 860'); s.bank(1600);
  s.sliver((i) => [{ x: 700, y: 250 + i }, { x: 900, y: 214 + i }, { x: 1180, y: 250 + i }], 0, 34, .02, .98, C);
  s.current([[810, 440], [930, 424], [1100, 456], [1350, 426], [1640, 446]], 21, 90).ring(1196, 566, 1).ring(1236, 452, .8);
  s.line('1138,377 1176,366 1206,420 1196,566', N, 2.6).line('1364,206 1320,214 1262,300 1236,452', N, 2.6);
  s.stones(-40, 1640, (x) => 668 - x * .036, 870).place('fishA', 1.05, 680, 50).place('fishB', 1.05, 590, 40).place('box', 1, 270, 70); print('wide-fishing', s, 2000);
}
{ // s2
  reseed(19); const s = new Wide('0 0 1600 860');
  s.cut('-20,470! 260,440 600,458 900,436! 1200,420 1420,446 1620,430! 1620,900! -20,900!', '#DDF27A', [{ a: 74 }], 0);
  s.cut('-20,474! 260,438 600,456 900,434! 1200,416 1420,442 1620,426! 1620,470! 1300,474 900,476 500,496 -20,508!', L, [{ a: 84 }], 0);
  for (const [x, y, k, c] of [[1330, 440, 1.1, C], [1410, 446, .8, Y], [1500, 440, 1.2, L], [690, 458, .8, L]]) s.cut([[-30, 6], [-42, -20], [-24, -30], [-20, -54], [4, -62], [20, -46], [38, -38], [34, -10], [26, 6]].map(([a, b]) => `${x + a * k},${y + b * k}`).join(' '), c, [{ a: 70 }]);
  s.road([[760, 940, 21], [800, 820, 17], [960, 690, 11], [1060, 600, 6.6], [1010, 540, 4], [1090, 490, 2.2], [1130, 466, 1.4]], 17);
  s.place('back', .78, 772, 212);
  for (const [d, l] of [['1130,880 1150,780 1120,690', 44], ['1240,890 1220,760 1270,650 1240,570', 54], ['1360,880 1380,780 1340,690', 48], ['1470,900 1450,770 1500,660 1470,560', 58], ['1580,880 1600,770 1560,680', 50], ['1330,640 1340,580 1320,540', 30], ['1420,600 1430,550 1410,515', 26], ['1560,620 1550,560 1575,520', 30], ['1190,600 1200,560 1186,530', 24], ['560,900 580,830 556,770', 42], ['640,890 620,800 650,730', 40]]) s.vine(d, { l, w: Math.max(2.6, l * .09), step: Math.round(l / 7) });
  s.m[Y] = s.m[P]; for (const f of [[1118, 676, 14], [1238, 554, 17], [1338, 676, 15], [1470, 544, 18], [1558, 666, 16], [1319, 530, 9], [1409, 506, 8], [1577, 510, 9], [555, 758, 13], [651, 716, 13]]) s.flower(...f);
  s.place('front', .74, 410, 158); print('wide-trail', s, 2000);
}
{ // s3
  reseed(29); const s = new Wide('0 0 1600 940');
  s.current([[-20, 150], [300, 120], [700, 170], [1100, 126], [1620, 160]], 17);
  s.cut('-20,350! 300,316 760,304! 1200,316 1620,344! 1620,800! -20,800!', L, [{ a: -14 }], 0).cut('140,790! 700,440! 1260,790!', O, [{ a: 20 }], 0).cut('380,790! 700,560! 1020,790!', '#8EDB4A', [{ a: -14 }], 0).line('140,790 700,440!', W, 6).line('700,440! 1260,790', W, 6).cut('686,440! 700,427! 714,440! 700,453!', W);
  s.stroke('420,720 520,560 620,430 700,366', P, 6).raw(`<circle cx="716" cy="344" r="21" fill="${W}" stroke="${N}" stroke-width="4"/><path d="M703 331C711 339 711 350 703 358M729 331C721 339 721 350 729 358" stroke="${R}" stroke-width="3" fill="none"/>`);
  for (let x = 24; x < 1600; x += 82) s.raw(`<path d="M${x} 232L${x + 13} 232L${x + 13} 790L${x} 790Z" fill="${N}" stroke="#fff" stroke-width="4" paint-order="stroke"/>`);
  s.cut('-20,214! 1620,208! 1620,238! -20,242!', N, [{ a: 0 }], 0).cut('-20,782! 1620,778! 1620,824! -20,828!', N, [{ a: 0 }], 0);
  for (let i = 0; i < 120; i++) { const x = rnd() * 1600, y = 840 + rnd() * 95, a = rnd() * 6; s.raw(`<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 4).toFixed(1)}" stroke="${[N, L, C, P, Y][i % 5]}" stroke-width="3" stroke-linecap="round"/>`); }
  s.place('little', 1, 120, 40).place('big', 1, 90, -4); print('wide-ballpark', s, 2000);
}
{ // s4
  reseed(39); const s = new Wide('0 0 1600 900');
  s.current([[-20, 210, 2.2], [260, 150, 2], [560, 230, 1.6], [860, 330, 1], [1060, 400, .5]], 24);
  s.sliver((i) => [{ x: 560, y: 90 + i }, { x: 740, y: 130 + i }, { x: 900, y: 220 + i }], 0, 34, .02, .98, C);
  s.cut('-30,300! 60,230 116,320 152,410! 170,520 190,680 206,920! -30,920!', N, [{ a: 72 }]).cut('-30,30! 40,44 84,72 106,122 96,170 64,226 46,280 -30,318!', B, [{ a: 78 }]);
  s.place('far', 1.1, 20, -206).cut('520,760! 640,700! 760,940! 500,940!', B, [{ a: 60 }]).place('near', 1.1, 0, -212); print('wide-window', s, 2000);
}
{ // s5
  reseed(49); const s = new Wide('0 0 1600 860');
  s.current([[560, 120, 1], [820, 90], [1100, 150], [1350, 100], [1640, 140]], 22, 160);
  s.sliver((i) => [{ x: 760, y: 250 + i }, { x: 960, y: 290 + i }, { x: 1230, y: 250 + i }], 0, 34, .02, .98, C);
  s.cut('820,196! 890,132 1000,100 1086,110 1120,146! 1080,132 1046,148 1042,176 1064,200! 960,190 880,196!', B, [{ a: -28 }]).cut('1630,110! 1550,84 1470,88 1426,114! 1464,106 1486,122 1480,144! 1550,138 1630,148!', B, [{ a: 14 }]);
  s.cut('-20,60! 160,96 330,78 540,104 690,150 780,250 870,350 1010,404 1160,462 1340,454 1480,498 1620,486! 1620,900! -20,900!', W, [{ a: 20 }], 0).line('-20,60 160,96 330,78 540,104 690,150 780,250 870,350 1010,404 1160,462 1340,454 1480,498 1620,486', N, 4);
  s.cut('-20,96! 150,130 310,110 530,138 680,186 768,288 856,388 1000,440 1150,498 1340,490 1480,532 1620,520! 1620,900! -20,900!', Y, [{ a: -6 }], 0);
  for (let i = 0; i < 60; i++) { const x = 760 + rnd() * 840, y = 560 + rnd() * 290; s.raw(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.6 + rnd() * 2).toFixed(1)}" fill="${N}"/>`); }
  s.place('tell', 1.12, 640, 34).place('listen', 1.12, 750, 24); print('wide-beach', s, 2000);
}
await Promise.all(jobs);
