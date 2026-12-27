// A small woodcut kit: cut shapes, carved strokes, leaves and ribbons of line, all as plain vector paths.
import { flow } from '../../src/lib/lines.js';
export const N = '#17148C', B = '#1D3FD6', C = '#4CCFE0', Y = '#FFDB2E', G = '#FFC65C', O = '#F2902B', P = '#F0359B', L = '#3DB54A', LI = '#BFE52C', W = '#FFFFFF', R = '#E8261C';
export const INKS = ['#14B8C8', '#F0359B', '#FFC81E', '#1D3FD6', '#FF7A2B'];
let seed = 7;
export const reseed = (n) => { seed = n; };
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const f = (n) => Math.round(n * 10) / 10;

// "x,y x,y! ..." : smooth through the points, except that "!" marks a hard scissor corner.
export function pts(s, { s: k = 1, dx = 0, dy = 0 } = {}) {
  return s.trim().split(/\s+/).map((t) => { const c = t.endsWith('!'); const [x, y] = t.replace('!', '').split(',').map(Number); return { x: x * k + dx, y: y * k + dy, c }; });
}
export function curve(p, closed = true) {
  const out = [], n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const b = at(i), c = at(i + 1), a = b.c ? b : at(i - 1), d = c.c ? c : at(i + 2);
    const steps = Math.max(2, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 5));
    for (let j = 0; j < steps; j++) {
      const t = j / steps, h = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([h('x'), h('y')]);
    }
  }
  if (!closed) out.push([p[n - 1].x, p[n - 1].y]);
  return out;
}
export const path = (p, z = true) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + (z ? 'Z' : '');
function inside(p, x, y) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
// Carved strokes. mode 'edge': wedges biting in from one side. mode 'lens': slivers of light, tapered at both ends.
export function carve(poly, { a = 0, gap = 7, len = .45, w = .72, side = 1, bow = 0, col = N, from = .2, to = .7, mode = 'edge', skip = 0, wave = .5, only }) {
  const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const D = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
  let d = ''; const st = 2.5;
  const at = (u, v) => { const vv = v + bow * ((u / D) ** 2) * D; return [cx + u * c - vv * s, cy + u * s + vv * c]; };
  for (let v = -D * (1 + Math.abs(bow)); v < D * (1 + Math.abs(bow)); v += gap) {
    if (rnd() < skip) continue;
    const row = v + (rnd() - .5) * gap * .22;
    if (only && !only(row / D)) continue;
    let run = null; const runs = [];
    for (let u = -D; u <= D; u += st) { const [x, y] = at(u, row); if (inside(poly, x, y)) (run ??= [u, u])[1] = u; else if (run) { runs.push(run); run = null; } }
    if (run) runs.push(run);
    for (const [u0, u1] of runs) {
      const l = u1 - u0; if (l < 6) continue;
      let p, q; const wob = 1 + wave * Math.sin(v / (gap * 4.3)) * .7 + (rnd() - .5) * .45;
      if (mode === 'edge') { const m = Math.min(l, l * len * wob); [p, q] = side > 0 ? [u1, u1 - m] : [u0, u0 + m]; }
      else { const j = () => (rnd() - .5) * .16; p = u0 + l * Math.max(.03, from + j()); q = u0 + l * Math.min(.97, to + j()); if (q - p < 4) continue; }
      const n = Math.max(3, Math.ceil(Math.abs(q - p) / 9)), up = [], dn = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n, h = (mode === 'edge' ? (1 - k) ** .8 : Math.sin(Math.PI * k) ** .8) * w * gap * .5, u = p + (q - p) * k;
        up.push(at(u, row - h)); dn.unshift(at(u, row + h));
      }
      d += path([...up, ...dn]);
    }
  }
  return `<path d="${d}" fill="${col}"/>`;
}
export class Sheet {
  constructor(vb) { this.vb = vb; this.o = []; this.t = {}; this.ow = 4.2; }
  raw(s) { this.o.push(s); return this; }
  // name the figure that starts here, so it can be lifted out later
  mark(n) { (this.marks ??= []).push([n, this.o.length]); return this; }
  part(n) { const i = this.marks.findIndex((m) => m[0] === n); return this.o.slice(this.marks[i][1], this.marks[i + 1]?.[1]).join(''); }
  // Paper gap around a group of figures, so the ribbons stop short of them.
  halo(list, w = 20) { for (const s of list) { const p = curve(pts(s, this.t)); this.raw(`<path d="${path(p)}" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`); } return this; }
  cut(s, fill, cuts = [], ow = this.ow) {
    const p = curve(pts(s, this.t));
    this.raw(`<path d="${path(p)}" fill="${fill}"/>`);
    for (const c of [].concat(cuts)) this.raw(typeof c === 'string' ? c : carve(p, c));
    if (ow) this.raw(`<path d="${path(p)}" fill="none" stroke="${N}" stroke-width="${ow}" stroke-linejoin="round"/>`);
    return this;
  }
  line(s, col = N, w = 4, extra = '') { this.raw(`<path d="${path(curve(pts(s, this.t), false), false)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`); return this; }
  // a stroke that swells in the middle and dies at both ends
  stroke(s, col = N, w = 5) {
    const p = curve(pts(s, this.t), false), up = [], dn = [];
    p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.sin((Math.PI * i) / (p.length - 1)) * w / 2; const nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; up.push([x + nx, y + ny]); dn.unshift([x - nx, y - ny]); });
    return this.raw(`<path d="${path([...up, ...dn])}" fill="${col}"/>`);
  }
  ribbons(p, n, w = 4, inks = INKS) { flow(p, n).forEach((d, i) => this.raw(`<path d="${d}" fill="none" stroke="${inks[i % inks.length]}" stroke-width="${w}"/>`)); return this; }
  // a path running into the distance: the ribbons spread sideways instead of up and down
  road(p, n, w = 5, inks = INKS) { const T = p.map(([x, y, g]) => [y, x, g]); flow(T, n).forEach((d, i) => this.raw(`<path transform="matrix(0 1 1 0 0 0)" d="${d}" fill="none" stroke="${inks[i % inks.length]}" stroke-width="${w}"/>`)); return this; }
  leaf(x, y, a, l, col = L, rib = N) {
    const w = l * .36, id = (px, py) => { const c = Math.cos(a), s = Math.sin(a); return `${f(x + px * c - py * s)} ${f(y + px * s + py * c)}`; };
    let d = `M${id(0, 0)}`; const k = 4;
    for (let i = 1; i <= k; i++) { const u = i / k, h = Math.sin(Math.PI * Math.min(.98, u * .92 + .04)) * w; d += `L${id(l * (u - .1), -h)}L${id(l * (u - .06), -h * .72)}`; }
    d += `L${id(l, 0)}`;
    for (let i = k; i >= 1; i--) { const u = i / k, h = Math.sin(Math.PI * Math.min(.98, u * .92 + .04)) * w; d += `L${id(l * (u - .06), h * .72)}L${id(l * (u - .1), h)}`; }
    let v = `M${id(l * .06, 0)}L${id(l * .86, 0)}`; for (let i = 1; i < k; i++) v += `M${id(l * i / k * .85, 0)}L${id(l * (i / k + .14) * .9, -w * .5)}M${id(l * i / k * .85, 0)}L${id(l * (i / k + .14) * .9, w * .5)}`;
    return this.raw(`<path d="${d}Z" fill="${col}"/><path d="${v}" stroke="${rib}" stroke-width="${f(Math.max(1, l * .045))}" fill="none"/>`);
  }
  berries(x, y, r, col = P) { for (const [a, b] of [[0, -1.7], [-1.6, -.7], [1.6, -.7], [0, 0], [-1.3, 1.1], [1.3, 1.1], [0, 1.9]]) this.raw(`<circle cx="${f(x + a * r)}" cy="${f(y + b * r)}" r="${f(r)}" fill="${col}"/><circle cx="${f(x + a * r - r * .3)}" cy="${f(y + b * r - r * .3)}" r="${f(r * .26)}" fill="#fff"/>`); return this; }
  flower(x, y, r, col = Y, mid = O) { const a0 = rnd() * 6; for (let i = 0; i < 5; i++) { const a = a0 + i * 1.257; this.raw(`<ellipse cx="${f(x + Math.cos(a) * r)}" cy="${f(y + Math.sin(a) * r)}" rx="${f(r * .82)}" ry="${f(r * .5)}" transform="rotate(${f(a * 57.3)} ${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)})" fill="${col}" stroke="${N}" stroke-width="${f(Math.max(1.2, r * .16))}"/>`); } return this.raw(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .42)}" fill="${mid}" stroke="${N}" stroke-width="1.4"/>`); }
  // stem with leaves down both sides
  vine(s, { l = 30, w = 4, col = L, step = 5, tip = true } = {}) {
    const p = curve(pts(s, this.t), false); this.raw(`<path d="${path(p, false)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`);
    for (let i = step; i < p.length - 1; i += step) { const a = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]), k = l * (.75 + rnd() * .5) * (1 - .35 * i / p.length); this.leaf(p[i][0], p[i][1], a - .8, k, col); this.leaf(p[i][0], p[i][1], a + .8, k * .9, col); }
    const e = p.length - 1; if (tip) this.leaf(p[e][0], p[e][1], Math.atan2(p[e][1] - p[e - 1][1], p[e][0] - p[e - 1][0]), l * .8, col); return this;
  }
  bird(x, y, k, col = Y, flip = 1) { return this.raw(`<g transform="translate(${x} ${y}) scale(${k * flip} ${k})"><path d="M-62 34L-20 12L-6 4C-22 -10 -40 -34 -58 -62C-28 -50 2 -34 18 -10C26 -16 38 -17 44 -10L58 -7L45 -2C40 12 22 24 0 26L-34 46L-22 30Z" fill="${col}"/><path d="M-46 -48L4 -4M-34 -44L10 -8M-28 -26L0 2M-16 16L26 4M-30 24L12 16" stroke="${N}" stroke-width="2.6" fill="none"/><circle cx="38" cy="-9" r="2.2" fill="${N}"/></g>`); }
  svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${this.vb}">${this.o.join('')}</svg>`; }
}
