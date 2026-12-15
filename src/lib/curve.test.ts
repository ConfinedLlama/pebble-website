import assert from 'node:assert/strict'
import { test } from 'node:test'
import { monotonePath } from './curve.ts'

const ys = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number).filter((_, i) => i % 2)

test('control points stay within the data, so the curve cannot overshoot', () => {
  const d = monotonePath([[0, 10], [10, 80], [20, 78], [30, 5], [40, 5]])
  assert.ok(ys(d).every((y) => y >= 5 && y <= 80))
})
test('a flat stretch stays flat', () => {
  assert.ok(ys(monotonePath([[0, 5], [10, 5], [20, 5]])).every((y) => y === 5))
})
