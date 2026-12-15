/*
  A small side-view body model. Given how deep a squat is, it places the joints, then measures the joint
  angles back from those positions, which is the same step the product describes: landmarks in, angles out.
  Pure functions only, so it is covered by pose.test.ts and shared by every figure on the site.
*/

export type Point = { x: number; y: number }

export const JOINTS = ['head', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'toe'] as const
export type Joint = (typeof JOINTS)[number]

export type Pose = Record<Joint, Point> & {
  angles: { knee: number; hip: number; trunk: number }
}

/** The drawing space every figure uses. */
export const POSE_VIEW = { width: 320, height: 350 } as const

const LIMB = { shin: 84, thigh: 84, trunk: 100, neck: 36, upperArm: 44, forearm: 42 }
const ANKLE: Point = { x: 150, y: 322 }
const rad = (deg: number) => (deg * Math.PI) / 180

/** Step from a point: 0 degrees is straight up, positive leans forward (to the right). */
const along = (from: Point, length: number, degrees: number): Point => ({
  x: from.x + length * Math.sin(rad(degrees)),
  y: from.y - length * Math.cos(rad(degrees)),
})

/** The inside angle at b, in degrees, between the limbs b-a and b-c. */
export function angleAt(a: Point, b: Point, c: Point) {
  const ab = Math.atan2(a.y - b.y, a.x - b.x)
  const cb = Math.atan2(c.y - b.y, c.x - b.x)
  const deg = Math.abs(((ab - cb) * 180) / Math.PI)
  return deg > 180 ? 360 - deg : deg
}

/**
 * Pose for a squat.
 * depth: 0 standing, 1 as deep as the model goes. lean: 0 good form, 1 folding forward at the hip.
 */
export function squatPose(depth: number, lean = 0): Pose {
  const d = Math.min(1, Math.max(0, depth))
  const knee = along(ANKLE, LIMB.shin, 3 + 27 * d)
  const hip = along(knee, LIMB.thigh, -(2 + 78 * d))
  const trunk = 4 + 38 * d + lean * 30 * (0.25 + 0.75 * d)
  const shoulder = along(hip, LIMB.trunk, trunk)
  const head = along(shoulder, LIMB.neck, trunk * 0.5)
  const arm = 172 - 80 * d
  const elbow = along(shoulder, LIMB.upperArm, arm)
  const wrist = along(elbow, LIMB.forearm, arm - 10)
  return {
    head,
    shoulder,
    elbow,
    wrist,
    hip,
    knee,
    ankle: ANKLE,
    toe: { x: ANKLE.x + 36, y: ANKLE.y + 12 },
    angles: {
      knee: angleAt(hip, knee, ANKLE),
      hip: angleAt(shoulder, hip, knee),
      trunk: (Math.atan2(shoulder.x - hip.x, hip.y - shoulder.y) * 180) / Math.PI,
    },
  }
}

/** Depth over time for a steady, repeating squat: down, a short hold, up, a short rest. */
export function squatDepth(seconds: number, period = 3.6, peak = 0.86) {
  const t = (((seconds % period) + period) % period) / period
  const ease = (v: number) => v * v * (3 - 2 * v)
  if (t < 0.36) return peak * ease(t / 0.36)
  if (t < 0.48) return peak
  if (t < 0.84) return peak * (1 - ease((t - 0.48) / 0.36))
  return 0
}

/* Limits used by the demo. Illustrative, not clinical guidance. */
export const LIMITS = { target: 100, tooDeep: 76, standing: 158, started: 148, partial: 138, trunk: 50 } as const

export type Cue = { text: string; tone: 'neutral' | 'good' | 'warn' }

/** The one thing worth saying right now. */
export function cueFor({ knee, trunk }: Pose['angles']): Cue {
  if (trunk > LIMITS.trunk) return { text: 'Lift your chest', tone: 'warn' }
  if (knee >= LIMITS.standing) return { text: 'Ready when you are', tone: 'neutral' }
  if (knee > LIMITS.target) return { text: 'A little lower', tone: 'neutral' }
  if (knee >= LIMITS.tooDeep) return { text: 'Good depth', tone: 'good' }
  return { text: 'That is deep enough', tone: 'warn' }
}

export type RepState = {
  phase: 'up' | 'down'
  /** Deepest knee angle and furthest trunk lean so far in the current rep. */
  deepest: number
  furthest: number
  /** One entry per finished attempt. */
  reps: ('clean' | 'flagged' | 'short')[]
}

export const newRepState = (): RepState => ({ phase: 'up', deepest: 180, furthest: 0, reps: [] })

/**
 * Counts reps from a stream of angles. The start and finish thresholds differ, so a wobble near the top
 * never counts twice. Returns the same object when nothing changed.
 */
export function stepRep(state: RepState, { knee, trunk }: Pose['angles']): RepState {
  if (state.phase === 'up') {
    if (knee >= LIMITS.started) return state
    return { ...state, phase: 'down', deepest: knee, furthest: trunk }
  }
  const deepest = Math.min(state.deepest, knee)
  const furthest = Math.max(state.furthest, trunk)
  if (knee < LIMITS.standing) {
    return deepest === state.deepest && furthest === state.furthest ? state : { ...state, deepest, furthest }
  }
  // Back up. Barely moving is not an attempt.
  const done = { ...state, phase: 'up' as const, deepest: 180, furthest: 0 }
  if (deepest > LIMITS.partial) return done
  const result = deepest > LIMITS.target ? 'short' : furthest > LIMITS.trunk ? 'flagged' : 'clean'
  return { ...done, reps: [...state.reps, result] }
}
