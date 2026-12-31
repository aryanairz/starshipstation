import * as THREE from 'three'
import { air, type Air } from './atmos'
import { makeBirds } from './birds'
import { LIGHT, makeCamp, STORY, type Party } from './camp'
import { Engine, REFLECT, type Shot } from './engine'
import { CAMP, FLATS, makeFlats } from './flats'
import { ambient, noiseTile, setAir, setSun, U } from './gl'
import { makeLetters } from './letters'
import { FIRE, makeVolume, noiseBlock } from './plume'
import { burn, makeShip, type Ship } from './ship'
import { CLOUD, makeSky } from './sky'
import { formSide, heroSpot } from './spot'
import { BASE, makeStack, SHIP_Y } from './stack'
import { frost, pane } from './steel'
import type { Place } from './store'
export const LAST = 6, GROUND = 1.1
/** The second stop, in metres from the ship: how close the camera passes on its way up, and how far back it then stands, so the tower and the whole rocket fit. */
const PASS = { wide: 37, tall: 53 }, STAND = { wide: 139, tall: 146 }
const { sin, cos, exp, max, min, PI } = Math, clamp = (x: number, a = 0, b = 1) => max(a, min(b, x)), sm = (x: number, a: number, b: number) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q) }, mix = (a: number, b: number, t: number) => a + (b - a) * t, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** Reads a list with one value per moment, easing in and out of each. */
const key = (a: number[], p: number) => { const i = min(a.length - 2, Math.floor(p)), f = p - i; return mix(a[i], a[i + 1], f * f * (3 - 2 * f)) }
type Cam = { P: THREE.Vector3; Q: THREE.Vector3; fov: number; near: number; sx: number; sy: number }
export type Look = { p: number; place: Place; t: number; dt: number; W: number; H: number; az: number; el: number; since: number; shock: number; go: number; party: Party | null; vel: number; snap?: boolean; calm?: boolean; foot?: number; top?: number; /** lifts the picture, as a share of the height, on pages where only the top of it shows */ rise?: number }
export class Show {
  eng: Engine; ship!: Ship; st!: ReturnType<typeof makeStack>; sky!: THREE.Mesh; flats!: THREE.Mesh; name!: ReturnType<typeof makeLetters>; camp!: Awaited<ReturnType<typeof makeCamp>>; birds!: ReturnType<typeof makeBirds>; mirrorFlame!: THREE.Mesh; opts: Shot = {}; private airData!: Air; private was: Party | null = null; launchAlt = 0
  constructor(public weak: boolean) { this.eng = new Engine(weak) }
  async load(on: (k: number) => void) { const g = air(); let s = g.next(); while (!s.done) { on(0.5 * (s.value as number)); await new Promise(r => setTimeout(r, 0)); s = g.next() } this.airData = s.value; setAir(this.airData); U.uNoise.value = noiseTile(); on(0.55); this.camp = await makeCamp(this.weak); on(0.7) }
  /** The rest of the world, in small steps so the loading screen can keep moving. */
  *build() {
    const e = this.eng, both = (o: THREE.Object3D) => { o.traverse(x => x.layers.enable(REFLECT)); return o }
    FIRE.uN3.value = noiseBlock(e.r) as THREE.Data3DTexture; e.volK = this.weak ? 3 : 2; e.volMat = makeVolume(this.weak ? 26 : 42); yield; this.ship = makeShip(paint(), this.weak); yield; this.st = makeStack(this.weak); yield; this.name = makeLetters(); yield
    this.sky = makeSky(); this.flats = makeFlats(); this.birds = makeBirds(this.weak ? 14 : 26)
    { const m = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true).rotateX(PI).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uPow: FIRE.uPow }, vertexShader: 'varying float vY; varying vec3 vN, vV; void main() { vY = -position.y; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vY; varying vec3 vN, vV; uniform float uPow; void main() { float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(mix(vec3(1., .74, .5), vec3(1., .40, .12), vY) * exp(-vY * 2.4) * f * 16. * uPow, 1.); }' })); m.layers.set(REFLECT); m.frustumCulled = false; this.mirrorFlame = m }
    this.birds.mesh.position.z = CAMP; e.scene.add(both(this.ship.root), both(this.st.root), both(this.sky), this.flats, both(this.name.root), both(this.camp.root), both(this.birds.mesh), this.mirrorFlame); yield
  }
  /** Camera for each moment of the home page. */
  private shot(i: number, o: Look): Cam {
    const wide = o.W / o.H > 1.05, a = o.W / o.H, fit = wide ? clamp(1.39 / a, 0.72, 1.15) : 1; const orb = (az: number, el: number, d: number, ty: number, fov: number, near: number, sx: number, sy: number, lim = 1): Cam => { const A = az + o.az * lim, E = clamp(el + o.el * lim, -0.5, 1.2), Q = V(0, ty, 0); return { P: V(sin(A) * cos(E) * d, ty + sin(E) * d, cos(A) * cos(E) * d), Q, fov, near, sx, sy } }
    const camp = (x: number, y: number, back: number, fov: number, up: number, near: number, sx: number, sy: number): Cam => { const P = V(x + o.az * back * 0.10, y + max(-1.4, o.el * back * 0.05), CAMP + back); return { P, Q: V(x * 0.4, P.y + Math.tan((up * PI) / 180) * 6400, P.z - 6400), fov, near, sx, sy } }
    switch (i) {
      case 1: { const c = wide ? orb(0.66, 0.17, 38, SHIP_Y + 36.5, 34, 1.2, 0.17, 0) : orb(0.56, 0.18, 54, SHIP_Y + 35, 40, 1.2, 0.02, 0.15), k = STAND[wide ? 'wide' : 'tall'] / Math.hypot(c.P.x, c.P.z); c.P.x *= k; c.P.z *= k; return c }
      case 2: return wide ? camp(1.4, 3.3, 236, 6.3 * fit, 0.62, 8, 0.15, 0) : camp(0.6, 3.3, 210, 7.6, 0.8, 8, 0, 0.08)
      case 3: return wide ? orb(0.42, -0.028, 292, 66, 35, 2, 0.17, -0.01, 0.7) : orb(0.40, -0.03, 360, 62, 38, 2, 0.02, 0.13, 0.7)
      case 4: { const c = orb(0.34, -0.12, wide ? 132 : 176, 30, 46, 1, wide ? 0.17 : 0.0, wide ? 0 : 0.12, 0.5); c.P.y = 4 + max(0, o.el * 20); return c }
      case 5: { const f = mix(1, fit, 0.35); return wide ? camp(1.4, 5.4, 172, 10.2 * f, 4.8 * f - 1.8, 6, 0.15, 0) : camp(0.6, 5, 172, 13.5, 3.9, 6, 0, 0.17) }
      default: return wide ? camp(0.2, 3.0, 56, 19 * fit, 1.7, 3, 0.17, -0.125) : camp(-0.4, 3.0, 58, 21, 1.6, 3, 0, 0.285)
    }
  }
  private hero(o: Look, push: number): Cam & { px: number; py: number } { const s = heroSpot(o.W, o.H, o.foot, o.top), D = 230, y = 2.4, fov = (2 * Math.atan(o.H / 2 / s.k / D) * 180) / PI; return { P: V(o.az * 26, y + max(-1.2, o.el * 14), D * (1 - push * 0.0)), Q: V(0, y, 0), fov, near: 2, sx: 0, sy: 0, px: s.x / o.W - 0.5, py: 0.5 - (s.ground - y * s.k) / o.H } }
  pose(o: Look) {
    const { eng: e } = this, cam = e.cam, { p, t } = o, story = o.place === 'story'; let c: Cam, sun: number, saz = 2.3, lift = SHIP_Y - GROUND, letters = 0, pad = true, camp = false, veil = 0, warm = 0, shipY = SHIP_Y
    const S: Shot = { expo: 0.9, ao: 1, aoR: 1.6, glow: 0.11, mirror: true, blur: 0, focus: 100 }; let tau = -1, alt = 0, pow = 0, cloud = [1, 1, 0, 0], age = 0, len = 190, vent = 0, fr = 0, open = 0, flash = 0, star = 0, cl = 0.55, wob = o.calm ? 0 : 1
    if (story) {
      sun = key([1.5, 2.2, 3.0, 0.8, -2.2, -3.4, -9], p); letters = 1 - sm(p, 0.30, 0.48); pad = p > 0.5; camp = p > 1.15 && p < 2.95 || p > 4.12; veil = exp(-(((p - 0.5) / 0.055) ** 2)) * 0.9; warm = 1.6 * sm(p, 5.15, 5.9) + 0.4 * sm(p, 4.5, 5) * (1 - sm(p, 5.15, 5.9)); star = sm(p, 5.35, 6); cl = mix(0.55, 0.32, star)
      const i = min(LAST - 1, Math.floor(p)), f = p - i, E = f * f * (3 - 2 * f)
      if (i === 0) { // from the name, in towards the ship, up its side, and back until the whole pad is in view
        const h = this.hero(o, 0), b = this.shot(1, o); const u = E, a0 = Math.atan2(h.P.x, h.P.z), a1 = Math.atan2(b.P.x, b.P.z), d = exp(mix(mix(Math.log(230), Math.log(PASS[o.W / o.H > 1.05 ? 'wide' : 'tall']), sm(p, 0, 1)), Math.log(Math.hypot(b.P.x, b.P.z)), sm(p, 0.68, 1))), A = mix(a0, a1, u), up = p < 0.5 ? 0 : lift, ty = mix(h.Q.y, b.Q.y - lift, sm(p, 0.02, 0.62)), py = mix(h.P.y, b.P.y - lift, u * u * 0.6 + u * 0.4) - 14 * sin(u * PI)
        c = { P: V(sin(A) * d, max(1.6, py) + up, cos(A) * d), Q: V(0, ty + up, 0), fov: mix(h.fov, b.fov, sm(p, 0.1, 1)), near: 1.5, sx: mix(h.px, b.sx, u), sy: mix(h.py, b.sy, sm(p, 0, 0.5)) }; if (p < 0.5) shipY = GROUND
      } else { const a = this.shot(i, o), b = this.shot(i + 1, o), far = [1, 2, 4].includes(i); if (!far) c = { P: a.P.clone().lerp(b.P, E), Q: a.Q.clone().lerp(b.Q, E), fov: mix(a.fov, b.fov, E), near: min(a.near, b.near), sx: mix(a.sx, b.sx, E), sy: mix(a.sy, b.sy, E) }
        else { // the long way between the pad and the camp: equal steps feel like equal zooms
          const rev = i === 2, n = rev ? b : a, w = rev ? a : b, g = rev ? 1 - E : E, d0 = Math.hypot(n.P.x, n.P.z), d1 = Math.hypot(w.P.x, w.P.z), d = exp(mix(Math.log(d0), Math.log(d1), g)), r = (d - d0) / (d1 - d0), dir = (x: Cam) => x.P.clone().setY(0).normalize(), D = dir(n).lerp(dir(w), sm(g, 0, 0.75)).normalize(), hy = mix(n.P.y, w.P.y, r) + 46 * sin(PI * clamp(g)) ** 1.5 * (1 - r * 0.8), P = V(D.x * d, hy, D.z * d).lerp(w.P, sm(g, 0.86, 1)); const ang = (x: Cam) => Math.atan2(x.Q.y - x.P.y, Math.hypot(x.Q.x - x.P.x, x.Q.z - x.P.z)), aim = i === 4 ? mix(n.Q.y, this.launchAlt + 60, sm(p, 4, 4.3)) : n.Q.y, near = Math.atan2(aim - P.y, d), pit = mix(near, ang(w), sm(g, 0.55, 1)); c = { P, Q: V(P.x - D.x * 1000 * cos(pit), P.y + 1000 * sin(pit), P.z - D.z * 1000 * cos(pit)), fov: exp(mix(Math.log(n.fov), Math.log(w.fov), sm(g, 0.12, 1))), near: g > 0.93 ? w.near : 1.5, sx: mix(n.sx, w.sx, E === 0 ? (rev ? 1 : 0) : g), sy: mix(n.sy, w.sy, g) } } }
      // fuelling, engine start, climb
      fr = 0.15 + 0.75 * sm(p, 2.1, 3); vent = sm(p, 2.2, 2.8) * (1 - sm(p, 3.7, 4.0)); open = sm(p, 3.15, 3.7); pow = sm(p, 3.62, 3.86) * (1 - sm(p, 5.5, 5.72)); tau = p < 3.6 ? -1 : p < 4 ? (p - 3.6) * 5 : p < 5 ? 2 + (p - 4) ** 1.15 * 13 : 15 + (p - 5) * 60; const climb = max(0, tau - 2); alt = p < 5 ? 2.16 * climb * climb * sm(p, 4.0, 4.25) + climb * 4 : 417 + (p - 5) * 9000; if (p > 4.6 && p < 5.4) alt += o.foot === -1 ? 0 : 7 * (1 - exp(-max(0, o.shock) * 0.22)) * 10
      cloud = [mix(34, 82, sm(p, 3.6, 4)) + 215 * sm(p, 4, 5) + 120 * sm(p, 5, 5.6), mix(15, 30, sm(p, 3.6, 4)) + 46 * sm(p, 4.05, 4.9), sm(p, 3.64, 3.86) * (1 - sm(p, 5.35, 5.9)), 1 - sm(p, 4.05, 4.4)]; age = max(0, tau) * 0.8 + (p > 3.6 ? t * 0.35 : 0); len = mix(70, 235, sm(p, 4.02, 4.7)); flash = pow * sm(p, 4.45, 4.85) * 0.62
      S.aoR = p < 1.5 ? 1.5 : 1.2; S.blur = p < 1 ? 0.5 * sm(p, 0.6, 1) : 0.5 * (1 - sm(p, 1, 1.12)); S.focus = Math.hypot(c.P.x, c.P.z); S.mirror = !(p > 0.55 && p < 1.18) && !(p > 3.5 && p < 4.05); S.expo = key([0.9, 0.95, 1.05, 0.95, 0.84, 0.88, 0.98], p)
      const s = o.since; if (p < 0.6 && s < 4.2 && !o.calm) { // the ship comes down and lands as the I
        const q = clamp(s / 2.35), h = 118 * (1 - q) ** 2.1; shipY = (p < 0.5 ? GROUND : SHIP_Y) + h; pow = 0.85 * (1 - sm(s, 2.32, 2.5)); alt = 0; len = 46; cloud = [22 + 62 * sm(s, 0.9, 3.4), 5 + 7 * sm(s, 1, 2.4), 0.75 * sm(s, 0.9, 1.7) * (1 - sm(s, 2.4, 3.9)), 0]; age = s * 1.4 }
    } else if (o.place === 'camp') {
      const side = formSide(o.W), wide = side > 0 && o.W / o.H > 1.05, z = o.go > 0 ? sm(o.go, 0.2, 1.6) : 0, tight = clamp(0.6 / ((o.W - side) / o.H), 0.5, 1.15); sun = mix(3.2, -2.4, sm(o.go, 0, 2.2)); camp = true; warm = 0.18 + 0.6 * sm(sun, 1, -2); c = wide ? { P: V(1.4 + o.az * 10, 5.6 + max(-1.5, o.el * 5), CAMP + 112), Q: V(1.4, 5.6 + Math.tan((mix(0.6, 1.5, z) * PI) / 180) * 6400, CAMP - 6400), fov: mix(16.2, 14.4, z) * clamp(1.39 / (o.W / o.H), 0.8, 1.1), near: 5, sx: -0.256, sy: mix(-0.13, -0.15, z) } : { P: V(1 + o.az * 8, 5.4, CAMP + 120), Q: V(1, 5.4 + 0.0115 * 6400, CAMP - 6400), fov: mix(22, 20.5, z) * tight, near: 5, sx: -side / 2 / o.W, sy: 0.015 + 1.6 / (11 * tight) - 0.02 * z }
      if (o.go > 0) { const s = o.go - 0.5; pow = sm(s, 0, 0.4); const u = max(0, s - 0.8); alt = 10 * u * u; tau = s; cloud = [20 + 190 * sm(s, 0, 4), 12 + 46 * sm(s, 0, 3), sm(s, 0.05, 0.5), 0]; age = max(0, s) * 2; len = 40 + 180 * sm(s, 0.8, 2.4); flash = pow * 0.4 } fr = 0.6; vent = 0.7 * (1 - sm(o.go, 0.3, 0.8)); open = 1
    } else { sun = 9; saz = 2.6; camp = true; S.expo = 1.02; S.ao = 0; c = { P: V(-3.4 + o.az * 5, 2.3 + max(-1, o.el * 3), CAMP + 3.2), Q: V(-13.4, 1.55, CAMP - 26), fov: o.W / o.H > 1.05 ? 38 : 54, near: 0.6, sx: 0.0, sy: 0.04 }; fr = 0.2; S.blur = 0 }
    if (o.vel > 0.02 && !this.weak) S.smear = min(1, o.vel) * 0.35
    // the sound wave reaching the camp shakes the camera, bends the grass and lifts the birds
    const k = o.shock, gust = k > 0 ? sm(k, 0, 0.18) * exp(-k * 0.55) : 0; LIGHT.uGust.value = gust; FLATS.uPulse.value = gust; if (gust > 0.01 && !o.calm) { const a = gust * c.fov * 0.00075 * (c.P.z > 1000 ? 6400 : 100); c.Q.x += (sin(t * 47) + sin(t * 31.3 + 2)) * a; c.Q.y += (sin(t * 53 + 1) + sin(t * 38.7)) * a } this.birds.fly(k > 0 ? k - 0.1 : -1)
    // light
    const col = setSun(sun, saz); e.sun.color.setRGB(col.r, col.g, col.b); e.sun.visible = col.r + col.g + col.b > 0.002; const am = ambient(sun); S.veil = veil; S.veilC = [am[0] * 0.55, am[1] * 0.55, am[2] * 0.55]; CLOUD.uCl.value = cl; CLOUD.uStar.value = star; CLOUD.uWind.value = o.calm ? 0 : t * 0.0011; U.uT.value = t; const dusk = sm(sun, 4.5, -1.5); this.st.lamp.value = 0.15 + 0.85 * dusk; (this.ship.root.userData.glass as THREE.MeshBasicMaterial).color.setRGB(mix(0.03, 1.5, dusk), mix(0.035, 0.92, dusk), mix(0.04, 0.46, dusk))
    // what is on stage
    this.st.root.visible = pad; this.camp.root.visible = camp; this.name.root.visible = story && letters > 0.01; this.st.rocket.visible = true; this.st.rocket.position.y = BASE + alt; this.st.open(open); this.ship.root.position.set(0, story ? shipY + alt : SHIP_Y + alt, 0); if (story && p > 5.72) { this.ship.root.visible = this.st.rocket.visible = false } else this.ship.root.visible = true; FLATS.uLag.value = story && p < 0.5 ? 1 : 0; LIGHT.uWarm.value = warm; LIGHT.uFlash.value.set(1, 0.62, 0.34).multiplyScalar(flash * (1 + 0.12 * sin(t * 23) * wob)); this.launchAlt = alt;
    if (camp) { const want = o.place === 'plan' ? { adults: 0, kids: 0, rig: 0, tents: 0, dog: false } : o.party ?? STORY; if (JSON.stringify(want) !== JSON.stringify(this.was)) { this.was = { ...want }; this.camp.set(want) } this.camp.tick(o.snap ? 9 : o.dt); this.camp.px.value = e.h / 2 } this.st.px.value = e.h / 2
    // name
    const s = heroSpot(o.W, o.H, o.foot, o.top); this.name.use(s.tall); if (this.name.root.visible) { const on = (i: number) => { if (o.calm || o.since > 5) return 1; const d = 1.75 + 0.06 * Math.abs(i - 5.5) + (i % 3) * 0.05, q = o.since - d; return q < 0 ? 0 : q < 0.10 ? 0.8 : q < 0.16 ? 0.15 : q < 0.24 ? 0.9 : q < 0.28 ? 0.45 : 1 }; let sum = 0, n = 0; this.name.lights(0.62, i => { const v = on(i); sum += v; n++; return v }); const away = sm(p, 0.03, 0.46); this.name.kids().forEach((g, i, all) => { const u = g.userData; u.x ??= g.position.x; g.position.x = u.x + Math.sign(u.x) * away * (22 + (i / all.length) * 14) }); pane.value.set(-1.6, 0, s.tall ? 45 : 58, 0.42 * (sum / max(1, n)) * letters) } else pane.value.w = 0
    // rocket parts
    const b = story ? (o.calm ? 0 : sin(t * 0.55) * 0.18 * sm(p, 0.4, 0.9) * (1 - sm(p, 1.2, 1.8))) : 0; this.ship.fold(0.34 + b, 0.29 - b * 0.7); frost.value = fr; burn.value = story && p < 0.6 ? pow : pow
    const base = story && p < 0.6 ? shipY + 0.4 : BASE + alt - 1.2; U.uFp.value.set(0, base, 0); const flick = 1 + (o.calm ? 0 : 0.05 * sin(t * 41) + 0.04 * sin(t * 67 + 1)); FIRE.uPow.value = pow * flick; FIRE.uLen.value = len; FIRE.uCloud.value.set(cloud[0], cloud[1], cloud[2], cloud[3]); FIRE.uAge.value = age; FIRE.uVent.value.x = pad ? vent : 0; const fc = pow * flick * (story && p < 0.6 ? 5 : 11); U.uFc.value.set(1, 0.52, 0.22).multiplyScalar(fc); this.mirrorFlame.visible = pow > 0.01; this.mirrorFlame.position.set(0, base, 0); this.mirrorFlame.scale.set(11, len * 1.05, 11); S.vol = pow > 0.004 || cloud[2] > 0.004 || (pad && vent > 0.01)
    // camera
    cam.near = c.near; cam.far = 60000; cam.fov = c.fov; cam.position.copy(c.P); cam.up.set(0, 1, 0); cam.lookAt(c.Q); cam.setViewOffset(o.W, o.H, -c.sx * o.W, (c.sy + (o.rise ?? 0)) * o.H, o.W, o.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const at = camp && c.P.z > 1000 ? V(0, 1, CAMP - 2) : V(0, story && p < 0.5 ? 25 : pad ? 80 : shipY + 25, 0); e.aim(at, camp && c.P.z > 1000 ? 24 : story && p < 0.5 ? 40 : pad && p > 1.02 ? 95 : 34); if (story && p >= 0.5 && p <= 1.02) { at.y = SHIP_Y + 25; e.aim(at, 34) } FLATS.uRefl.value = e.refl.texture; FLATS.uRes.value.set(e.w, e.h); this.opts = S
  }
  draw(o: Shot = {}) { this.eng.render({ ...this.opts, ...o }) }
}
/** The name, painted up the steel side of the ship. */
function paint() { const c = document.createElement('canvas'); c.width = 2048; c.height = 156; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 156); g.fillStyle = '#fff'; g.font = '900 172px "Big Shoulders Variable", "Arial Narrow", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; const k = g as unknown as { letterSpacing: string }, name = 'STARSHIP STATION'; k.letterSpacing = Math.max(0, Math.floor((1990 - g.measureText(name).width) / name.length)) + 'px'; g.fillText(name, 1024, 84, 2010); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t }
