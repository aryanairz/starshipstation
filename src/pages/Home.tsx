import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { useContent, type Quote, type Section } from '../lib/content'
import { file } from '../lib/file'
import { cents } from '../lib/order'
import { usd, whenText } from '../lib/when'
import { calm, world } from '../world/store'
import { cx, GROUP, Say } from '../ui/kit'
/** Scroll distance for each stop, in screens. The scroll bar alone moves the picture and the words: nothing jumps or carries on by itself. */
const N = 6, FAR = 1.8, NAMES = ['Start', 'The view', 'Camping', 'Road closure', 'Launch and catch', 'Sound', 'Prices']
/** Scenes with an open sky: the words go up there, so the camp below stays in view. */
const SKY = [2, 5, 6]
const Star = () => <svg width="21" height="21" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.1l2.75 5.75 6.25.8-4.6 4.35 1.17 6.25L10 15.2l-5.57 3.05L5.6 12 1 7.65l6.25-.8z" fill="currentColor" /></svg>
const Stars = () => <span className="flex gap-0.5">{Array.from({ length: 5 }, (_, k) => <Star key={k} />)}</span>
/** A phone, upright or sideways */
const PHONE = matchMedia('(max-width: 639px), (max-height: 480px) and (orientation: landscape)'), onTurn = (f: () => void) => { PHONE.addEventListener('change', f); return () => PHONE.removeEventListener('change', f) }
/** The reviews on a phone: they stand still, one whole card at a time, to swipe or to step through with the arrows. */
function Swipe({ n, children }: { n: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), aim = useRef<number | null>(null) // aim: where an arrow is taking the row, so that quick taps add up
  const step = () => { const [a, b] = box.current!.querySelectorAll('li'); return b ? b.offsetLeft - a.offsetLeft : 1 }
  const read = () => { const el = box.current!, x = el.scrollLeft, k = x > 4 && x > el.scrollWidth - el.clientWidth - 4 ? n - 1 : Math.min(n - 1, Math.round(x / step())); if (aim.current === null || aim.current === k) { aim.current = null; setAt(k) } }
  const go = (d: number) => { const k = Math.max(0, Math.min(n - 1, (aim.current ?? at) + d)); aim.current = k; setAt(k); box.current!.scrollTo({ left: k * step(), behavior: calm ? 'instant' : 'smooth' }) }
  const arrow = (d: number, label: string) => <button type="button" className="step" aria-label={label} disabled={at + d < 0 || at + d >= n} onClick={() => go(d)}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={d < 0 ? 'M11.5 3 5.5 9l6 6' : 'M6.5 3l6 6-6 6'} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
  return (
    <>
      <div ref={box} className="relative snap-x snap-mandatory scroll-pl-[var(--g)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" tabIndex={0} role="group" aria-label="Reviews" onScroll={read} onPointerDown={() => { aim.current = null }}><ul className="flex gap-3 pl-[var(--g)] after:w-[22px] after:shrink-0 after:content-['']">{children}</ul></div>
      {n > 1 && <div className="wide mt-3 flex items-center gap-2.5"><p className="mr-auto text-[19px] font-[600] tabular-nums text-mute">{at + 1} of {n}</p>{arrow(-1, 'Previous review')}{arrow(1, 'Next review')}</div>}
    </>
  )
}
/** The row of reviews. It moves by itself, stops under the mouse or a finger, can be dragged either way, and has a pause button. Phones get Swipe instead, where a moving card is hard to read. */
function Strip({ list }: { list: Quote[] }) {
  const box = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), [on, setOn] = useState(true), run = useRef(true), phone = useSyncExternalStore(onTurn, () => PHONE.matches), [few, setFew] = useState(false), still = calm || phone || few; run.current = on
  // with less motion turned on, or too few reviews to fill the screen, it is a plain row to swipe
  useLayoutEffect(() => { if (calm || phone) return; const el = box.current!, read = () => setFew(list.length * (el.querySelector('li')!.offsetWidth + 24) < el.clientWidth); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [list.length, still, phone])
  useEffect(() => {
    if (still) return; const el = box.current!, tr = row.current!, one = () => (tr.firstElementChild as HTMLElement).offsetWidth
    let x = one() - (parseFloat(getComputedStyle(tr).scrollMarginLeft) || 0), v = 0, fling = 0, raf = 0, last = performance.now(), seen = false, over = false, down = false, px = 0, pt = 0
    const io = new IntersectionObserver(e => { seen = e[0].isIntersecting }); io.observe(el)
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen) return; v += ((run.current && !over && !down ? 36 : 0) - v) * Math.min(1, dt * 6); if (!down) { x += (v + fling) * dt; fling *= Math.exp(-dt * 3.2) } const w = one(); x = ((x % w) + w) % w; tr.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)` }
    raf = requestAnimationFrame(tick)
    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') over = true }, leave = () => { over = false }
    const start = (e: PointerEvent) => { if (e.button) return; down = true; fling = 0; px = e.clientX; pt = performance.now() }, up = () => { down = false }
    const move = (e: PointerEvent) => { if (!down) return; const d = px - e.clientX, t = performance.now(); x += d; fling = Math.max(-1600, Math.min(1600, (d / Math.max(8, t - pt)) * 1000)); px = e.clientX; pt = t }
    el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave); el.addEventListener('pointerdown', start); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave); el.removeEventListener('pointerdown', start); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [list.length, still])
  const cards = list.map((q, k) => <li key={k} className={cx('flex shrink-0 flex-col rounded-[6px] bg-(--well)', phone ? 'w-[min(calc(100%-34px),460px)] snap-start p-5' : 'w-[min(76vw,460px)] p-7')}><p className="flex items-center justify-between gap-4"><b className="text-[25px] font-[700]">{q.name}</b><Stars /><span className="sr-only">5 out of 5 stars</span></p><p className={cx('mt-3 text-[24px]', phone ? 'leading-[1.42]' : 'leading-[1.35]')}>“{q.text}”</p>{q.from && <p className="mt-auto pt-4 text-[18px] text-mute">{q.from}</p>}</li>)
  if (phone) return <Swipe n={list.length}>{cards}</Swipe>
  return (
    <>
      {still ? <div key="still" ref={box} className="relative overflow-x-auto pb-4" tabIndex={0} role="group" aria-label="Reviews"><ul className="flex w-max gap-6 px-[var(--g)]">{cards}</ul></div>
        : <div key="moving" ref={box} className="touch-pan-y cursor-grab select-none overflow-hidden active:cursor-grabbing"><div ref={row} className="flex w-max scroll-ml-[var(--g)] will-change-transform"><ul className="flex gap-6 pr-6">{cards}</ul><ul aria-hidden="true" className="flex gap-6 pr-6">{cards}</ul></div></div>}
      {!still && <div className="wide mt-4"><button type="button" className="inline-flex min-h-[44px] items-center gap-2.5 text-[17px] font-[600] text-mute hover:text-ink" aria-pressed={!on} onClick={() => setOn(!on)}><svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true">{on ? <path d="M1 1h4v12H1zM8 1h4v12H8z" fill="currentColor" /> : <path d="M1 .5 12.5 7 1 13.5z" fill="currentColor" />}</svg>{on ? 'Pause' : 'Play'}</button></div>}
    </>
  )
}
/** The information under the 3D view: what the place is, and what guests said. Short lists, so it can be read at a glance. */
function About() {
  const { about: a, reviews: r } = useContent()
  return (
    <section data-cover className="over on-paper relative z-10"><div className="wide pb-24 pt-20 max-sm:pb-16 max-sm:pt-14">
      <h2 className="text-t2">{a.title}</h2><div className="mt-5 grid max-w-[60ch] gap-3 text-[clamp(20px,1.7vw,25px)] leading-[1.42]"><Say text={a.text} /></div>
      {a.facts.length > 0 && <div className="mt-12 grid gap-x-9 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{a.facts.map((f, k) => <section key={k} className={GROUP}><h3 className="text-[31px]">{f.title}</h3><ul className="mt-3 grid gap-2 text-[20px] leading-[1.35] max-sm:gap-0 max-sm:text-[21px]">{f.text.split('\n').filter(l => l.trim()).map((l, n) => <li key={n} className="max-sm:border-t max-sm:py-2">{l}</li>)}</ul></section>)}</div>}
    </div>
      {r.quotes.length > 0 && <div className="pb-24 max-sm:pb-16">
        <div className="wide"><h2 className="text-t2">{r.title}</h2>{r.text && <p className="mt-4 max-w-[60ch] text-[clamp(20px,1.7vw,25px)] leading-[1.42]">{r.text}</p>}</div>
        <div className="mt-10 max-sm:mt-7"><Strip list={r.quotes} /></div>
      </div>}
    </section>
  )
}
const Words = ({ s, children }: { s: Section; children?: ReactNode }) => <><h2 className="shade max-w-[14ch] text-[clamp(48px,min(6.7vw,14.5svh),106px)] low:max-w-[20ch] low:text-[clamp(24px,12.5svh,48px)] short:text-[clamp(38px,9.4svh,48px)]">{s.title}</h2>{s.text && <p className="shade mt-4 max-w-[38ch] text-[clamp(19px,1.55vw,23px)] font-[600] leading-[1.42] low:mt-1.5 low:max-w-[50ch] low:text-[16px] low:leading-[1.35] short:mt-3 short:text-[17px]">{s.text}</p>}{children && <div className="pointer-events-auto mt-6 w-full low:mt-2.5 flat:mt-2 short:mt-4">{children}</div>}</>
export default function Home() {
  const c = useContent(), root = useRef<HTMLDivElement>(null), first = useRef<HTMLDivElement>(null), words = useRef<(HTMLElement | null)[]>([]), shades = useRef<(HTMLElement | null)[]>([]), [i, setI] = useState(0)
  useEffect(() => {
    world.scene = 'home'; world.rise = 0; world.place = 'story'; world.party = null; world.go = 0
    const el = root.current!, read = () => { world.tp = Math.max(0, Math.min(N, (-el.getBoundingClientRect().top / (el.offsetHeight - el.firstElementChild!.clientHeight)) * N)); const k = Math.round(world.tp); if (k !== world.stage) { world.stage = k; world.emit() } setI(k) }
    read(); world.emit(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); return () => { removeEventListener('scroll', read); removeEventListener('resize', read) }
  }, [])
  // the big 3D name stands just above the first words, so it needs to know how much room they take: their own height plus the gap under them, never where they happen to be while the page moves
  useLayoutEffect(() => { const el = first.current!, read = () => { const h = el.offsetHeight; if (!h) return; world.foot = Math.round(h + parseFloat(getComputedStyle(el.parentElement!).bottom) + (innerWidth < 640 || innerHeight <= 480 ? 14 : 26)); world.emit() }; read(); const ro = new ResizeObserver(read); ro.observe(el); addEventListener('resize', read); return () => { ro.disconnect(); removeEventListener('resize', read) } }, [])
  // words and shading follow the picture: each block fades and drifts with the scroll position
  useLayoutEffect(() => {
    let raf = 0, was = NaN; const ease = (x: number, a: number, b: number) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q) }
    const tick = () => { raf = requestAnimationFrame(tick); const p = world.view === '3d' && !calm ? world.p : world.tp; if (Math.abs(p - was) < 0.0002) return; was = p; words.current.forEach((el, k) => { if (!el) return; const d = p - k, o = 1 - ease(Math.abs(d), 0.20, 0.42); el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.opacity = String(o); el.style.transform = calm ? '' : `translate3d(0, ${(-d * 90).toFixed(1)}px, 0)` }); const s = ease(p, 0.25, 0.75); shades.current.forEach((el, k) => { if (el) el.style.opacity = String(k ? 1 - s : s) }) }
    tick(); return () => cancelAnimationFrame(raf)
  }, [])
  const go = (k: number) => { const el = root.current!; scrollTo({ top: el.offsetTop + (k / N) * (el.offsetHeight - el.firstElementChild!.clientHeight), behavior: calm ? 'auto' : 'smooth' }) }, h = c.home, L = c.launch
  // one Launch tickets button on screen at a time: here on the first and the last stop, in the header everywhere else (see Header)
  const STOP: ReactNode[] = [
    null,
    <Words s={h.view} />,
    <Words s={h.camp}><a className="btn alt low:!min-h-[44px]" href="#camping">RV and tent camping</a></Words>,
    <Words s={h.road}><a className="btn alt low:!min-h-[44px]" href="#rules">Rules and directions</a></Words>,
    <Words s={h.catch} />,
    <Words s={h.sound} />,
    <Words s={h.tickets}><ul className="shade w-full max-w-[500px] font-[600] flat:grid flat:max-w-[620px] flat:grid-cols-2 flat:gap-x-7">{c.tickets.map(t => <li key={t.id} className="flex items-baseline justify-between gap-6 flat:gap-3 border-t py-[clamp(4px,1.1svh,10px)] leading-snug tall:py-[clamp(3px,.75svh,7px)] text-[19px] max-sm:text-[18px] low:py-px low:text-[16px]"><span>{t.name}{t.note && t.kind === 'vehicle' && <span className="font-[500] max-sm:hidden flat:hidden">, {t.note[0].toLowerCase() + t.note.slice(1)}</span>}</span><span className="tabular-nums">{usd(cents(t) / 100)}</span></li>)}</ul><p className="shade mt-2 text-[17px] font-[500] max-sm:mt-1 low:hidden">Fees are included.</p><a className="btn mt-5 max-sm:mt-3 low:mt-2 low:!min-h-[44px]" href="#tickets">Launch tickets</a></Words>,
  ]
  return (
    <>
      <div ref={root} data-pin className="relative h-[calc(var(--n)*1svh)]" style={{ '--n': (N * FAR + 1) * 100 } as CSSProperties}>
        <div className="pointer-events-none sticky top-0 h-[100svh] overflow-hidden">
          <div ref={el => { shades.current[0] = el }} className="absolute inset-0"><div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(11_23_48/.72),rgb(11_23_48/.4)_34%,transparent_60%)] low:bg-[linear-gradient(to_right,rgb(11_23_48/.72),rgb(11_23_48/.46)_42%,transparent_72%)] tall:hidden" /><div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(11_23_48/.94),rgb(11_23_48/.62)_26%,transparent_58%)] wide:hidden" /></div>
          <div className="wide:!opacity-100" ref={el => { shades.current[1] = el }}><div className="absolute inset-x-0 bottom-0 h-[42%] bg-[linear-gradient(to_top,rgb(11_23_48/.8),transparent)] tall:max-sm:h-[52%] tall:max-sm:bg-[linear-gradient(to_top,rgb(11_23_48/.92),rgb(11_23_48/.74)_55%,transparent)]" /></div><div className="absolute inset-x-0 top-0 h-[130px] bg-[linear-gradient(to_bottom,rgb(11_23_48/.5),transparent)]" />
              <div ref={el => { words.current[0] = el }} className="absolute inset-x-[var(--g)] bottom-7 low:bottom-3">
                <div ref={first} className="flex flex-col gap-x-12 gap-y-5 min-[700px]:flex-row min-[700px]:items-end min-[700px]:justify-between max-lg:gap-x-6 short:gap-y-2 low:flex-row low:items-end low:justify-between low:gap-x-5">
                  <div><h1 className="shade max-w-[22ch] text-[clamp(38px,4.5vw,70px)] short:text-[32px] low:text-[clamp(23px,9.6vw_-_30.5px,31px)]">{h.intro.title}</h1><p className="shade mt-2 max-w-[60ch] text-[clamp(18px,1.5vw,22px)] font-[600] leading-[1.4] short:hidden low:hidden">{h.intro.text}</p></div>
                  <div className="shrink-0"><p className="shade text-[clamp(17px,1.3vw,19px)] font-[600] leading-[1.4] low:text-[16px]"><b className="font-[700]">{L.name}</b><br />{whenText(L)}</p><p className="pointer-events-auto mt-3.5 flex flex-wrap gap-3 short:mt-2.5 short:gap-2 low:mt-2 low:gap-2"><a className="btn short:!px-3.5 short:!text-[19px] low:!min-h-[44px] low:!px-4" href="#tickets">Launch tickets</a><a className="btn alt short:!px-3.5 short:!text-[19px] low:!min-h-[44px] low:!px-4" href="#camping"><span className="max-lg:hidden">RV and tent&nbsp;</span>camping</a></p></div>
                </div>
              </div>
              {STOP.map((s, k) => s && <div key={k} ref={el => { words.current[k] = el }} style={{ visibility: 'hidden' }} className={'absolute inset-x-[var(--g)] bottom-9 top-[84px] flex flex-col items-start justify-end short:bottom-6 sm:bottom-12 sm:right-[96px] low:bottom-3 low:top-[56px] flat:bottom-1.5' + (SKY.includes(k) ? ' wide:justify-start wide:top-[clamp(92px,17svh,190px)] low:!top-[58px]' : '')}>{s}</div>)}
          <nav aria-label="Sections of this page" className="pointer-events-auto absolute right-[calc(var(--g)-8px)] top-1/2 -translate-y-1/2 max-sm:hidden low:hidden"><ul className="grid justify-items-end">{NAMES.map((n, k) => <li key={n}><button type="button" onClick={() => go(k)} aria-current={k === i ? 'step' : undefined} className="group flex h-[30px] items-center justify-end gap-2.5 px-2"><span className="shade text-[16px] font-[600] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{n}</span><span className={cx('block h-[3px] rounded-full bg-white transition-[width,opacity] duration-200', k === i ? 'w-[26px]' : 'w-[14px] opacity-60')} /></button></li>)}</ul></nav>
        </div>
      </div>
      <About />
      {c.photos.length > 0 && <section data-cover className="over relative z-10 bg-dusk"><div className="wide border-b pb-14 pt-16"><h2 className="text-t2">{c.gallery.title}</h2>{c.gallery.note && <p className="mt-2 text-paper/85">{c.gallery.note}</p>}<div className="rows mt-8">{c.photos.map((p, k) => <img key={k} src={file(p.src)} alt={p.alt} width={p.w} height={p.h} loading="lazy" decoding="async" style={{ '--r': p.w && p.h ? p.w / p.h : 1.5 } as CSSProperties} onLoad={p.w ? undefined : e => e.currentTarget.style.setProperty('--r', String(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.5))} />)}</div></div></section>}
    </>
  )
}
