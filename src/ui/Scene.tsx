import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import { pic } from '../lib/file'
import { FLAT, SHIP, TOP } from '../lib/name'
import type { Page } from '../lib/router'
import { known, remember, slowNet, strong } from '../world/able'
import { formSide, heroSpot } from '../world/spot'
import { FORM, HERO, SPOT, SPOT_Y, TINY, WIDTH, type Shape } from '../world/still'
import { calm, world } from '../world/store'
import { cx } from './kit'
const LABEL = ['The name Starship Station in steel letters on wet sand, with a rocket standing in place of the I', 'A Starship rocket next to the launch tower, high above the coastal flats', 'Tents and people by the river, with the launch pad on the horizon', 'The rocket and launch tower on the coastal flats at sunset', 'The engines light and smoke spreads around the pad', 'The rocket climbs in the distance, seen from the campsite', 'The campsite at night with lit tents and string lights']
const show = (view: typeof world.view) => { if (world.view !== view) { world.view = view; world.emit() } }
/** Ends the 3D view and goes on with still pictures. days: how long to skip the 3D on this device. */
const quit = (days = 0) => { if (days) remember('still', days); world.run = false; world.view = 'still'; world.emit() }
/** The switch at the bottom of the page. */
export const choose = (view: 'still' | '3d') => { remember(view, 365, true); if (view === 'still') quit(); else { world.run = true; world.emit() } }
// slow wifi and earlier visits are known before anything is drawn, so those visitors never see a loading screen
world.run = known(); if (world.run === false) world.view = 'still'

/** The view behind every page: the 3D, or still pictures of the same scenes while it loads, on slow wifi and on weak devices. */
export default function Scene({ page }: { page: Page }) {
  const [gl, setGl] = useState<{ World: ComponentType<{ quit: typeof quit }>; n: number } | null>(null), [, tick] = useState(0), { view, run } = world, [under, setUnder] = useState(false)
  useEffect(() => world.on(() => tick(n => n + 1)), [])
  // test the device after the first picture is on the screen, so the test does not hold it up
  useEffect(() => { if (world.run != null) return; const t = setTimeout(() => { world.run = strong(); if (world.run) remember('3d', 30); else { remember('still', 1); world.view = 'still' } world.emit() }, 60); return () => clearTimeout(t) }, [])
  // only the home page waits for the 3D, and never longer than 5 seconds. After that the pictures come first, and the 3D takes over once it is ready.
  useEffect(() => { if (view !== 'wait') return; const t = setTimeout(() => show('still'), page === 'home' ? 5000 : 0); return () => clearTimeout(t) }, [page, view])
  // when the 3D ends, it stays until the pictures have come in under it, so nothing goes blank
  useEffect(() => { if (!run) { const t = setTimeout(() => setGl(null), 1200); return () => clearTimeout(t) } let on = true; import('../World').then(m => on && setGl(x => ({ World: m.default, n: (x?.n ?? 0) + 1 })), e => { console.error(e); if (on) quit() }); const t = setTimeout(() => world.view !== '3d' && quit(), 45000); return () => { on = false; clearTimeout(t) } }, [run])
  useEffect(() => { if (view !== '3d') { setUnder(view === 'still'); return } const t = setTimeout(() => setUnder(false), 900); return () => clearTimeout(t) }, [view])
  const label = world.place === 'story' ? LABEL[world.stage] : world.place === 'camp' ? 'The campsite by the river, with tents, people and vehicles' : 'A small wooden dock on the Rio Grande'
  return (
    <aside aria-label={view === '3d' ? '3D view' : 'Picture'}>
      {view !== 'wait' && (view === 'still' || under) && <Stills label={label} />}
      {gl && <div className={cx('fixed inset-0 z-0 transition-opacity duration-700', view !== '3d' && 'pointer-events-none opacity-0')} role={view === '3d' ? 'img' : undefined} aria-label={view === '3d' ? label + '. Drag to look around.' : undefined}><gl.World key={gl.n} quit={quit} /></div>}
    </aside>
  )
}

/* ---------- still pictures ---------- */
const now = () => world.place === 'story' ? 'm' + world.stage : world.place
/** One file in the right width. `need` is how wide it is drawn, in pixels of the screen. */
function Pic({ file, width, need, onLoad, className, style }: { file: string; width: readonly number[]; need: number; onLoad?: () => void; className?: string; style?: CSSProperties }) {
  const w = width.find(x => x * 1.15 >= need) ?? width[width.length - 1]
  return <picture><source type="image/avif" srcSet={pic(`img/still/${file}-${w}.avif`)} /><img src={pic(`img/still/${file}-${width[0]}.webp`)} alt="" draggable={false} decoding="async" fetchPriority={onLoad ? 'high' : 'low'} onLoad={onLoad} className={className} style={style} /></picture>
}
const tiny = (file: string) => 'data:image/webp;base64,' + TINY[file]
/** Dots per pixel worth downloading. More than two cannot be seen, and slow wifi gets the small files. */
const DOTS = Math.min(devicePixelRatio || 1, 2), FADE = 'transition-opacity duration-500', FILL = 'absolute inset-0 h-full w-full object-cover'
type Size = { W: number; H: number; low: number; slow: boolean }
const shapeOf = (name: string, { W, H }: Size): Shape => (W / H <= 0.62 ? 'phone' : W / H < 1.05 ? 'mid' : name === 'camp' && innerWidth < 1024 ? 'low' : 'wide')
const needOf = (s: Shape, { W, H, slow }: Size) => (slow ? 0 : Math.max(W, H * FORM[s]) * DOTS)
function Shot({ name, size, done }: { name: string; size: Size; done: () => void }) {
  // on a large upright screen the form stands next to the camp, so the picture only fills the part beside it
  const [here, set] = useState(false), W = name === 'camp' && size.W / size.H < 1.05 ? size.W - formSide(size.W) : size.W, fit = { ...size, W }, s = shapeOf(name, fit), file = name + '-' + s, at = { width: W, objectPosition: `${SPOT[file] ?? 50}% ${SPOT_Y[file] ?? 50}%` }
  return <><img src={tiny(file)} alt="" className={FILL} style={at} /><Pic key={file} file={file} width={WIDTH[s]} need={needOf(s, fit)} onLoad={() => { set(true); done() }} className={cx(FILL, FADE, !here && 'opacity-0')} style={at} /></>
}
/** The first screen. The name is drawn as a plain shape at once, exactly where the picture has it, and the picture fades in over it. */
function Hero({ size, done }: { size: Size; done: () => void }) {
  const [here, set] = useState({ all: false, name: false }), { W, low, slow } = size, h = heroSpot(W, low, world.foot, world.top), P = HERO[h.tall ? 'tall' : 'wide'], f = FLAT[h.tall ? 'tall' : 'wide'], to = `translate(${h.x} ${h.ground - TOP * h.k}) scale(${h.k})`
  const box = ([a, b, c, d]: number[]): CSSProperties => ({ position: 'absolute', maxWidth: 'none', left: h.x + a * h.k, top: h.ground - d * h.k, width: (b - a) * h.k, height: (d - c) * h.k }), all = box(P.all.at), L = Math.min(0, all.left as number), R = Math.max(W, (all.left as number) + (all.width as number))
  useEffect(() => { if (here.all && here.name) done() }, [here])
  return (
    <>
      <img src={tiny(P.all.file)} alt="" style={{ ...all, left: L, width: R - L }} />
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true"><g transform={to} fill="#fff"><path d={f.d} fillRule="evenodd" /><path d={SHIP} /></g></svg>
      {(['all', 'name'] as const).map(k => <Pic key={P[k].file} file={P[k].file} width={P[k].width} need={slow ? 0 : (P[k].at[1] - P[k].at[0]) * h.k * DOTS * (k === 'all' ? 0.7 : 1)} onLoad={() => set(o => ({ ...o, [k]: true }))} className={cx(FADE, !here[k] && 'opacity-0')} style={box(P[k].at)} />)}
    </>
  )
}
/** One picture per stop. The scroll moves slowly into it, and halfway to the next stop it fades into the next one. */
function Stills({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null), low = useRef<HTMLElement>(null), [size, setSize] = useState<Size | null>(null), [slow] = useState(slowNet), [list, setList] = useState(() => (world.scene ? [{ id: 0, name: now(), rise: world.rise }] : [])), [got, setGot] = useState(''), [, tick] = useState(0)
  useLayoutEffect(() => { const read = () => { const e = box.current!; setSize({ W: e.clientWidth, H: e.clientHeight, low: low.current!.offsetHeight || innerHeight, slow }) }; read(); const ro = new ResizeObserver(read); ro.observe(box.current!); ro.observe(low.current!); return () => ro.disconnect() }, [])
  // nothing before the page has said what it shows, or a visitor who starts on another page would download the first screen too
  useEffect(() => world.on(() => { if (!world.scene) return; const name = now(), { rise } = world; setList(l => { const last = l[l.length - 1]; return last && last.name === name && last.rise === rise ? l : [...l, { id: (last?.id ?? 0) + 1, name, rise }] }); tick(n => n + 1) }), [])
  useEffect(() => { if (list.length < 2) return; const t = setTimeout(() => setList(l => l.slice(-1)), 700); return () => clearTimeout(t) }, [list])
  // move into the picture with the scroll, a few percent at most, and not for visitors who asked for less motion
  useLayoutEffect(() => {
    let raf = 0; const draw = () => { raf = 0; box.current?.querySelectorAll<HTMLElement>('[data-at]').forEach(e => { const k = +e.dataset.at!, d = calm ? 0 : Math.max(-0.5, Math.min(0.5, world.tp - k)); e.style.transform = `scale(${(1 + (k ? 0.045 * (d + 0.5) : 0.08 * Math.max(0, d))).toFixed(4)})` }) }, on = () => { raf ||= requestAnimationFrame(draw) }
    draw(); addEventListener('scroll', on, { passive: true }); return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [list, size])
  const next = world.scene === 'home' && world.stage < 6 && got === now() ? 'm' + (world.stage + 1) : ''
  return (
    <div ref={box} role="img" aria-label={label} className="fixed inset-x-0 top-0 z-0 h-screen overflow-hidden bg-dusk">
      <i ref={low} className="absolute top-0 h-[100svh] w-px" />
      {size && list.map((x, i) => { const done = () => setGot(x.name); return <div key={x.id} className={cx('absolute inset-0', i > 0 && 'dissolve')}><div className="absolute inset-0" style={{ top: `${-x.rise * 100}%`, height: '100%' }}><div data-at={x.name[0] === 'm' ? +x.name[1] : 0} className="absolute inset-0 will-change-transform">{x.name === 'm0' ? <Hero size={size} done={done} /> : <Shot name={x.name} size={size} done={done} />}</div></div></div> })}
      <div className="absolute inset-0 bg-[radial-gradient(farthest-corner,transparent,rgb(0_0_0/.013)_25%,rgb(0_0_0/.053)_50%,rgb(0_0_0/.118)_75%,rgb(0_0_0/.21))]" />
      {size && next && <div hidden>{(s => <Pic key={next} file={`${next}-${s}`} width={WIDTH[s]} need={needOf(s, size)} />)(shapeOf(next, size))}</div>}
    </div>
  )
}
