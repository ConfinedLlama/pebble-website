import assert from 'node:assert/strict'
import { test } from 'node:test'
import { angleAt, cueFor, LIMITS, newRepState, squatDepth, squatPose, stepRep } from './pose.ts'

const run = (depths: number[], lean = 0) =>
  depths.reduce((s, d) => stepRep(s, squatPose(d, lean).angles), newRepState())
const rep = (peak: number) => [0, 0.2, 0.5, peak, 0.5, 0.2, 0]

test('angleAt measures the inside angle', () => {
  assert.equal(Math.round(angleAt({ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 })), 90)
  assert.equal(Math.round(angleAt({ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 })), 180)
})

test('the knee bends steadily as the squat deepens', () => {
  const knees = [0, 0.25, 0.5, 0.75, 1].map((d) => squatPose(d).angles.knee)
  assert.ok(knees.every((k, i) => i === 0 || k < knees[i - 1]))
  assert.ok(knees[0] > LIMITS.standing)
})

test('limbs keep their length at every depth', () => {
  for (const d of [0, 0.3, 0.7, 1]) {
    const p = squatPose(d, 0.5)
    assert.ok(Math.abs(Math.hypot(p.hip.x - p.knee.x, p.hip.y - p.knee.y) - 84) < 1e-9)
  }
})

test('a full rep counts once and is clean', () => assert.deepEqual(run(rep(0.86)).reps, ['clean']))
test('a shallow rep is short', () => assert.deepEqual(run(rep(0.6)).reps, ['short']))
test('leaning forward flags the rep', () => assert.deepEqual(run(rep(0.86), 1).reps, ['flagged']))
test('wobbling at the top counts nothing', () => assert.deepEqual(run([0, 0.15, 0.25, 0.15, 0, 0.2, 0]).reps, []))

test('good form never triggers the chest cue', () => {
  for (let d = 0; d <= 1; d += 0.05) assert.notEqual(cueFor(squatPose(d).angles).text, 'Lift your chest')
})

test('the looped squat reaches the target and returns to standing', () => {
  const depths = Array.from({ length: 73 }, (_, i) => squatDepth(i * 0.05))
  assert.ok(squatPose(Math.max(...depths)).angles.knee <= LIMITS.target)
  assert.equal(squatDepth(0), 0)
})
