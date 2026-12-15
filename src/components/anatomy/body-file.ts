/* Two sections draw the body. Its file and the 3D code are fetched once, quietly, before either is reached. */
let file: Promise<ArrayBuffer> | undefined

export function bodyFile() {
  return (file ??= fetch('/models/body.bin')
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status} for the body model`))))
    .catch((e) => {
      file = undefined // try again next time
      throw e
    }))
}
export const bodyCode = () => import('./scene')

export function warmUp() {
  bodyFile().catch(() => {})
  bodyCode().catch(() => {})
}
