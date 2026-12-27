/** Parallel lines that bunch and spread as they travel, like the ones in the illustrations.
 *  pts: [x, y, spacing] along the way. Returns one svg path per line. */
export function flow(pts, n) {
  return Array.from({ length: n }, (_, i) => {
    const o = i - (n - 1) / 2;
    const p = pts.map(([x, y, s]) => [x, y + o * s]);
    let d = `M${p[0][0]} ${p[0][1].toFixed(2)}`;
    for (let k = 0; k < p.length - 1; k++) {
      const a = p[k - 1] ?? p[k], b = p[k], c = p[k + 1], e = p[k + 2] ?? c;
      const f = (v) => v.toFixed(2);
      d += ` C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return d;
  });
}
