import { useEffect, useRef, useState } from 'react'
import { LAST, Show } from './world/show'
import { calm, world, type Place } from './world/store'
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** True when solid page sections cover the whole window, so there is nothing to draw. */
const covered = () => { const r = [...document.querySelectorAll('[data-cover]')].map(e => e.getBoundingClientRect()).filter(q => q.left <= 1 && q.right >= innerWidth - 18).sort((a, b) => a.top - b.top); let y = 0; for (const q of r) if (q.top <= y + 1) y = Math.max(y, q.bottom); return y >= innerHeight }
/** The one 3D canvas behind every page. Pages only say what to look at; this draws it and lets you look around. When it cannot run well here it calls quit, and still pictures take over for that many days. */
export default function World({ quit }: { quit: (days?: number) => void }) {
  const box = useRef<HTMLDivElement>(null), [turn, again] = useState(0)
  useEffect(() => {
    const el = box.current!, weak = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4, fail = (e: unknown) => { console.error(e); quit() }; let show: Show
    try { show = new Show(weak) } catch (e) { world.broken = true; fail(e); return }
    const eng = show.eng, cv = eng.r.domElement; el.appendChild(cv); Object.assign(cv.style, { width: '100%', height: '100%', display: 'block' })
    /** the sharpest this window is ever drawn: up to 2 dots per pixel, less on very large windows */
    const most = () => Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt((weak ? 1.9e6 : 4.4e6) / Math.max(1, el.clientWidth * el.clientHeight))))
    let dpr = most(), pick = dpr, W = 1, H = 1, dead = false, raf = 0, redraw = () => {}; const size = () => { W = el.clientWidth; H = el.clientHeight; if (W && H) { dpr = (window as any).__dpr ?? Math.min(pick, most()); eng.size(W, H, dpr) } }; size(); const ro = new ResizeObserver(() => { size(); redraw() }); ro.observe(el)
    const look = { az: 0, el: 0, va: 0, ve: 0 }; let down = false, touch = false, lx = 0, ly = 0
    let t = 0, last = performance.now(), since = 99, five = 0, vel = 0, pp = 0, still = 0, slow = 0, n = 0, bad = 0, crawl = 0, was = 0, had = 1, settled = false, f = 0, hid = false, snap = true, dt = 1, cut = 0, veil = 0, cur: { scene: string; place: Place; rise: number } = { scene: world.scene, place: world.place, rise: world.rise }
    let camp = { party: world.party, go: 0 }; const none = { adults: 0, kids: 0, rig: 0, tents: 0, dog: false }
    const frame = (p: number, place: Place, now = 0, rest = false) => { if (cut !== 1) camp = { party: world.party, go: world.go }; const go = camp.go && now ? Math.max(0.001, (now - camp.go) / 1000) : 0; show.pose({ p, place, t, dt, W, H, az: look.az, el: look.el, since, shock: calm ? -1 : place === 'camp' ? (go ? go - 6 : -1) : five ? five - 2.2 : -1, go: calm && go ? 3 : go, party: place === 'camp' ? camp.party ?? none : null, vel: calm ? 0 : Math.max(0, vel - 0.12) * 0.55, snap, calm, foot: world.foot, top: world.top, rise: cur.rise }); show.draw({ fade: veil * veil * (3 - 2 * veil), rest }) }
    ;(async () => {
      const nap = () => new Promise(r => setTimeout(r, 0)), say = (k: number) => { world.pct = Math.round(k); world.emit() }
      await [...document.fonts].filter(f => f.family.includes('Big Shoulders')).pop()?.load().catch(() => {}); /* the name on the ship is painted with it. The last one listed is the small one, see index.css */ await show.load(k => say(k * 100)); let k = 0
      // everything is here now. When building it takes longer than this, the device is too weak for it.
      const from = performance.now(); let idle = 0; const late = () => { const ms = performance.now() - from; if (!dead && (ms - idle > 15000 || ms > 35000)) { dead = true; quit(30) } return dead }
      for (const _ of show.build()) { if (late()) return; say(70 + Math.min(12, ++k * 2)); await nap() }
      // preparing the shaders does not hold up the page, so that time counts less. Where it takes long, the pictures come first.
      size(); if (!eng.quick && world.view === 'wait') { world.view = 'still'; world.emit() } const at = performance.now(); await eng.warm().catch(() => {}); idle = performance.now() - at
      // draw every view once while loading, so nothing stutters later
      const all: [number, Place][] = [...Array.from({ length: LAST + 1 }, (_, i) => [i, 'story'] as [number, Place]), [0, 'camp'], [0, 'plan']]; for (const [i, [p, place]] of all.entries()) { if (late()) return; frame(p, place); say(84 + i * 1.8); await nap() }
      if (late()) return
      // time a few finished pictures, waiting for each one, and pick the resolution from that
      { const gl = eng.r.getContext(), px = new Uint8Array(4), cost = (p: number, place: Place) => { const a = performance.now(); frame(p, place); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a }, wait = () => { const a = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a }, ok = weak ? 17 : 13; pick = most(); size(); let worst = 0; for (const p of [0, 4.6]) { cost(p, 'story'); worst = Math.max(worst, Math.min(cost(p, 'story'), cost(p, 'story')) - Math.min(wait(), wait())); await nap() } if (dead) return; if (worst > ok) { const want = dpr * Math.sqrt(ok / worst), low = Math.min(dpr, weak ? 1.3 : 1); if (want < low * 0.8) eng.smooth(0); pick = Math.max(low * (want < low * 0.6 ? 0.85 : 1), want); size()
        // still under 20 pictures a second at its lowest: not worth it here
        if (want < low * 0.6) { let ms = 0; for (const p of [2, 4.6]) { cost(p, 'story'); ms = Math.max(ms, Math.min(cost(p, 'story'), cost(p, 'story')) - Math.min(wait(), wait())); await nap() } if (dead) return; if (ms > 50) { dead = true; quit(30); return } } } }
      since = world.view === 'wait' && world.scene === 'home' && world.tp < 0.2 && !calm ? 0 : 99; cur = { scene: world.scene, place: world.place, rise: world.rise }; world.p = pp = world.tp; snap = true; world.pct = 100; world.view = '3d'; last = performance.now(); frame(world.p, cur.place); world.emit(); redraw = () => { if (!dead) frame(world.p, cur.place, last) }; raf = requestAnimationFrame(loop)
    })().catch(fail)
    const free = (x: EventTarget | null) => !(x as HTMLElement)?.closest?.('a,button,input,select,textarea,label,[data-cover],[data-solid]')
    const pd = (e: PointerEvent) => { if (free(e.target) && e.button === 0) { down = true; touch = e.pointerType !== 'mouse'; lx = e.clientX; ly = e.clientY; if (!touch) document.body.style.userSelect = 'none' } }
    const pm = (e: PointerEvent) => { if (!down) return; look.va -= (e.clientX - lx) * 0.0010; if (!touch) look.ve += (e.clientY - ly) * 0.0006; lx = e.clientX; ly = e.clientY }, pu = () => { down = false; document.body.style.userSelect = '' }
    const kd = (e: KeyboardEvent) => { if (!free(e.target)) return; if (e.key === 'ArrowLeft') look.va += 0.02; if (e.key === 'ArrowRight') look.va -= 0.02 }
    addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('keydown', kd)
    function loop(now: number) {
      raf = requestAnimationFrame(loop); const gap = Math.min(0.25, (now - last) / 1000); dt = clamp(gap, 0, 0.05); last = now; if (document.hidden || !W || (window as any).__show?.hold) return
      if (++f % 10 === 0) hid = covered(); if (hid && cur.scene === world.scene) { world.p = pp = world.tp; snap = true; return }
      // only when it stays under 24 frames a second: try a lower resolution once, and put it back if that did not help. Phones hold pages to 30 a second to save power, and that is not a reason to lower anything.
      slow += gap; if (++n === 60) { const avg = slow / n; slow = n = 0; crawl = avg > 0.055 ? crawl + 1 : 0; if (crawl > 2 && (settled || dpr <= 0.85)) { cancelAnimationFrame(raf); quit(1); return } if (was) { if (avg > was * 0.88) { pick = had; size(); settled = true } was = 0; bad = 0 } else if (!settled && avg > 0.042) { if (++bad > 1 && dpr > 0.85) { was = avg; had = pick; pick = Math.max(0.85, dpr * 0.78); eng.smooth(0); size() } } else bad = 0 }
      if (!calm) t += dt; since += dt
      // another page: fade out, change the view, fade in
      if (cut !== 1 && cur.scene !== world.scene) cut = 1
      if (cut === 1) { veil = calm ? 1 : Math.min(1, veil + dt / 0.22); if (veil >= 1) { cur = { scene: world.scene, place: world.place, rise: world.rise }; world.p = pp = world.tp; look.az = look.el = look.va = look.ve = 0; vel = five = 0; snap = true; cut = 2 } } else if (cut === 2) { veil = calm ? 0 : Math.max(0, veil - dt / 0.55); if (!veil) cut = 0 }
      if (cut !== 1) { world.p += (world.tp - world.p) * (calm ? 1 : 1 - Math.exp(-dt * (weak ? 11 : 8))); if (Math.abs(world.tp - world.p) < 0.0004) world.p = world.tp }
      const v = Math.abs(world.p - pp) / Math.max(dt, 0.001); pp = world.p; vel += (Math.min(1, v) - vel) * 0.14; still = v < 0.02 ? still + dt : 0; five = cur.place === 'story' && Math.abs(world.p - 5) < 0.3 ? five + dt : 0
      look.az += look.va; look.el += look.ve; look.va *= 0.88; look.ve *= 0.88; const near = cur.place === 'story' && [0, 1, 3, 4].includes(Math.round(world.p)), lim = near ? (Math.round(world.p) ? 0.75 : 0.45) : 0.8; look.az = clamp(look.az, -lim, lim); look.el = clamp(look.el, near ? -0.1 : -0.4, near ? 0.3 : 0.8); if (v > 0.05) { look.az *= 0.93; look.el *= 0.93 }
      frame(world.p, cur.place, now, still > 0.6 && !down && Math.abs(look.va) + Math.abs(look.ve) < 0.0004); snap = false
    }
    // phones take the graphics chip away from a page that was in the background for long
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); cv.style.visibility = 'hidden'; world.view = 'still'; world.emit() }, back = () => { if (!dead) again(x => x + 1) }; cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', back)
    ;(window as any).__show = { show, world, stats: () => ({ calls: eng.info[0], triangles: eng.info[1], dpr, samples: eng.samples }), at: (p: number, o: Partial<{ since: number; go: number; t: number }> = {}) => { since = o.since ?? 99; t = o.t ?? 3; snap = true; dt = 9; veil = 0; five = Math.round(p) === 5 ? 2.0 : 0; const now = performance.now(); cur = { scene: world.scene, place: world.place, rise: world.rise }; if (o.go) world.go = now - o.go * 1000; frame(p, world.place, now) } }
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); removeEventListener('keydown', kd); cv.removeEventListener('webglcontextlost', lost); cv.removeEventListener('webglcontextrestored', back); eng.dispose(); cv.remove(); if (world.view === '3d') world.view = 'still'; world.pct = 0; world.emit() }
  }, [turn])
  return <div ref={box} className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" />
}
