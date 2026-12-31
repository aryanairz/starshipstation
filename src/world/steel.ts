import * as THREE from 'three'
import { lit } from './gl'
/** Shared by the hull and the flaps: how a black heat tile looks, and how a sheet of welded steel looks. */
const LOOK = /* glsl */`
varying vec3 vP; varying vec4 vQ; varying vec3 vNo, vTx, vTy;
uniform float uFrost; uniform vec4 uPane;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec4 hexG(vec2 p) { const vec2 s = vec2(1., 1.7320508); vec4 c = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5, h = vec4(p - c.xy * s, p - (c.zw + .5) * s); return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy * s) : vec4(h.zw, (c.zw + .5) * s); }
float hexD(vec2 p) { p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
struct Skin { vec3 c; float r, m; vec2 n; float ao; };
/** One heat tile. l: place inside the tile, id: which tile, pitch: size in metres, w: size of a pixel in metres. */
Skin tile(vec2 l, vec2 id, float pitch, float w) {
  Skin s; float d = .5 - hexD(l), px = w / pitch, near = smoothstep(.42, .10, px), gap = smoothstep(.030 + px * .7, .012, d), bev = smoothstep(.085, .02, d) * (1. - gap); vec2 r = h2(id + 3.7), g = normalize(l + 1e-4); float k = h1(id * 1.37 + 9.);
  vec2 e = abs(l.x) > abs(dot(abs(l), vec2(.5, .8660254))) - 1e-3 ? vec2(sign(l.x), 0.) : sign(l) * vec2(.5, .8660254);
  s.n = ((r - .5) * .030 + e * bev * .55 + (texture2D(uNoise, id * .37 + l * .35).rg - .5) * .05) * near;
  float dust = texture2D(uNoise, id * .013 + .2).b; s.c = mix(vec3(.0125, .0135, .0155), vec3(.024, .025, .027), k * .7 + dust * .5) * (1. - gap * .75 * near); s.c = mix(s.c, vec3(.075, .073, .070), step(.991, k) * .5); s.r = mix(.30, .46, r.x * .6 + dust * .5) + gap * .3 * near + (1. - near) * .06; s.m = 0.; s.ao = 1. - gap * .7 * near; return s;
}
/** A band of steel. p: metres around, metres up. */
Skin plate(vec2 p, float w, float ring, float shine) {
  Skin s; float n = floor(p.y / ring), y = p.y - n * ring, k = h1(vec2(n, 4.)), near = smoothstep(.09, .02, w), far = smoothstep(.6, .15, w);
  // each ring was rolled and welded on its own, so each one is dented a little differently
  vec2 o = vec2(k * 7.3, n * .37); vec4 a = texture2D(uNoise, p * vec2(.045, .10) + o), b = texture2D(uNoise, p * vec2(.16, .21) + o.yx), c = texture2D(uNoise, p * vec2(.9, .7));
  s.n = (a.rg - .5) * .050 * shine + (b.rg - .5) * .034 * shine + (c.rg - .5) * .010 * near;
  float e = min(y, ring - y), sg = y < ring * .5 ? 1. : -1., pucker = exp(-e * e * 70.) * sg; s.n.y -= pucker * .036 * (.6 + b.b); s.n.x += (b.a - .5) * exp(-e * 9.) * .05;
  float bead = smoothstep(.016 + w * .6, .0, e), heat = smoothstep(.085, .02, e); s.n.y += sg * bead * .35 * near;
  // the upright seam in every ring, at a different place each time
  float sx = p.x - (h1(vec2(n, 11.)) - .5) * 26., vb = smoothstep(.014 + w * .6, .0, abs(sx)); s.n.x += sign(sx) * vb * .25 * near; heat = max(heat, smoothstep(.07, .015, abs(sx)) * .8);
  // rows of small spot welds holding the stiffeners inside
  vec2 q = vec2(p.x / .44, 0.); float fx = abs(fract(q.x) - .5) * .44, rows = min(abs(e - .15), min(abs(e - .24), abs(e - .33))), dots = smoothstep(.013 + w * .5, .004, length(vec2(fx, rows))) * near, line = smoothstep(.02 + w, .0, fx) * far; s.n.x += (fract(q.x) - .5) * line * .05; 
  float grime = smoothstep(.42, .78, b.b * .6 + c.a * .45), streak = texture2D(uNoise, p * vec2(.55, .035)).b;
  s.c = mix(vec3(.610, .598, .580), vec3(.560, .552, .545), k); s.c *= 1. - heat * vec3(.10, .15, .20) * (.6 + .5 * far); s.c *= 1. - bead * .22 * far - dots * .30; s.c *= .90 + .16 * streak; s.c = mix(s.c, s.c * vec3(.80, .77, .72), grime * .26);
  s.r = mix(.205, .295, k) + (c.b - .5) * .08 * far + grime * .07 + heat * .05 + dots * .1 + (1. - near) * .015; s.m = 1.; s.ao = 1. - bead * .2 * far; return s;
}
`
const VH = 'attribute vec4 aQ; varying vec3 vP; varying vec4 vQ; varying vec3 vNo, vTx, vTy;', V = 'vP = position; vQ = aQ; vNo = normal;', AROUND = 'vec3 ta = normalize(vec3(normal.z + 1e-5, 0., -normal.x)); vTx = normalMatrix * ta; vTy = normalMatrix * cross(normal, ta);', FLAT = 'vTx = normalMatrix * vec3(1., 0., 0.); vTy = normalMatrix * vec3(0., 1., 0.);', TILT = 'normal = normalize(normal + normalize(vTx) * K.n.x + normalize(vTy) * K.n.y);'
/** Reflections the sky cannot give: the glowing name on both sides of the ship, and the fire below it. */
const LOCAL = /* glsl */`
{ vec3 R = toWorld(reflect(-geometryViewDir, geometryNormal)), W = vW; float ro = material.roughness;
  if (uPane.w > 0.) { float z = uPane.x - W.z, t = z / (abs(R.z) < 1e-4 ? 1e-4 : R.z); if (t > 0.) { vec2 h = W.xy + R.xy * t; float s = .35 + t * ro * .85; float k = smoothstep(-s, s, abs(h.x - uPane.y) - 8.) * smoothstep(s, -s, abs(h.x - uPane.y) - uPane.z) * smoothstep(-s, s, h.y - 1.) * smoothstep(s, -s, h.y - 46.); radiance += vec3(1., .985, .95) * uPane.w * k; } }
  vec3 f = uFp - W; float d = length(f), a = max(0., dot(R, f / d)), p = 2. / max(.02, ro * ro * ro * ro) ; radiance += uFc * pow(a, min(p, 90.)) * .5 / (1. + d * d * .0006); irradiance += uFc * max(0., dot(toWorld(geometryNormal), f / d)) / (1. + d * d * .0009) * PI; }
`
export const pane = { value: new THREE.Vector4(0, 0, 0, 0) }, frost = { value: 0 }
const HEADW = LOOK + 'varying vec3 vW;\n', VW = 'varying vec3 vW;', VWS = 'vW = (modelMatrix * vec4(transformed, 1.)).xyz;'
/** The hull: steel on one side, black tiles on the other, meeting along a ragged honeycomb edge. */
export function hull(o: { tiles: boolean; ring?: number; band?: number[]; top?: number; paint?: THREE.Texture | null }) {
  const u = { uFrost: frost, uPane: pane, uPaint: { value: o.paint ?? null } }
  return lit(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 1 }), {
    u, vertHead: VH + VW, vert: V + AROUND + VWS, head: HEADW + `Skin K; uniform sampler2D uPaint;
    float edge(float y) { float a = 1.33 - .27 * smoothstep(17., 11.5, y) - .31 * smoothstep(32., 38.5, y); return y > 41. ? a * sqrt(max(0., 1. - pow((y - 41.) / 7.2, 2.))) : a; }
    Skin skin() {
      float th = atan(vP.x, vP.z), y = vP.y, r = vQ.z, w = max(length(dFdx(vP)), length(dFdy(vP))); Skin s = plate(vec2(th * mix(r, 4.5, .0), vQ.y), w, ${(o.ring ?? 1.83).toFixed(2)}, 1.);
      ${(o.band ?? []).map(b => `{ float q = smoothstep(.62, .56, abs(vQ.y - ${b.toFixed(1)})); float f = fract(th * r / .21) - .5; s.n.x += sign(f) * smoothstep(.10, .30, abs(f)) * smoothstep(.5, .36, abs(f)) * q * .55 * smoothstep(.16, .04, w); s.c *= 1. - q * smoothstep(.30, .5, abs(f)) * .45; s.r += q * .04; }`).join('\n')}
      ${o.tiles ? `
      float N = r > 2.9 ? 96. : r > 1.35 ? 48. : 24., k = N / 6.2831853, sl = sqrt(max(0., 1. - vNo.y * vNo.y)); vec4 h = hexG(vec2(th, vQ.w) * k); float ct = h.z / k, cy = y + (h.w / k - vQ.w) * r * sl, on = step(edge(cy) + (h1(h.zw + 31.) - .5) * .030, abs(ct));
      if (r < .62) { s = tile(vec2(0.), vec2(5.), 1., w); } else if (on > .5) { s = tile(h.xy, h.zw + N, r / k, w); float j = min(abs(r - 2.9), abs(r - 1.35)); s.c *= smoothstep(.0, .02, j); }` : ''}
      float fz = uFrost * smoothstep(.36, .60, texture2D(uNoise, vec2(th * .32, y * .035)).b * .5 + texture2D(uNoise, vec2(th * 1.7, y * .21)).a * .35 + .18 * uFrost + .12 * step(.5, s.m)) * smoothstep(.0, 1.5, y - 3.) * smoothstep(1.5, 0., y - ${(o.top ?? 32).toFixed(1)}); s.c = mix(s.c, vec3(.78, .82, .86), fz * .9); s.r = mix(s.r, .82, fz); s.m *= 1. - fz * .94; s.n *= 1. - fz * .5;
      return s;
    }`,
    color: 'K = skin(); diffuseColor.rgb = K.c;' + (o.paint ? 'if (K.m > .5) { vec2 pu = vec2((vP.y - 9.6) / 18.8, (atan(vP.x, vP.z) * 4.5 - 1.76) / 1.43 + .5); if (pu.x > 0. && pu.x < 1. && pu.y > 0. && pu.y < 1.) { float a = texture2D(uPaint, vec2(pu.x, 1. - pu.y)).r * .94; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .020, .024), a); K.r = mix(K.r, .5, a); K.m *= 1. - a; } }' : ''),
    rough: 'roughnessFactor = K.r; metalnessFactor = K.m;', normal: TILT, light: LOCAL, end: 'outgoingLight *= mix(1., K.ao, .8) * vQ.x;',
  })
}
/** Flaps: tiles on the side that faces the heat, bare steel panels on the other. */
export function flapSkin() {
  return lit(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 1 }), {
    u: { uFrost: frost, uPane: pane }, vertHead: VH + VW, vert: V + FLAT + VWS, head: HEADW + `Skin K; Skin skin() { float w = max(length(dFdx(vP)), length(dFdy(vP))); if (vNo.z < .35) { vec4 h = hexG((vNo.z < -.6 ? vP.xy : vec2(vP.x + vP.z, vP.y)) / .2945); return tile(h.xy, h.zw + 50., .2945, w); } Skin s = plate(vP.yx * vec2(1., 1.) + vec2(3., .55), w, 1.18, .8); float f = abs(fract(vP.y / 1.62) - .5) * 1.62; s.c *= 1. - smoothstep(.012 + w * .6, 0., f) * .4; s.r += .03; return s; }`,
    color: 'K = skin(); diffuseColor.rgb = K.c;', rough: 'roughnessFactor = K.r; metalnessFactor = K.m;', normal: TILT, light: LOCAL, end: 'outgoingLight *= mix(1., K.ao, .8) * vQ.x;',
  })
}
/** Plain metal parts: pipes, hinges, nozzles. */
export const metal = (c: number, r: number, m = 1, side: THREE.Side = THREE.FrontSide) => lit(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, side }), { u: { uPane: pane, uFrost: frost }, vertHead: VW, vert: VWS, head: 'uniform vec4 uPane; varying vec3 vW;', light: LOCAL })
