/*
  Builds public/models/body.bin and src/components/anatomy/parts.json from the Human Autonomy project's models.

  Usage: node tools/build-anatomy.mjs <path to human-autonomy/packages/human-body>
  Source: https://github.com/Nirmitee-tech/human-autonomy (data: BodyParts3D, CC BY 4.0)

  Changes made to the data: skin, bones and muscles are simplified part by part, muscles of the face, eyes and
  throat are left out, and each muscle is given a fibre direction, estimated as its longest axis.
*/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const source = process.argv[2]
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])

const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const MAXES = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }

function readLayer(name) {
  const file = readFileSync(join(source, `assets/male/${name}.glb`))
  const length = file.readUInt32LE(12)
  const gltf = JSON.parse(file.subarray(20, 20 + length).toString())
  const bin = file.subarray(28 + length)
  const read = (index, raw = false) => {
    const a = gltf.accessors[index]
    const v = gltf.bufferViews[a.bufferView]
    const Type = ARRAYS[a.componentType]
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]
    const stride = v.byteStride || size * Type.BYTES_PER_ELEMENT
    const start = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0)
    const view = new DataView(bin.buffer)
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]
    const out = new Float64Array(a.count * size)
    for (let i = 0; i < a.count; i++)
      for (let c = 0; c < size; c++) {
        const n = view[get](start + i * stride + c * Type.BYTES_PER_ELEMENT, true)
        out[i * size + c] = a.normalized && !raw ? Math.max(n / MAXES[a.componentType], -1) : n
      }
    return out
  }
  const node = gltf.nodes[0]
  const [t, s] = [node.translation ?? [0, 0, 0], node.scale ?? [1, 1, 1]]
  const parts = new Map()
  const ids = (gltf.meshes[0].extras ?? node.extras).humanBody.parts
  for (const prim of gltf.meshes[0].primitives) {
    const position = read(prim.attributes.POSITION)
    const part = read(prim.attributes._PART, true)
    const index = read(prim.indices, true)
    for (let i = 0; i < index.length; i += 3) {
      const id = ids[part[index[i]]]
      if (!parts.has(id)) parts.set(id, { position: [], index: [], seen: new Map() })
      const p = parts.get(id)
      for (let k = 0; k < 3; k++) {
        const v = index[i + k]
        // Weld by position, so the simplifier sees one surface.
        const key = `${position[v * 3]},${position[v * 3 + 1]},${position[v * 3 + 2]}`
        let at = p.seen.get(key)
        if (at === undefined) {
          at = p.position.length / 3
          p.seen.set(key, at)
          for (let c = 0; c < 3; c++) p.position.push(position[v * 3 + c] * s[c] + t[c])
        }
        p.index.push(at)
      }
    }
  }
  return parts
}

/** The direction a cloud of points is longest in, by power iteration on its covariance. */
function longestAxis(p) {
  const n = p.length / 3
  const m = [0, 0, 0]
  for (let i = 0; i < p.length; i++) m[i % 3] += p[i] / n
  const c = Array.from({ length: 3 }, () => [0, 0, 0])
  for (let i = 0; i < n; i++)
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) c[a][b] += (p[i * 3 + a] - m[a]) * (p[i * 3 + b] - m[b])
  let v = [0.2, 1, 0.1]
  for (let i = 0; i < 60; i++) {
    const w = c.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2])
    const l = Math.hypot(...w) || 1
    v = w.map((x) => x / l)
  }
  return v[1] < 0 ? v.map((x) => -x) : v
}

function normals(position, index) {
  const n = new Float32Array(position.length)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const u = [0, 1, 2].map((k) => position[b + k] - position[a + k])
    const v = [0, 1, 2].map((k) => position[c + k] - position[a + k])
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) n[at + k] += x[k]
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    for (let k = 0; k < 3; k++) n[i + k] /= l
  }
  return n
}

const catalog = new Map()
for (const row of readFileSync(join(source, 'src/data/muscles.ts'), 'utf8').matchAll(/^\s+(\{"id":.*\}),?$/gm)) {
  const p = JSON.parse(row[1])
  if (p.kind) catalog.set(p.id, p)
}
// The bones the joint views zoom in on keep all of their detail.
const CLOSE = new Set()
for (const row of readFileSync(join(source, 'src/data/skeleton.ts'), 'utf8').matchAll(/^\s+(\{"id":.*\}),?$/gm)) {
  const p = JSON.parse(row[1])
  if (p.kind && /\b(femur|tibia|patella|fibula)\b/i.test(p.name)) CLOSE.add(p.id)
}
const SKIP = /eye|rectus of|oblique of|orbic|palat|pharyn|laryn|aryten|glossus|tongue|stylo|hyoid|digastric|masset|temporal|pteryg|levator palp|stapedius|tensor tymp|cricothy|uvula|platysma|constrictor|vocal|coccyg|pubo|sphincter|levator ani|epiglott|sternothy|diaphragm/i

/* The skin is used as a neutral outline: no hair, and the model's own smooth alternative for the groin. */
const EXPLICIT = /hair|genital/i
const skinNames = new Map()
for (const row of readFileSync(join(source, 'src/data/skin.ts'), 'utf8').matchAll(/^\s+(\{"id":.*\}),?$/gm)) {
  const p = JSON.parse(row[1])
  skinNames.set(p.id, p.name)
}

const layers = {
  skin: { keep: 0.24, error: 0.006, want: (id) => !EXPLICIT.test(skinNames.get(id) ?? '') },
  skeleton: { keep: 0.42, error: 0.0012, want: () => true },
  muscles: { keep: 0.42, error: 0.0016, want: (id) => catalog.has(id) && !(SKIP.test(catalog.get(id).name) || /^(Head|Eye|Face)/.test(catalog.get(id).region ?? '')) },
}

/*
  How much each point belongs to an arm, from 0 to 1, so the body can be bent without the arms tearing from the
  ribs. Muscles and bones of the arm belong to it whole. Skin, and muscles that cross the shoulder, are judged by
  how near they are to a line down the middle of the arm, easing in over the shoulder.
*/
const ARM_LINE = [[0.165, 1.395, -0.024], [0.213, 1.117, -0.035], [0.252, 0.888, 0.014], [0.285, 0.70, 0.05]]
const ARM_MUSCLE = /biceps brachii|triceps brachii|brachialis|brachioradialis|coracobrachialis|carpi|pollicis|indicis|palmaris|pronator|supinator|anconeus|digitorum (profundus|superficialis)|^Extensor digitorum$|extensor digiti minimi|of hand/i
const CROSSES = /deltoid|pectoralis major|infraspinatus|supraspinatus|subscapularis|teres/i
const ARM_BONE = /humerus|radius|ulna|carpal|scaphoid|lunate|triquet|pisiform|trapezi|capitate|hamate|(finger|thumb|hand)/i
const ease = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function nearArm(x, y, z) {
  let best = 9
  let along = 0
  let run = 0
  for (let i = 0; i < 3; i++) {
    const [a, b] = [ARM_LINE[i], ARM_LINE[i + 1]]
    const d = b.map((v, k) => v - a[k])
    const len = Math.hypot(...d)
    const t = Math.min(1, Math.max(0, ((Math.abs(x) - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / len ** 2))
    const gap = Math.hypot(Math.abs(x) - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t)
    const room = [0.062, 0.05, 0.085][i]
    if (gap / room < best) {
      best = gap / room
      along = run + t * len
    }
    run += len
  }
  return { inside: 1 - ease(0.8, 2.2, best), along }
}
const boneNames = new Map()
for (const row of readFileSync(join(source, 'src/data/skeleton.ts'), 'utf8').matchAll(/^\s+(\{"id":.*\}),?$/gm)) {
  const p = JSON.parse(row[1])
  if (p.kind) boneNames.set(p.id, p.name)
}
const ARM_SKIN = /skin of (right|left) (arm|forearm|hand)/i
/** Points where the skin of an arm meets the skin of the trunk. Both sides share the turn around this line. */
function armBorder(layer) {
  const cells = new Map()
  const key = (x, y, z) => `${Math.round(x * 400)},${Math.round(y * 400)},${Math.round(z * 400)}`
  for (const [id, p] of layer) if (/chest|back/i.test(skinNames.get(id) ?? '')) for (let i = 0; i < p.position.length; i += 3) cells.set(key(...p.position.slice(i, i + 3)), 1)
  const found = []
  for (const [id, p] of layer) if (/(right|left) arm$/i.test(skinNames.get(id) ?? '')) for (let i = 0; i < p.position.length; i += 3) { const q = p.position.slice(i, i + 3); if (cells.has(key(...q))) found.push(q) }
  return found
}
let border = []
function armWeight(layer, id, x, y, z) {
  if (layer === 'skin') {
    const onArm = ARM_SKIN.test(skinNames.get(id) ?? '')
    let d = 9
    for (const q of border) d = Math.min(d, Math.hypot(x - q[0], y - q[1], z - q[2]))
    const share = 0.5 * (1 - ease(0, 0.07, d))
    return onArm ? 1 - share : /chest|back/i.test(skinNames.get(id) ?? '') ? share : 0
  }
  const name = layer === 'muscles' ? catalog.get(id).name.replace(/\b(right|left) /i, '') : (boneNames.get(id) ?? '')
  if (layer === 'muscles' && ARM_MUSCLE.test(name) && !/of foot/i.test(name)) return 1
  if (layer === 'skeleton') return ARM_BONE.test(name) && !/toe|foot|metatars/i.test(name) && Math.abs(x) > 0.12 ? 1 : 0
  if (layer === 'muscles' && !CROSSES.test(name)) return 0
  const { inside, along } = nearArm(x, y, z)
  return inside * ease(-0.01, 0.11, along)
}

const SCALE = 1.8 // metres covered by the 16-bit range, centred on the body
const CENTRE = [0, 0.87, 0]
const header = { scale: SCALE, centre: CENTRE, layers: {} }
const chunks = []
let offset = 0
const add = (bytes) => {
  const at = offset
  const padded = new Uint8Array(Math.ceil(bytes.length / 4) * 4)
  padded.set(bytes)
  chunks.push(padded)
  offset += padded.length
  return { offset: at, length: bytes.length }
}
const table = []

for (const [name, { keep, error, want }] of Object.entries(layers)) {
  const verts = []
  const tris = []
  const parts = readLayer(name)
  if (name === 'skin') border = armBorder(parts)
  for (const [id, p] of parts) {
    if (!want(id)) continue
    const position = new Float32Array(p.position)
    let index = new Uint32Array(p.index)
    const target = Math.max(60, Math.floor((index.length * keep) / 3)) * 3
    if (index.length > target && !CLOSE.has(id)) index = MeshoptSimplifier.simplify(index, position, 3, target, error / 0.2, name === 'skin' ? ['LockBorder'] : [])[0]
    const normal = normals(position, index)
    const map = new Map()
    const part = table.length
    const axis = longestAxis(position)
    for (const v of index) {
      if (!map.has(v)) {
        map.set(v, verts.length)
        verts.push([position[v * 3], position[v * 3 + 1], position[v * 3 + 2], normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2], name === 'muscles' ? part : 0, axis, armWeight(name, id, position[v * 3], position[v * 3 + 1], position[v * 3 + 2])])
      }
      tris.push(map.get(v))
    }
    if (name === 'muscles') {
      const full = catalog.get(id).name
      const plain = full.replace(/\b(right|left) /i, '')
      table.push({ name: plain[0].toUpperCase() + plain.slice(1), side: /\bright\b/i.test(full) ? 'r' : /\bleft\b/i.test(full) ? 'l' : 'm' })
    }
  }
  let index = new Uint32Array(tris)
  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true)
  // 16 bytes a vertex: position (3 x 16 bit) and part, normal (3 x 8 bit), fibre direction (3 x 8 bit), arm (8 bit).
  const data = new DataView(new ArrayBuffer(unique * 16))
  verts.forEach((v, i) => {
    const at = remap[i] * 16
    if (remap[i] === 0xffffffff) return
    for (let k = 0; k < 3; k++) data.setInt16(at + k * 2, Math.round(((v[k] - CENTRE[k]) / SCALE) * 2 * 32767), true)
    data.setUint16(at + 6, v[6], true)
    for (let k = 0; k < 3; k++) data.setInt8(at + 8 + k, Math.round(v[3 + k] * 127))
    for (let k = 0; k < 3; k++) data.setInt8(at + 12 + k, Math.round(v[7][k] * 127))
    data.setInt8(at + 15, Math.round(v[8] * 127))
  })
  header.layers[name] = {
    vertices: unique,
    indices: index.length,
    vertex: add(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(data.buffer), unique, 16)),
    index: add(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4)),
  }
  console.log(name, unique, 'vertices', index.length / 3, 'triangles')
}

const json = new TextEncoder().encode(JSON.stringify(header))
const head = new Uint8Array(4 + Math.ceil(json.length / 4) * 4).fill(32)
new DataView(head.buffer).setUint32(0, head.length - 4, true)
head.set(json, 4)
const file = Buffer.concat([head, ...chunks])
mkdirSync('public/models', { recursive: true })
mkdirSync('src/components/anatomy', { recursive: true })
writeFileSync('public/models/body.bin', file)
writeFileSync('src/components/anatomy/parts.json', JSON.stringify(table).replace(/\},/g, '},\n') + '\n')
console.log('body.bin', (file.length / 1e6).toFixed(2), 'MB,', table.length, 'muscles')
