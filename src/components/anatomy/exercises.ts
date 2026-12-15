import parts from './parts.json'

export type Part = { name: string; side: string }
export const PARTS = parts as Part[]

/** Muscle groups, matched against the model's own names. face is where to look from: 0 is the front. */
export const GROUPS = {
  quads: { label: 'Quadriceps', match: /^(Rectus femoris|Vastus)/, face: 0.35 },
  glutes: { label: 'Glutes', match: /^Gluteus maximus/, face: 2.6 },
  hamstrings: { label: 'Hamstrings', match: /^(Semitendinosus|Semimembranosus|(Long|Short) head of biceps femoris)/, face: 2.8 },
  adductors: { label: 'Inner thigh', match: /^Adductor (magnus|longus|brevis|minimus)/, face: 0.1 },
  back: { label: 'Lower back', match: /^(Iliocostalis (lumborum|thoracis)|Longissimus thoracis|Spinalis)/, face: 3.14 },
  calves: { label: 'Calves', match: /^(Soleus|(Medial|Lateral) head of gastrocnemius|Calcaneal tendon)/, face: 2.7 },
  shin: { label: 'Shin', match: /^Tibialis anterior/, face: 0.4 },
  hipFlexors: { label: 'Hip flexors', match: /^(Iliacus|Psoas major)/, face: 0.2 },
} as const
export type Group = keyof typeof GROUPS

/** What each exercise asks for, and the job each group does in it. */
export const EXERCISES: { value: string; label: string; work: Partial<Record<Group, string>> }[] = [
  {
    value: 'squat',
    label: 'Squat',
    work: {
      quads: 'Slow you on the way down, then straighten the knees.',
      glutes: 'Extend the hips to bring you back up.',
      adductors: 'Help extend the hips from the bottom.',
      hamstrings: 'Cross the hip and the knee, and steady both.',
      back: 'Keep the trunk from folding forward.',
      calves: 'Control the shin as it travels over the foot.',
    },
  },
  {
    value: 'stand',
    label: 'Sit to stand',
    work: {
      shin: 'Draws the shin forward before you rise.',
      quads: 'Straighten the knees as you leave the chair.',
      glutes: 'Drive the hips up and forward.',
      hamstrings: 'Work with the glutes to extend the hips.',
      back: 'Bring the trunk upright.',
    },
  },
  {
    value: 'slide',
    label: 'Heel slide',
    work: {
      hamstrings: 'Bend the knee to draw the heel in.',
      hipFlexors: 'Bring the thigh up towards the trunk.',
      quads: 'Straighten the knee on the way back out.',
    },
  },
]

export const groupOf = (part: number): Group | undefined =>
  (Object.keys(GROUPS) as Group[]).find((g) => GROUPS[g].match.test(PARTS[part].name))
