import assert from 'node:assert/strict'
import { test } from 'node:test'
import { squatPose } from '../../lib/pose.ts'
import { JOINTS, place, squatAngles, type Vec } from './rig.ts'

const angle = (a: Vec, b: Vec, c: Vec) => {
  const u = a.map((v, i) => v - b[i])
  const w = c.map((v, i) => v - b[i])
  const dot = u.reduce((s, v, i) => s + v * w[i], 0)
  return (Math.acos(dot / (Math.hypot(...u) * Math.hypot(...w))) * 180) / Math.PI
}

test('standing leaves every joint where the model has it', () => {
  for (const j of Object.keys(JOINTS) as (keyof typeof JOINTS)[]) place(j, squatAngles(0)).forEach((v, i) => assert.ok(Math.abs(v - JOINTS[j][i]) < 1e-9))
})

test('the 3D knee bends as far as the engine says it does', () => {
  for (const d of [0.3, 0.6, 0.84]) {
    const a = squatAngles(d)
    const knee = angle(place('hip', a), place('knee', a), place('ankle', a))
    assert.ok(Math.abs(knee - squatPose(d).angles.knee) < 8, `${knee} at ${d}`)
  }
})

test('bones keep their length', () => {
  const a = squatAngles(0.84)
  const len = (p: Vec, q: Vec) => Math.hypot(...p.map((v, i) => v - q[i]))
  for (const [m, n] of [['hip', 'knee'], ['knee', 'ankle'], ['elbow', 'wrist'], ['shoulder', 'hip']] as const)
    assert.ok(Math.abs(len(place(m, a), place(n, a)) - len([...JOINTS[m]], [...JOINTS[n]])) < 1e-9)
})

test('the weight stays over the feet', () => {
  const a = squatAngles(0.84)
  assert.ok(place('hip', a)[2] < -0.15 && place('shoulder', a)[2] > -0.15)
})
