/*
  Bends the standing body into a squat. The model is one solid statue, so instead of a skeleton file each point
  is turned about the hip, knee, ankle and shoulder by an amount that depends on where it sits in the body.
  The same rules exist twice: in GLSL for the mesh, and here for the joint markers, so the two always agree.

  Metres, y up from the floor, the body facing +z, its left side at +x.
*/
export type Vec = [number, number, number]

/** Joint centres measured from the ends of the model's own bones. */
export const JOINTS = {
  shoulder: [0.165, 1.395, -0.024],
  elbow: [0.213, 1.117, -0.035],
  wrist: [0.252, 0.888, 0.014],
  hip: [0.09, 0.885, -0.022],
  knee: [0.074, 0.45, -0.022],
  ankle: [0.069, 0.078, -0.028],
} as const satisfies Record<string, Vec>
export type JointName = keyof typeof JOINTS

/** Turns at each joint, in radians, for a squat from 0 (standing) to 1. Matches squatPose in lib/pose.ts. */
export function squatAngles(depth: number) {
  const rad = (deg: number) => (deg * depth * Math.PI) / 180
  return { hip: rad(116), knee: rad(-105), ankle: rad(27), arm: rad(-124), tuck: rad(-13), neck: rad(-34) }
}
export type Angles = ReturnType<typeof squatAngles>

const turn = (p: Vec, j: readonly number[], a: number): Vec => {
  const [dy, dz] = [p[1] - j[1], p[2] - j[2]]
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return [p[0], j[1] + dy * c - dz * s, j[2] + dz * c + dy * s]
}

/** Where a joint ends up. side is 1 for the body's left, -1 for its right. */
export function place(name: JointName, a: Angles, side: 1 | -1 = 1): Vec {
  let p: Vec = [...JOINTS[name]]
  const arm = name === 'elbow' || name === 'wrist'
  if (arm) {
    const s = JOINTS.shoulder
    const [dx, dy] = [p[0] - s[0], p[1] - s[1]]
    const [c, n] = [Math.cos(a.tuck), Math.sin(a.tuck)]
    p = turn([s[0] + dx * c - dy * n, s[1] + dy * c + dx * n, p[2]], s, a.arm)
  }
  if (arm || name === 'shoulder') p = turn(p, JOINTS.hip, a.hip)
  if (arm || name === 'shoulder' || name === 'hip') p = turn(p, JOINTS.knee, a.knee)
  if (name !== 'ankle') p = turn(p, JOINTS.ankle, a.ankle)
  return [p[0] * side, p[1], p[2]]
}

const v = (j: readonly number[]) => `vec3(${j.map((n) => n.toFixed(4)).join(',')})`
export const RIG_GLSL = `
uniform vec3 uLegs, uArms; // hip, knee, ankle; arm, tuck, neck
vec2 spin(vec2 d, float a){ float c = cos(a), s = sin(a); return vec2(d.x*c - d.y*s, d.y*c + d.x*s); }
void turnX(inout vec3 p, inout vec3 n, inout vec3 f, vec3 j, float a){
  p.yz = j.yz + spin(p.yz - j.yz, a); n.yz = spin(n.yz, a); f.yz = spin(f.yz, a);
}
void bend(inout vec3 p, inout vec3 n, inout vec3 f, float arm){
  vec3 r = p; float x = abs(r.x), side = r.x < 0. ? -1. : 1.;
  // The head stays level, looking ahead.
  turnX(p, n, f, vec3(0., 1.47, -.035), uArms.z*smoothstep(1.43, 1.55, r.y)*(1. - arm));
  vec3 s = ${v(JOINTS.shoulder)};
  p.x = x;
  vec2 t = spin(vec2(p.x - s.x, p.y - s.y), uArms.y*arm); p.xy = s.xy + t;
  p.x *= side;
  turnX(p, n, f, s, uArms.x*arm);
  // The trunk folds from the thigh along a slope: higher at the front crease, lower under the seat.
  float trunk = max(smoothstep(-.085, .085, r.y - (.868 + .55*r.z)), step(.001, arm));
  turnX(p, n, f, ${v(JOINTS.hip)}, uLegs.x*trunk);
  turnX(p, n, f, ${v(JOINTS.knee)}, uLegs.y*max(smoothstep(-.05, .05, r.y - ${JOINTS.knee[1].toFixed(3)}), step(.001, arm)));
  turnX(p, n, f, ${v(JOINTS.ankle)}, uLegs.z*max(smoothstep(-.03, .035, r.y - ${JOINTS.ankle[1].toFixed(3)}), step(.001, arm)));
}`
