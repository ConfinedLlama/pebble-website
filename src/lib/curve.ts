/**
 * A smooth SVG path through points with rising x. Slopes follow Fritsch and Carlson's monotone method, so the
 * line never overshoots: a chart drawn with it cannot show a peak that is not in the data.
 */
export function monotonePath(points: [number, number][]) {
  const n = points.length
  if (n < 2) return ''
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const m = points.map((_, i) => {
    if (i === 0) return slope[0]
    if (i === n - 1) return slope[n - 2]
    const a = slope[i - 1]
    const b = slope[i]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  const f = (v: number) => v.toFixed(2)
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  for (let i = 1; i < n; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    const h = (x1 - x0) / 3
    d += `C${f(x0 + h)} ${f(y0 + m[i - 1] * h)} ${f(x1 - h)} ${f(y1 - m[i] * h)} ${f(x1)} ${f(y1)}`
  }
  return d
}
