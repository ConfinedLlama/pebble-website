import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  EqualDepth,
  FrontSide,
  GLSL3,
  LessEqualDepth,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  RawShaderMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
} from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { clamp, lerp } from '@/lib/motion'
import { bodyFile } from './body-file'
import { JOINTS, place, RIG_GLSL, squatAngles, type JointName } from './rig'

/*
  The anatomy diagram: bones, muscles and a glass outline of the skin, drawn with three.js.

  All muscles are one mesh. Each vertex knows its muscle, and a small texture holds how lit each muscle is, so
  changing exercise or hovering only touches that texture. Fibres are drawn in the shader along a direction
  measured for each muscle when the model was built (see tools/build-anatomy.mjs).
*/

const VERTEX = `
precision highp float; precision highp sampler2D;
uniform mat4 modelViewMatrix, projectionMatrix; uniform mat3 normalMatrix;
uniform sampler2D uState; uniform float uScale; uniform vec3 uCentre;
in vec3 position, normal; in vec4 fibre; in float part; // fibre.w: how much this point belongs to an arm
out vec3 vPos, vNormal, vFibre, vView; flat out vec2 vLit; flat out float vPart;
invariant gl_Position;
${RIG_GLSL}
void main(){
  vec3 p = position*uScale*.5 + uCentre;
  vPos = p; vFibre = fibre.xyz; vPart = part;
  vec3 n = normal, f = fibre.xyz;
  bend(p, n, f, fibre.w);
  vNormal = normalMatrix*n;
  vLit = texelFetch(uState, ivec2(int(part + .5), 0), 0).rg;
  vec4 v = modelViewMatrix*vec4(p, 1.);
  vView = -v.xyz;
  gl_Position = projectionMatrix*v;
}`

const HEAD = `
precision highp float;
uniform float uTime, uReveal; uniform int uPass;
in vec3 vPos, vNormal, vFibre, vView; flat in vec2 vLit; flat in float vPart;
out vec4 colour;
float hash(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 N, V; float fresnel;
void shape(){ N = normalize(vNormal); V = normalize(vView); fresnel = pow(1. - clamp(dot(N, V), 0., 1.), 2.2); }
float lamp(){ return clamp(dot(N, normalize(vec3(.45,.75,.6))), 0., 1.)*.75 + clamp(dot(N, normalize(vec3(-.7,.1,.5))), 0., 1.)*.28 + .16; }
`

const MUSCLE = `${HEAD}
void main(){
  bool lit = max(vLit.x, vLit.y) > .02;
  // Pass 0 draws lit muscles solid. Passes 1 and 2 draw the rest as one clear layer: depth first, then colour.
  if ((uPass == 0) != lit) discard;
  float edge = uReveal + (noise(vPos*38.) - .5)*.05 - vPos.y;
  if (edge < 0.) discard;
  if (uPass == 1){ colour = vec4(0.); return; }
  shape();
  vec3 f = normalize(vFibre), u = normalize(cross(f, abs(f.z) < .9 ? vec3(0,0,1) : vec3(1,0,0))), w = cross(f, u);
  vec3 q = vec3(dot(vPos, f), dot(vPos, u), dot(vPos, w));
  float fine = noise(q*vec3(16., 620., 620.)), broad = noise(q*vec3(7., 190., 190.));
  float strand = smoothstep(.25, .85, fine*.6 + broad*.5);
  float scan = exp(-edge*26.);
  if (uPass == 2){
    vec3 c = mix(vec3(.055,.20,.165), vec3(.33,.58,.49), strand*.75)*(.30 + lamp()*.95) + vec3(.36,.72,.59)*fresnel*.45;
    colour = vec4(c + vec3(.6,1.,.85)*scan, clamp(.74 + fresnel*.2 + scan, 0., 1.));
    return;
  }
  float on = smoothstep(0., 1., vLit.x), hover = smoothstep(0., 1., vLit.y);
  // A contraction travelling along the fibres.
  float wave = pow(.5 + .5*sin(q.x*30. - uTime*2.6 + vPart*1.7), 6.);
  vec3 deep = vec3(.035,.30,.235), bright = vec3(.44,.95,.765);
  vec3 c = mix(deep, bright, strand*.72 + .12)*(.38 + lamp()*.95);
  c += bright*strand*wave*.5*on + vec3(.5,.95,.8)*fresnel*.35;
  vec3 rest = mix(vec3(.055,.20,.165), vec3(.33,.58,.49), strand*.75)*(.30 + lamp()*.95);
  c = mix(rest, c, max(on, hover*.75));
  vec3 hot = mix(vec3(.60,.80,.70), vec3(1.), strand)*(.55 + lamp()*.65) + vec3(.8,1.,.93)*strand*wave*.35;
  c = mix(c, hot, hover*.85);
  colour = vec4(c + vec3(.6,1.,.85)*scan, 1.);
}`

const BONE = `${HEAD}
void main(){
  shape();
  // The skull has no muscle over it here, so it sinks back into the glass of the head.
  float head = smoothstep(1.44, 1.54, vPos.y);
  vec3 c = vec3(.60,.72,.67)*(.16 + lamp()*.62) + vec3(.35,.6,.5)*fresnel*.25;
  colour = vec4(mix(c, c*.42 + vec3(.02,.09,.07), head), 1.);
}`

const SKIN = `${HEAD}
void main(){ shape(); float r = pow(1. - clamp(dot(N, V), 0., 1.), 3.4); float head = smoothstep(1.44, 1.54, vPos.y); colour = vec4(vec3(.62,.93,.82), r*.5 + head*(.10 + fresnel*.30)); }`

const PICK = `${HEAD}
void main(){ if (vPos.y > uReveal) discard; float id = floor(vPart + .5) + 1.; colour = vec4(mod(id, 256.)/255., floor(id/256.)/255., 0., 1.); }`

type Layer = { vertices: number; indices: number; vertex: { offset: number; length: number }; index: { offset: number; length: number } }
type Header = { scale: number; centre: [number, number, number]; layers: Record<'skin' | 'skeleton' | 'muscles', Layer> }

export type View = { yaw: number; target: [number, number, number]; distance: number }
export const WHOLE: View = { yaw: 0.45, target: [0, 0.86, 0], distance: 3.95 }

/** A joint to keep track of on screen. side is 1 for the body's left, -1 for its right. */
export type Marker = { joint: JointName; side: 1 | -1 }

export type Projected = { x: number; y: number; front: boolean }
type Options = {
  canvas: HTMLCanvasElement
  parts: number
  still: boolean
  markers: Marker[]
  view?: View
  /** Turn gently from side to side when nobody is touching it. */
  sway?: boolean
  onHover?: (part: number | null) => void
  onFrame: (points: Projected[]) => void
}

async function load() {
  const [buffer] = await Promise.all([bodyFile(), MeshoptDecoder.ready])
  const size = new DataView(buffer).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as Header
  const geometry = (l: Layer) => {
    const bytes = new Uint8Array(l.vertices * 16)
    MeshoptDecoder.decodeVertexBuffer(bytes, l.vertices, 16, new Uint8Array(buffer, 4 + size + l.vertex.offset, l.vertex.length))
    const index = new Uint32Array(l.indices)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), l.indices, 4, new Uint8Array(buffer, 4 + size + l.index.offset, l.index.length))
    const view = new DataView(bytes.buffer)
    const position = new Int16Array(l.vertices * 3)
    const part = new Uint16Array(l.vertices)
    const normal = new Int8Array(l.vertices * 4)
    const fibre = new Int8Array(l.vertices * 4)
    for (let i = 0; i < l.vertices; i++) {
      const at = i * 16
      fibre[i * 4 + 3] = view.getInt8(at + 15)
      for (let k = 0; k < 3; k++) {
        position[i * 3 + k] = view.getInt16(at + k * 2, true)
        normal[i * 4 + k] = view.getInt8(at + 8 + k)
        fibre[i * 4 + k] = view.getInt8(at + 12 + k)
      }
      part[i] = view.getUint16(at + 6, true)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3, true))
    g.setAttribute('normal', new BufferAttribute(normal, 4, true))
    g.setAttribute('fibre', new BufferAttribute(fibre, 4, true))
    g.setAttribute('part', new BufferAttribute(part, 1))
    g.setIndex(new BufferAttribute(index, 1))
    return g
  }
  return { header, skin: geometry(header.layers.skin), skeleton: geometry(header.layers.skeleton), muscles: geometry(header.layers.muscles) }
}

let body: ReturnType<typeof load> | undefined

export async function createAnatomy({ canvas, parts, still, markers, view: home = WHOLE, sway: swaying = true, onHover, onFrame }: Options) {
  // Two sections show the body. The file is read once and its geometry shared.
  const model = await (body ??= load().catch((e) => {
    body = undefined
    throw e
  }))
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  const camera = new PerspectiveCamera(26, 1, 0.1, 20)
  const scene = new Scene()

  const lit = new Float32Array(parts * 2) // now: worked, hover
  const goal = new Float32Array(parts * 2)
  const pixels = new Uint8Array(parts * 4)
  const state = new DataTexture(pixels, parts, 1)
  state.minFilter = state.magFilter = NearestFilter
  state.needsUpdate = true

  const common: Record<string, IUniform> = {
    uState: { value: state },
    uScale: { value: model.header.scale },
    uCentre: { value: new Vector3(...model.header.centre) },
    uTime: { value: 0 },
    uReveal: { value: still ? 3 : 0 },
    uLegs: { value: new Vector3() },
    uArms: { value: new Vector3() },
  }
  const material = (fragmentShader: string, extra: object = {}, pass = 0) =>
    new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader, uniforms: { ...common, uPass: { value: pass } }, side: FrontSide, ...extra })
  const add = (g: BufferGeometry, m: RawShaderMaterial, order: number) => {
    const mesh = new Mesh(g, m)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    return mesh
  }
  // Every layer is marked transparent so renderOrder alone decides the order.
  add(model.skeleton, material(BONE, { transparent: true }), 0)
  add(model.muscles, material(MUSCLE, { transparent: true }, 0), 1)
  add(model.muscles, material(MUSCLE, { transparent: true, colorWrite: false }, 1), 2)
  add(model.muscles, material(MUSCLE, { transparent: true, depthWrite: false, depthFunc: EqualDepth }, 2), 3)
  add(model.skin, material(SKIN, { transparent: true, depthWrite: false, depthFunc: LessEqualDepth }), 4)

  const picker = new Scene()
  const pickMesh = new Mesh(model.muscles, material(PICK))
  pickMesh.frustumCulled = false
  picker.add(pickMesh)
  const pickTarget = new WebGLRenderTarget(1, 1)
  const picked = new Uint8Array(4)

  let width = 1
  let height = 1
  const view: View = structuredClone(home)
  let aim: View = structuredClone(home)
  let bent = squatAngles(0)
  let zoomed = false
  let pointer: { x: number; y: number } | null = null
  let hovered: number | null = null
  let dragging = false
  let touched = -10 // when someone last took hold of the view
  let revealTo = still ? 3 : 0
  let raf = 0
  let running = false
  let last = 0
  const point = new Vector3()

  // Build the shaders off the main thread where the browser can, so nothing on the page waits for them.
  await renderer.compileAsync(scene, camera)

  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 600 ? 1.75 : 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  resize()

  const hover = (part: number | null) => {
    if (part === hovered) return
    if (hovered !== null) goal[hovered * 2 + 1] = 0
    if (part !== null) goal[part * 2 + 1] = 1
    hovered = part
    onHover?.(part)
  }

  const pick = () => {
    if (!pointer) return hover(null)
    camera.setViewOffset(width, height, pointer.x, pointer.y, 1, 1)
    renderer.setRenderTarget(pickTarget)
    renderer.clear()
    renderer.render(picker, camera)
    renderer.readRenderTargetPixels(pickTarget, 0, 0, 1, 1, picked)
    renderer.setRenderTarget(null)
    camera.clearViewOffset()
    const id = picked[3] ? picked[0] + picked[1] * 256 : 0
    hover(id ? id - 1 : null)
  }

  let pickDue = false
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const time = (common.uTime.value += still ? 0 : dt)
    const ease = 1 - Math.exp(-dt * 5)
    // Turn gently from side to side until someone takes over.
    const sway = !swaying || still || zoomed || dragging || time - touched < 6 ? 0 : Math.sin(time * 0.35) * 0.45
    view.yaw = lerp(view.yaw, aim.yaw + sway, dragging ? 0.4 : ease * 0.55)
    view.distance = lerp(view.distance, aim.distance, ease)
    for (let k = 0; k < 3; k++) view.target[k] = lerp(view.target[k], aim.target[k], ease)
    // Keep the whole body in frame on narrow screens.
    const fit = Math.max(1, 0.5 / camera.aspect) * (width < 1024 && !zoomed ? 0.985 : 1)
    const d = view.distance * (zoomed ? Math.min(fit, 1.15) : fit)
    const [x, y, z] = view.target
    camera.position.set(x + Math.sin(view.yaw) * d, y + d * 0.04, z + Math.cos(view.yaw) * d)
    camera.lookAt(x, y, z)
    camera.updateMatrixWorld()

    common.uReveal.value = still ? 3 : lerp(common.uReveal.value, revealTo, 1 - Math.exp(-dt * 2.2))
    for (let i = 0; i < lit.length; i++) {
      lit[i] += (goal[i] - lit[i]) * (1 - Math.exp(-dt * (i % 2 ? 14 : 5)))
      pixels[(i >> 1) * 4 + (i % 2)] = Math.round(clamp(lit[i]) * 255)
    }
    state.needsUpdate = true
    if (pickDue) {
      pickDue = false
      pick()
    }
    renderer.render(scene, camera)

    const points: Projected[] = []
    for (const { joint, side } of markers) {
      point.set(...place(joint, bent, side)).project(camera)
      points.push({ x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, front: Math.sin(view.yaw) * side >= -0.25 })
    }
    onFrame(points)
    if (running) raf = requestAnimationFrame(frame)
  }

  return {
    /** Draw only while on screen. */
    run(on: boolean) {
      if (on === running) return
      running = on
      cancelAnimationFrame(raf)
      if (on) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    },
    /** How much of the body the muscles cover, from 0 at the feet to 1 at the head. */
    reveal(amount: number) {
      revealTo = amount * 1.95
    },
    /** Bends the body into a squat, from 0 standing to 1. */
    squat(depth: number) {
      bent = squatAngles(depth)
      common.uLegs.value.set(bent.hip, bent.knee, bent.ankle)
      common.uArms.value.set(bent.arm, bent.tuck, bent.neck)
    },
    light(worked: Set<number>, focus: Set<number> | null) {
      for (let i = 0; i < parts; i++) goal[i * 2] = worked.has(i) ? (focus && !focus.has(i) ? 0.3 : 1) : 0
    },
    look(next: Partial<View> & { joint?: JointName }) {
      touched = common.uTime.value
      if (next.joint) {
        const [jx, jy, jz] = JOINTS[next.joint]
        aim = { yaw: next.yaw ?? 0.7, target: [jx, jy, jz], distance: next.joint === 'hip' ? 1.55 : 1.15 }
        zoomed = true
      } else {
        aim = { ...structuredClone(home), ...next }
        zoomed = false
      }
      // Go round the short way.
      aim.yaw += Math.round((view.yaw - aim.yaw) / (Math.PI * 2)) * Math.PI * 2
    },
    point(at: { x: number; y: number } | null) {
      pointer = at
      pickDue = true
    },
    turn(dx: number) {
      dragging = true
      touched = common.uTime.value
      aim.yaw -= dx * 0.009
    },
    release() {
      dragging = false
    },
    dispose() {
      running = false
      cancelAnimationFrame(raf)
      watch.disconnect()
      scene.traverse((o) => o instanceof Mesh && (o.material as RawShaderMaterial).dispose())
      ;(pickMesh.material as RawShaderMaterial).dispose()
      state.dispose()
      pickTarget.dispose()
      renderer.dispose()
    },
  }
}
export type Anatomy = Awaited<ReturnType<typeof createAnatomy>>
