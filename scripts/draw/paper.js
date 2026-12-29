// Painted paper: the same silhouettes as ink.js, but built from flat scraps of painted paper.
// No outlines, no carved shadows. A = cut paper on black. B = teal on warm white with a few fine lines.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Sheet, pts, curve, path, carve, rnd, N, B, C, Y, G, O, P, L, LI, W, R } from './ink.js';
const brush = 'data:image/png;base64,' + (await sharp(readFileSync(new URL('../../public/art/brush.webp', import.meta.url))).png().toBuffer()).toString('base64');
// each paint: [base, the scrap laid over it, dry-brush streaks]
const PAINT = {
  A: { ground: '#000000', [N]: ['#242427', '#34343A', '#EBDDBF'], [B]: ['#D2131A', '#A60D13', '#FF5A4C'], [C]: ['#EAD7AE', '#D9C08E', '#FFF6E0'], [Y]: ['#F3E3C0', '#E2CD9F', '#FFFFFF'], [G]: ['#F6E6C6', '#E6D0A3', '#FFFFFF'], [O]: ['#A60D13', '#7E090E', '#E8463C'], [P]: ['#D2131A', '#A60D13', '#FF5A4C'], [L]: ['#A60D13', '#7E090E', '#E8463C'], [LI]: ['#F3E3C0', '#E2CD9F', '#FFFFFF'], [W]: ['#F6E9CD', '#E6D3A9', '#FFFFFF'], [R]: ['#D2131A', '#A60D13', '#FF5A4C'], '#FFE79A': ['#EAD7AE', '#D2B981', '#FFF6E0'], '#8EDB4A': ['#D2131A', '#A60D13', '#FF5A4C'], '#DDF27A': ['#17171A', '#202024', '#4A4A50'], '#8FB4FF': ['#F3E3C0', '#E2CD9F', '#FFFFFF'] },
  // the brand colors with the volume up: ink navy, dusty blue, clay, honey and sage on cream
  B: { ground: '#F4EEE2', [N]: ['#13283F', '#1B446C', '#6FA9D6'], [B]: ['#1F5C94', '#184873', '#74B4E4'], [C]: ['#6DB3E2', '#4F9AD0', '#C4E3F6'], [Y]: ['#F5B83D', '#E5A024', '#FFE09A'], [G]: ['#DCA06C', '#C78650', '#F2C79B'], [O]: ['#B87443', '#9A5C32', '#DB9E6B'], [P]: ['#E0532A', '#BF3F1B', '#FF9468'], [L]: ['#3F8A57', '#2E7045', '#94CB9F'], [LI]: ['#E0532A', '#C6451F', '#FF9C73'], [W]: ['#FFFAEE', '#EDE0C6', '#FFFFFF'], [R]: ['#E0532A', '#BF3F1B', '#FF9468'], '#FFE79A': ['#F3D491', '#E6BF6C', '#FFF0CC'], '#8EDB4A': ['#67AB74', '#4F975F', '#B4DDB9'], '#DDF27A': ['#CBE2C2', '#B3D3A8', '#F1F9EC'], '#8FB4FF': ['#6DB3E2', '#4F9AD0', '#C4E3F6'] },
};
// named fields, so night can dim the ground without dimming the clothes
Object.assign(PAINT.B, { seam: '#FFFDF6', current: '#2B6CA3', thread: PAINT.B[N][0], sand: PAINT.B['#FFE79A'], foam: PAINT.B[W], rock: ['#DDCFB2', '#CBBA97', '#FFF8E8'], rock2: ['#F3D491', '#E6BF6C', '#FFF0CC'], sky: PAINT.B[C], wall: ['#D9EAF5', '#C3DDEE', '#FFFFFF'] });
Object.assign(PAINT.A, { seam: PAINT.A.ground, current: '#1F6A66', thread: PAINT.A[N][0], sand: PAINT.A[Y], foam: PAINT.A[W], rock: PAINT.A[W], rock2: PAINT.A[Y], sky: PAINT.A[C], wall: PAINT.A['#DDF27A'] });
// NIGHT=1 redraws the pictures for dark mode: same cuts, dark paper. The ground and wall match --surface and --cabin in paper.css.
export const NIGHT = !!process.env.NIGHT;
if (NIGHT) Object.assign(PAINT.B, { ground: '#0E1C2B', seam: '#DCD4C2', current: '#4A8FC4', thread: '#FFE09A', [N]: ['#1B3754', '#1F4C78', '#7DB6E0'], [B]: ['#2468A6', '#1D5385', '#83BEEA'], [W]: ['#EFE5D0', '#D8CAAC', '#FFFAEE'], '#DDF27A': ['#1D4634', '#183B2C', '#5C9A70'], sand: ['#7D6B45', '#685938', '#B39C6B'], foam: ['#B0A78F', '#968D77', '#DDD4BD'], rock: ['#8C8674', '#767160', '#C0B9A4'], rock2: ['#7D6B45', '#685938', '#B39C6B'], sky: ['#1D5382', '#184469', '#5E9FD0'], wall: ['#17324C', '#132A41', '#4A7CA6'] });
let uid = 0;
export class Paper extends Sheet {
  constructor(vb, sys, tune = {}) { super(vb); this.sys = sys; const P0 = PAINT[sys]; this.m = { ...P0 }; for (const k in tune) this.m[k] = P0[tune[k]]; this.d = new Set(); const [x, y, w, h] = vb.split(' ').map(Number); this.put(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${this.m.ground}"/>`); }
  put(s) { this.o.push(s); return this; }
  tone(c, i = 0) { return this.m[c]?.[i] ?? c; }
  raw(s) { return this.put(s.replace(/#[0-9A-Fa-f]{6}\b/g, (c) => this.tone(c)).replace(/#fff\b/g, this.m.seam)); }
  get torn() { return this.sys === 'A'; } // A has ragged scissor edges; B is bold inside, smooth outside
  lit(shape, dx, dy, col = P) { if (this.sys === 'B') (this.lights ??= {})[shape] = [...(this.lights[shape] ?? []), [dx, dy, col]]; return this; } // a hard crescent of light or shade on the side (dx, dy) points to
  crescents(shape, q) {
    const [x, y, w, h] = this.vb.split(' ').map(Number), d = path(q), id = 'c' + uid++;
    this.put(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    for (const [dx, dy, col] of this.lights[shape]) this.put(`<path clip-path="url(#${id})" fill-rule="evenodd" fill="${this.tone(col)}" d="M${x - 900} ${y - 900}H${x + w + 900}V${y + h + 900}H${x - 900}Z${path(q.map(([a, b]) => [a - dx, b - dy]))}"/>`);
    return this.put(`<path d="${d}" fill="none" stroke="${this.m.seam}" stroke-width="1.5" stroke-linejoin="round"/>`);
  }
  scissors(p, step = 13) { // long straight snips, corners kept
    if (!this.torn) return p;
    const o = []; let l = 0;
    p.forEach((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; l += Math.hypot(q[0] - a[0], q[1] - a[1]); const t = Math.abs(Math.atan2(b[1] - q[1], b[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0])); if (l > step || (t > .5 && t < 5.8)) { o.push([q[0] + (rnd() - .5) * 1.3, q[1] + (rnd() - .5) * 1.3]); l = 0; } });
    if (o.length < 4) return p;
    return o.flatMap((q, i) => { const b = o[(i + 1) % o.length], n = Math.max(1, Math.round(Math.hypot(b[0] - q[0], b[1] - q[1]) / 5)); return Array.from({ length: n }, (_, j) => [q[0] + (b[0] - q[0]) * j / n + (rnd() - .5) * 1.5, q[1] + (b[1] - q[1]) * j / n + (rnd() - .5) * 1.5]); });
  }
  wash(d, a, o = .9) { const k = ((Math.round(a / 15) * 15) % 180 + 180) % 180; this.d.add(k); return this.put(`<path d="${d}" fill="url(#w${k})" style="mix-blend-mode:soft-light" opacity="${o}"/>`); }
  scrap(p, col, a, { bow = 0, seam = true } = {}) {
    const [base, over, dry] = this.m[col] ?? [col, col, col], q = this.scissors(p), d = path(q), id = 'c' + uid++;
    const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, D = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    this.put(`<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${base}"/>`).wash(d, a);
    if (D > 26) { // a second scrap laid across, painted in another direction
      const t = (a + 58) * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), nx = -uy, ny = ux, k = D * (.12 + rnd() * .22), w = D * 2;
      const at = (u, v) => [cx + ux * u + nx * v, cy + uy * u + ny * v], e = path([at(-w, k - D * .1), at(w, k + D * .22), at(w, w), at(-w, w)]);
      this.put(`<g clip-path="url(#${id})"><path d="${e}" fill="${over}"/>`).wash(e, a + 75).put('</g>');
      const g = 5.5, lo = -.62 + rnd() * .2;
      this.put(`<g clip-path="url(#${id})" opacity=".8">${carve(q, { a, gap: g, mode: 'lens', from: .1 + rnd() * .1, to: .5 + rnd() * .22, w: this.sys === 'A' ? .34 : .4, bow: bow || .1, col: dry, wave: .8, skip: .18, only: (v) => v > lo && v < lo + (col === N ? .62 : .4) })}</g>`);
    }
    if (seam) this.put(`<path d="${d}" fill="none" stroke="${this.m.seam}" stroke-width="${this.sys === 'A' ? 2.4 : 1.5}" stroke-linejoin="round"/>`);
    return this;
  }
  cut(s, fill, cuts = [], ow = 1) { const c = [].concat(cuts)[0]; const q = curve(pts(s, this.t)); this.scrap(q, fill, c?.a ?? 25 + (uid * 37) % 120, { bow: c?.bow, seam: ow !== 0 || this.sys === 'A' }); return this.lights?.[s] ? this.crescents(s, q) : this; }
  halo() { return this; }
  line(s, col = N, w = 4, x) { const c = this.sys === 'A' && col === N ? Y : col; return super.line(s, c, w, x); }
  stroke(s, col = N, w = 5) { return super.stroke(s, col, col === N ? w * .62 : w); }
  sliver(line, i, j, a, b, col) { // a curl of paper that follows the current
    const u = curve(line(i), false), v = curve(line(j), false), n = Math.min(u.length, v.length), s = Math.floor(n * a), e = Math.floor(n * b), T = [], U = [];
    for (let k = s; k <= Math.min(e, n - 1); k += 3) { const h = Math.sin(Math.PI * (k - s) / (e - s)) ** .7 / 2, mx = (u[k][0] + v[k][0]) / 2, my = (u[k][1] + v[k][1]) / 2, dx = v[k][0] - u[k][0], dy = v[k][1] - u[k][1]; T.push([mx - dx * h, my - dy * h]); U.unshift([mx + dx * h, my + dy * h]); }
    return this.scrap([...T, ...U], col, 8, { bow: .04 });
  }
  flowline(p, n, swap) { return (i) => p.map(([x, y, g]) => { const o = (i - (n - 1) / 2) * g; return swap ? { x: x + o, y } : { x, y: y + o }; }); }
  ribbons(p, n) {
    const f = this.flowline(p, n), k = n / 38;
    for (const [i, h, a, b, c] of this.sys === 'A' ? [[.16, 1.7, .3, .62, Y], [.34, 1.5, .52, .95, P], [.5, 1.9, .04, .4, W], [.62, 1.3, .42, .72, Y], [.8, 1.8, .3, .66, P], [.88, 1.2, .72, .98, W]] : [[.2, 2.2, .28, .66, C], [.86, 2, .36, .7, C]]) this.sliver(f, i * n, i * n + h * Math.max(k, .7), a, b, c);
    if (this.sys === 'B') for (let i = 0; i < 9; i++) this.fine(f(n * .36 + i * Math.max(1, n * .035)));
    return this;
  }
  fine(q, col = this.m.current) { return this.put(`<path d="${path(curve(q, false), false)}" fill="none" stroke="${this.tone(col)}" stroke-width="2.1"/>`); }
  road(p, n) {
    const f = this.flowline(p, n, true);
    if (this.sys === 'A') return this.scrap([...curve(f(1), false), ...curve(f(n - 2), false).reverse()], Y, 80, { bow: .1 });
    this.scrap([...curve(f(0), false), ...curve(f(n - 1), false).reverse()], W, 80, { bow: .1 });
    for (let i = 0; i < 9; i++) this.fine(f(1.5 + i * (n - 4) / 8)); return this;
  }
  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${this.vb}"><defs>${[...this.d].map((k) => `<pattern id="w${k}" width="900" height="900" patternUnits="userSpaceOnUse" patternTransform="rotate(${k}) scale(.62)"><image href="${brush}" width="900" height="900"/></pattern>`).join('')}</defs>${this.o.join('')}</svg>`; }
}
