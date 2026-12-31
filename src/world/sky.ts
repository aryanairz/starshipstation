import * as THREE from 'three'
import { AIR, U } from './gl'
const FULL = 'varying vec3 vD; uniform mat4 uInv; void main() { vec4 a = uInv * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - cameraPosition; gl_Position = vec4(position.xy, .999999, 1.); }'
export const CLOUD = { uCl: { value: 0.55 }, uStar: { value: 0 }, uWind: { value: 0 } }
/** The sky behind everything: simulated air, thin high clouds lit from below by the sun, stars at night. */
export function makeSky() {
  const m = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...U, ...CLOUD, uInv: { value: new THREE.Matrix4() }, uPx: { value: 0.001 } }, vertexShader: FULL, fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uSun, uSunC; uniform sampler2D uNoise; uniform float uT, uCl, uStar, uWind, uPx;` + AIR + `
    float n2(vec2 p) { return texture2D(uNoise, p).b; }
    float cl(vec2 p) { vec2 w = (texture2D(uNoise, p * .13 + .3).rg - .5) * .9; float a = n2(p * vec2(.20, .52) + w * .35), b = n2(p * vec2(.62, 1.9) + w + a * .3), c = texture2D(uNoise, p * vec2(1.6, 5.) + w * 2.).a; return a * .62 + b * .30 + c * .12; }
    float h(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    void main() { vec3 d = normalize(vD); vec3 c = airL(d, 0.); float up = max(d.y, 0.), cs = dot(d, normalize(vec3(uSky.y, uSun.y, uSky.z)));
      // sun: the bright ring close to it and the disc itself
      c += uSunC * (pow(max(cs, 0.), 900.) * .9 + smoothstep(.99995, .99998, cs) * 60.) * smoothstep(-.004, .004, d.y);
      if (uStar > .01) { vec3 q = d * 170., f = floor(q); float s = 0.; for (int i = 0; i < 2; i++) { vec3 k = f + float(i) * 37.; float r = h(k); if (r > .952) { vec3 o = (vec3(h(k + 1.), h(k + 2.), h(k + 3.)) * .6 + .2); float z = length(q - f - o) / 170.; s += smoothstep(uPx * 1.5, uPx * .35, z) * pow(h(k + 5.), 4.) * 3.4; } } c += vec3(.86, .92, 1.) * s * uStar * smoothstep(.02, .3, d.y); }
      if (d.y > .001) { vec2 p = d.xz / (d.y + .055) * .52 + vec2(uWind, 0.); vec2 sd = uSky.yz; float a = cl(p), b = cl(p + sd * .085), k = smoothstep(.60 - uCl * .16, .92 - uCl * .14, a) * uCl * smoothstep(.0, .10, d.y) ; float rim = clamp((a - b) * 4.5 + .55, 0., 1.3); vec3 am = airL(normalize(d + vec3(0., .5, 0.)), 5.) * 1.0, lt = (uSunC * .16 + airL(normalize(vec3(uSky.y, .03, uSky.z)), 1.) * .30) * (rim * (1. + 1.6 * pow(max(cs, 0.), 6.))); c = mix(c, am * .85 + lt, k * .8); }
      gl_FragColor = vec4(c, 1.); }` })
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = 50; q.onBeforeRender = (_r, _s, cam) => { const c = cam as THREE.PerspectiveCamera; m.uniforms.uInv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); m.uniforms.uPx.value = (Math.tan((c.fov * Math.PI) / 360) * 2) / 900; m.uniformsNeedUpdate = true }; return q
}
