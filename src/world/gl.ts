import * as THREE from 'three'
import { AH, AW, K, L, SUNS, type Air } from './atmos'
/** Values every material shares. Change one here and the whole world follows. */
export const U = {
  uAtm: { value: null as THREE.Data3DTexture | null }, uSky: { value: new THREE.Vector3(3, 1, 0) }, uSun: { value: new THREE.Vector3(1, 0.1, 0) }, uSunC: { value: new THREE.Color() }, uT: { value: 0 }, uHz: { value: 1 / 11500 }, uDim: { value: 1 }, uMir: { value: 1 },
  /** engine light: place, colour times strength */
  uFp: { value: new THREE.Vector3(0, 0, 0) }, uFc: { value: new THREE.Vector3(0, 0, 0) }, uNoise: { value: null as THREE.Texture | null },
}
export const AIR = /* glsl */`
#ifndef AIR_IN
#define AIR_IN
uniform highp sampler3D uAtm; uniform vec3 uSky; uniform float uHz, uDim;
vec3 airL(vec3 d, float l) { float e = asin(clamp(d.y, -1., 1.)), v = .5 + .5 * sign(e) * sqrt(abs(e) * .63662), u = acos(clamp(dot(normalize(d.xz + vec2(1e-5, 0.)), uSky.yz), -1., 1.)) * .31831; return textureLod(uAtm, vec3(u, v, (l * ${K}. + uSky.x + .5) / ${K * L}.), 0.).rgb * uDim; }
vec3 air(vec3 d, float r) { float l = r < .2 ? r * 5. : r < .36 ? 1. + (r - .2) * 6.25 : r < .56 ? 2. + (r - .36) * 5. : r < .8 ? 3. + (r - .56) * 4.1667 : 4., f = floor(l); return mix(airL(d, f), airL(d, min(f + 1., 4.)), l - f); }
vec3 airD(vec3 n) { return airL(n, 5.); }
vec3 haze(vec3 c, vec3 d, float dist) { float k = 1. - exp(-dist * uHz); return mix(c, airL(normalize(vec3(d.x, max(d.y, .012), d.z)), 1.), k); }
#endif
`
// Every standard material is lit by the simulated sky instead of a picture of a room, and fades into the same sky with distance.
const C = THREE.ShaderChunk as Record<string, string>
C.envmap_physical_pars_fragment = AIR + /* glsl */`
vec3 getIBLIrradiance(const in vec3 n) { return PI * airD(transformDirectionByInverseViewMatrix(n, viewMatrix)); }
vec3 getIBLRadiance(const in vec3 v, const in vec3 n, const in float r) { vec3 q = normalize(mix(reflect(-v, n), n, r * r * r * r)); return air(transformDirectionByInverseViewMatrix(q, viewMatrix), r); }
`
C.lights_fragment_maps = /* glsl */`
#if defined(RE_IndirectDiffuse) && defined(STANDARD)
  irradiance += getIBLIrradiance(geometryNormal);
#endif
#if defined(RE_IndirectSpecular) && defined(STANDARD)
  radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += getIBLRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness);
  #endif
#endif
`
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;varying float vFogDepth;\n#endif'
C.fog_fragment = '#if defined(USE_FOG) && defined(AIR_IN)\ngl_FragColor.rgb = haze(gl_FragColor.rgb, transformDirectionByInverseViewMatrix(-vViewPosition, viewMatrix), length(vViewPosition));\n#endif'
type Hook = { head?: string; vert?: string; vertHead?: string; color?: string; rough?: string; normal?: string; glow?: string; light?: string; end?: string; u?: Record<string, { value: unknown }> }
/** Hooks a standard material up to the shared sky, and lets it add its own drawing code at a few fixed places. */
export function lit<T extends THREE.MeshStandardMaterial>(m: T, h: Hook = {}): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, h.u); if (h.vert || h.vertHead) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\n' + (h.vertHead ?? '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (h.vert ?? '')) }
    let f = s.fragmentShader; const put = (at: string, code?: string) => { if (code) f = f.replace(`#include <${at}>`, `#include <${at}>\n${code}`) }
    f = f.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec3 uFp,uFc;uniform sampler2D uNoise;\n#define toWorld(d) transformDirectionByInverseViewMatrix(d, viewMatrix)\n'); put('lights_physical_pars_fragment', h.head); put('color_fragment', h.color); put('metalnessmap_fragment', h.rough); put('normal_fragment_maps', h.normal); put('emissivemap_fragment', h.glow); put('lights_fragment_maps', h.light); if (h.end) f = f.replace('#include <opaque_fragment>', h.end + '\n#include <opaque_fragment>'); s.fragmentShader = f
  }
  m.customProgramCacheKey = () => [h.head, h.vert, h.vertHead, h.color, h.rough, h.normal, h.glow, h.light, h.end].join('|'); return m
}
let A: Air
export function setAir(a: Air) { A = a; const t = new THREE.Data3DTexture(a.data, AW, AH, K * L); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.uAtm.value = t }
/** Puts the sun at a height (degrees) and a compass turn (radians, 0 = +x, turning towards +z). */
export function setSun(h: number, az: number) {
  let k = 0; while (k < K - 2 && SUNS[k + 1] > h) k++; const f = Math.max(0, Math.min(1, (SUNS[k] - h) / (SUNS[k] - SUNS[k + 1]))); U.uSky.value.set(k + f, Math.cos(az), Math.sin(az)); const e = (Math.max(h, 0.25) * Math.PI) / 180; U.uSun.value.set(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)); U.uSunC.value.setRGB(...([0, 1, 2].map(c => A.sun[k][c] * (1 - f) + A.sun[k + 1][c] * f) as [number, number, number])); return U.uSunC.value
}
export const ambient = (h: number) => { let k = 0; while (k < K - 2 && SUNS[k + 1] > h) k++; const f = Math.max(0, Math.min(1, (SUNS[k] - h) / (SUNS[k] - SUNS[k + 1]))); return [0, 1, 2].map(c => A.amb[k][c] * (1 - f) + A.amb[k + 1][c] * f) }
/** A 256 pixel tile of soft noise: red and green are its slopes, blue its height, alpha a second, finer height. Used for dents, dirt and ripples. */
export function noiseTile() {
  const n = 256, h = new Float32Array(n * n), h2 = new Float32Array(n * n); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  const oct = (out: Float32Array, c: number, amp: number) => { const g = Array.from({ length: c * c }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * c, v = (y / n) * c, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * a * (a * (a * 6 - 15) + 10), t = b * b * b * (b * (b * 6 - 15) + 10), G = (i: number, j: number) => g[(j % c) * c + (i % c)]; out[y * n + x] += amp * ((G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t - 0.5) } }
  ;[4, 8, 16, 32, 64].forEach((c, i) => oct(h, c, 0.5 ** i)); [16, 32, 64, 128].forEach((c, i) => oct(h2, c, 0.62 ** i)); const d = new Uint8Array(n * n * 4), q = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)], p = (y * n + x) * 4; d[p] = q(0.5 + (at(x + 1, y) - at(x - 1, y)) * 4); d[p + 1] = q(0.5 + (at(x, y + 1) - at(x, y - 1)) * 4); d[p + 2] = q(0.5 + h[y * n + x] * 0.62); d[p + 3] = q(0.5 + h2[y * n + x] * 0.55) }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t
}
