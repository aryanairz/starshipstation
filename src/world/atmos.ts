// The sky, worked out from how sunlight scatters in air, dust and ozone. It runs once while the page loads.
// The result is a small stack of pictures: the sky (and the ground under it) for a set of sun heights, sharp and in blurrier and blurrier versions for rougher surfaces.
export const SUNS = [35, 20, 12, 8, 5, 3, 1.5, 0, -1.5, -3, -4.5, -6, -8, -11], K = SUNS.length, AW = 24, AH = 48, ROUGH = [0, 0.2, 0.36, 0.56, 0.8, 1], L = ROUGH.length
const RG = 6360, RT = 6460, RS = [6.7e-3, 13.558e-3, 31e-3], MS_ = 3.996e-3 * 2.6, MA = 4.4e-4 * 2.6, OZ = [1.75e-3, 1.95e-3, 0.11e-3], HR = 8, HM = 1.1, GR = [0.30, 0.27, 0.22], D = Math.PI / 180
const TW = 64, TH = 32, tl = new Float32Array(TW * TH * 3), MN = 12, ms = new Float32Array(MN * MN * 3)
const oz = (h: number) => Math.max(0, 1 - Math.abs(h - 25) / 15)
/** Distance along a ray to the ground (if it hits) or to the top of the air. */
const reach = (r: number, mu: number, R: number) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + Math.sqrt(d) }
const ground = (r: number, mu: number) => { const d = r * r * (mu * mu - 1) + RG * RG; if (d < 0 || mu >= 0) return -1; const t = -r * mu - Math.sqrt(d); return t > 0 ? t : -1 }
const o3 = [0, 0, 0], t3 = [0, 0, 0], m3 = [0, 0, 0]
function look(tab: Float32Array, w: number, h: number, u: number, v: number, out: number[]) { const x = Math.min(w - 1.001, Math.max(0, u * (w - 1))), y = Math.min(h - 1.001, Math.max(0, v * (h - 1))), i = x | 0, j = y | 0, a = x - i, b = y - j, p = (j * w + i) * 3, q = p + w * 3; for (let c = 0; c < 3; c++) out[c] = (tab[p + c] * (1 - a) + tab[p + 3 + c] * a) * (1 - b) + (tab[q + c] * (1 - a) + tab[q + 3 + c] * a) * b }
const muU = (mu: number) => 0.5 + 0.5 * Math.sign(mu) * Math.sqrt(Math.abs(mu)), uMu = (u: number) => { const s = u * 2 - 1; return Math.sign(s) * s * s }
const sunT = (h: number, mu: number, out: number[]) => look(tl, TW, TH, muU(mu), Math.sqrt(Math.max(0, h) / (RT - RG)), out)
function tables() {
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const r = RG + (j / (TH - 1)) ** 2 * (RT - RG) + 0.001, mu = uMu(i / (TW - 1)), hit = ground(r, mu), p = (j * TW + i) * 3, d = reach(r, mu, RT), n = 40; let a = 0, b = 0, c = 0; for (let k = 0; k < n; k++) { const t = (k + 0.5) * d / n, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG; a += Math.exp(-h / HR); b += Math.exp(-h / HM); c += oz(h) } const s = d / n; for (let q = 0; q < 3; q++) tl[p + q] = hit > 0 ? 0 : Math.exp(-(RS[q] * a + (MS_ + MA) * b + OZ[q] * c) * s) }
  // light that has bounced around more than once
  const N = 36, dirs: number[][] = []; for (let i = 0; i < N; i++) { const z = 1 - (2 * i + 1) / N, f = i * 2.39996, s = Math.sqrt(1 - z * z); dirs.push([Math.cos(f) * s, z, Math.sin(f) * s]) }
  for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const h0 = (j / (MN - 1)) ** 2 * (RT - RG) * 0.98 + 0.01, r = RG + h0, sm = uMu(i / (MN - 1)), sx = Math.sqrt(Math.max(0, 1 - sm * sm)), L2 = [0, 0, 0], F = [0, 0, 0]
    for (const d of dirs) { const mu = d[1], g = ground(r, mu), tm = g > 0 ? g : reach(r, mu, RT), n = 12, T = [1, 1, 1]; for (let k = 0; k < n; k++) { const t = (k + 0.3) * tm / n, dt = tm / n, rr = Math.sqrt(r * r + t * t + 2 * r * mu * t), h = rr - RG, sc = (r * sm + t * (sx * d[0] + sm * mu)) / rr, eR = Math.exp(-h / HR), eM = Math.exp(-h / HM), eO = oz(h); sunT(h, sc, t3); for (let c = 0; c < 3; c++) { const sca = RS[c] * eR + MS_ * eM, ext = sca + MA * eM + OZ[c] * eO, st = Math.exp(-ext * dt), I = (1 - st) / Math.max(1e-9, ext); L2[c] += T[c] * sca * t3[c] * I / (4 * Math.PI) / N; F[c] += T[c] * sca * I / N; T[c] *= st } } if (g > 0) { const rr = RG, sc = (r * sm + g * (sx * d[0] + sm * mu)) / rr; if (sc > 0) { sunT(0, sc, t3); for (let c = 0; c < 3; c++) L2[c] += T[c] * t3[c] * sc * GR[c] / Math.PI / N } } }
    for (let c = 0; c < 3; c++) ms[(j * MN + i) * 3 + c] = L2[c] / (1 - Math.min(0.95, F[c])) }
}
function sky(dy: number, cosA: number, sunEl: number, out: number[]) { // one look at the sky; cosA is the cosine of the turn away from the sun
  const r = RG + 0.02, mu = Math.max(dy, 0.0008), sm = Math.sin(sunEl), sx = Math.cos(sunEl), dx = Math.sqrt(1 - mu * mu), cs = dx * sx * cosA + mu * sm, tm = reach(r, mu, RT), n = 30, pR = 3 / (16 * Math.PI) * (1 + cs * cs), g = 0.76, pM = 3 / (8 * Math.PI) * (1 - g * g) * (1 + cs * cs) / ((2 + g * g) * (1 + g * g - 2 * g * cs) ** 1.5), T = [1, 1, 1]; out[0] = out[1] = out[2] = 0; let last = 0
  for (let k = 0; k < n; k++) { const e = ((k + 1) / n) ** 2 * tm, t = last + (e - last) * 0.4, dt = e - last; last = e; const rr = Math.sqrt(r * r + t * t + 2 * r * mu * t), h = rr - RG, sc = (r * sm + t * cs) / rr, eR = Math.exp(-h / HR), eM = Math.exp(-h / HM), eO = oz(h); sunT(h, sc, t3); look(ms, MN, MN, muU(sc), Math.sqrt(Math.max(0, h) / (RT - RG)), m3)
    for (let c = 0; c < 3; c++) { const sR = RS[c] * eR, sM = MS_ * eM, ext = sR + sM + MA * eM + OZ[c] * eO, st = Math.exp(-ext * dt), S = (sR * pR + sM * pM) * t3[c] + (sR + sM) * m3[c]; out[c] += T[c] * S * (1 - st) / Math.max(1e-9, ext); T[c] *= st } }
}
const mend = (o: ArrayLike<number> & { [k: number]: number }, p = 0) => { const r = o[p], g = o[p + 1], b = o[p + 2]; o[p] = r * 0.98 + g * 0.04 + b * 0.035; o[p + 1] = g * 0.875 + b * 0.10; o[p + 2] = b * 0.88 + g * 0.05 }
export type Air = { data: Uint16Array; sun: number[][]; amb: number[][] }
const F = new Float32Array(1), I = new Int32Array(F.buffer), half = (v: number) => { F[0] = Math.min(65000, Math.max(0, v)); const x = I[0], e = ((x >> 23) & 255) - 112; return e <= 0 ? (e < -10 ? 0 : (((x & 0x7fffff) | 0x800000) >> (14 - e))) : (e << 10) | ((x >> 13) & 1023) }
const elOf = (j: number) => { const s = ((j + 0.5) / AH) * 2 - 1; return Math.sign(s) * s * s * 90 * D }
/** Yields now and then so the loading screen keeps moving. */
export function* air(): Generator<number, Air> {
  tables(); yield 0.1
  const all = new Float32Array(AW * AH * K * L * 3), sun: number[][] = [], amb: number[][] = [], row = AW * 3, sl = AW * AH * 3
  for (let k = 0; k < K; k++) {
    const se = SUNS[k] * D, S = all.subarray(k * sl, (k + 1) * sl), E = [0, 0, 0]; let wsum = 0
    for (let j = AH / 2; j < AH; j++) { const el = elOf(j), nx = elOf(Math.min(AH - 1, j + 0.5)) - elOf(j - 0.5); for (let i = 0; i < AW; i++) { sky(Math.sin(el), Math.cos((i + 0.5) / AW * Math.PI), se, o3); const p = j * row + i * 3, w = Math.sin(el) * Math.cos(el) * nx; wsum += w; mend(o3); for (let c = 0; c < 3; c++) { S[p + c] = o3[c]; E[c] += o3[c] * w } } }
    for (let c = 0; c < 3; c++) E[c] *= Math.PI / wsum
    sunT(0.02, Math.sin(Math.max(se, -0.2 * D)), t3); mend(t3); const fade = Math.max(0, Math.min(1, (SUNS[k] + 0.9) / 1.3)), hz = Math.max(0.02, Math.sin(Math.max(0, se))); const lit = [0, 1, 2].map(c => E[c] + t3[c] * hz * fade)
    // the camera opens up as it gets dark, but not all the way, so night still looks like night
    const key = 0.3 * lit[0] + 0.55 * lit[1] + 0.15 * lit[2], gain = 1.5 / Math.PI * Math.pow(key / Math.PI, -0.84) * Math.pow(Math.max(0.02, 1), 0), night = [0.010, 0.019, 0.034]
    for (let j = 0; j < AH; j++) for (let i = 0; i < AW; i++) { const p = j * row + i * 3; if (j >= AH / 2) { const up = Math.sin(elOf(j)); for (let c = 0; c < 3; c++) S[p + c] = S[p + c] * gain + night[c] * (1.25 - 0.5 * up) } }
    for (let j = 0; j < AH / 2; j++) { const m = AH - 1 - j, dn = -Math.sin(elOf(j)), fr = 0.02 + 0.98 * (1 - dn) ** 5; for (let i = 0; i < AW; i++) { const p = j * row + i * 3, q = m * row + i * 3; for (let c = 0; c < 3; c++) S[p + c] = (lit[c] * gain + night[c] * Math.PI) * GR[c] / Math.PI * 0.85 * (1 - fr * 0.7) + S[q + c] * fr * 0.7 } }
    sun.push([0, 1, 2].map(c => t3[c] * gain * fade)); amb.push([0, 1, 2].map(c => E[c] * gain + night[c] * Math.PI)); if (k % 3 === 2) yield 0.1 + 0.4 * (k / K)
  }
  // blurrier versions, for rough steel, cloth, grass and so on
  const get = (S: Float32Array, x: number, y: number, z: number, w: number, o: number[]) => { const el = Math.asin(Math.max(-1, Math.min(1, y))), v = (0.5 + 0.5 * Math.sign(el) * Math.sqrt(Math.abs(el) / (90 * D))) * AH - 0.5, u = Math.acos(Math.max(-1, Math.min(1, x / Math.max(1e-6, Math.hypot(x, z))))) / Math.PI * AW - 0.5, i = Math.max(0, Math.min(AW - 1.001, u)), j = Math.max(0, Math.min(AH - 1.001, v)), a = i | 0, b = j | 0, f = i - a, g = j - b, p = (b * AW + a) * 3, q = p + row; for (let c = 0; c < 3; c++) o[c] += w * ((S[p + c] * (1 - f) + S[p + 3 + c] * f) * (1 - g) + (S[q + c] * (1 - f) + S[q + 3 + c] * f) * g) }
  for (let l = 1; l < L; l++) {
    const dif = l === L - 1, n = dif ? 72 : 22 + l * 10, a2 = ROUGH[l] ** 4, H: number[][] = []
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, f = i * 2.39996; if (dif) { const s = Math.sqrt(u); H.push([Math.cos(f) * s, Math.sin(f) * s, Math.sqrt(1 - u), 1]) } else { const ct = Math.sqrt((1 - u) / (1 + (a2 - 1) * u)), st = Math.sqrt(1 - ct * ct), x = 2 * ct * st * Math.cos(f), y = 2 * ct * st * Math.sin(f), z = 2 * ct * ct - 1; if (z > 0) H.push([x, y, z, z]) } }
    for (let k = 0; k < K; k++) { const S = all.subarray(k * sl, (k + 1) * sl), O = all.subarray((l * K + k) * sl, (l * K + k + 1) * sl)
      for (let j = 0; j < AH; j++) { const el = elOf(j), ny = Math.sin(el), nr = Math.cos(el); for (let i = 0; i < AW; i++) { const az = (i + 0.5) / AW * Math.PI, nx = Math.cos(az) * nr, nz = Math.sin(az) * nr, tl_ = Math.hypot(nx, nz) || 1, tx = -nz / tl_, tz = nx / tl_, bx = ny * tz, by = nz * tx - nx * tz, bz = -ny * tx; m3[0] = m3[1] = m3[2] = 0; let W = 0; for (const h of H) { get(S, nx * h[2] + tx * h[0] + bx * h[1], ny * h[2] + by * h[1], nz * h[2] + tz * h[0] + bz * h[1], h[3], m3); W += h[3] } const p = j * row + i * 3; for (let c = 0; c < 3; c++) O[p + c] = m3[c] / W } } }
    yield 0.5 + 0.5 * (l / (L - 1))
  }
  const data = new Uint16Array(AW * AH * K * L * 4); for (let i = 0, n = AW * AH * K * L; i < n; i++) { data[i * 4] = half(all[i * 3]); data[i * 4 + 1] = half(all[i * 3 + 1]); data[i * 4 + 2] = half(all[i * 3 + 2]); data[i * 4 + 3] = 15360 }
  return { data, sun, amb }
}
