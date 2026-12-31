import * as THREE from 'three'
export type Packed = { n: number; lo: number[]; sp: number[]; p: string; nr: string; i: string; wide: number; uv?: string; ulo?: number[]; usp?: number[]; si?: string; sw?: string; c?: string }
const bytes = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer }
/** Turns one packed mesh (quantised numbers as text) into a normal three.js geometry. */
export function unpack(o: Packed) {
  const g = new THREE.BufferGeometry(), n = o.n, P = new Uint16Array(bytes(o.p)), N = new Int16Array(bytes(o.nr)), p = new Float32Array(n * 3), m = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) p[i * 3 + k] = o.lo[k] + (P[i * 3 + k] / 65535) * o.sp[k]
    let x = N[i * 2] / 32767, y = N[i * 2 + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1) }
    const l = 1 / Math.hypot(x, y, z); m[i * 3] = x * l; m[i * 3 + 1] = y * l; m[i * 3 + 2] = z * l
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3))
  if (o.uv) { const U = new Uint16Array(bytes(o.uv)), u = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) u[i] = o.ulo![i & 1] + (U[i] / 65535) * o.usp![i & 1]; g.setAttribute('uv', new THREE.BufferAttribute(u, 2)) }
  if (o.si) { g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(o.si)), 4)); g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(o.sw!)), 4, true)) }
  if (o.c) g.setAttribute('color', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(o.c)), o.c.length * 0.75 / n > 3.5 ? 4 : 3, true))
  g.setIndex(new THREE.BufferAttribute(o.wide ? new Uint32Array(bytes(o.i)) : new Uint16Array(bytes(o.i)), 1))
  return g
}
