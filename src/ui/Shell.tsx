import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useContent } from '../lib/content'
import { FLAT, TOP } from '../lib/name'
import type { Page } from '../lib/router'
import { heroSpot } from '../world/spot'
import { world } from '../world/store'
import { cx, Logo, Out, tel } from './kit'
import { choose } from './Scene'
/** The ticket prices, the last stop on the home page. */
const LAST = 6
const NAV: [string, Page][] = [['RV and tent camping', 'camping'], ['Rules and directions', 'rules'], ['Waiver', 'waiver']]
/** Loading, on the home page only, and never for long (see Scene.tsx). The letters fill in where the 3D ones will stand. Other pages show their text right away. */
function Loading() {
  const read = () => ({ W: document.documentElement.clientWidth, H: innerHeight, foot: world.foot, top: world.top, pct: world.pct, over: world.view !== 'wait' }), [s, set] = useState(read), [gone, setGone] = useState(s.over)
  useLayoutEffect(() => { const sync = () => set(read()); sync(); const off = world.on(sync); addEventListener('resize', sync); return () => { off(); removeEventListener('resize', sync) } }, [])
  useEffect(() => { if (!s.over) return; const t = setTimeout(() => setGone(true), 700); return () => clearTimeout(t) }, [s.over])
  if (gone) return null
  const h = heroSpot(s.W, s.H, s.foot, s.top), f = FLAT[h.tall ? 'tall' : 'wide'], to = `translate(${h.x} ${h.ground - TOP * h.k}) scale(${h.k})`
  return (
    <div className={cx('fixed inset-0 z-[70] bg-night transition-opacity duration-700', s.over && 'pointer-events-none opacity-0')} role="status" aria-label="Loading">
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true"><clipPath id="fill"><rect x={h.left} y="0" width={Math.max(0, (h.right - h.left) * (s.pct / 100))} height={s.H} style={{ transition: 'width .4s ease-out' }} /></clipPath><path d={f.d} transform={to} fill="#fff" fillOpacity=".13" fillRule="evenodd" /><g clipPath="url(#fill)"><path d={f.d} transform={to} fill="#b9c4d4" fillRule="evenodd" /></g></svg>
      <p className="absolute bottom-7 left-[var(--g)] head text-[24px]">Loading {s.pct}%</p>
    </div>
  )
}
function Menu({ page }: { page: Page }) {
  const box = useRef<HTMLDialogElement>(null), c = useContent(), close = () => box.current?.close(); useEffect(close, [page])
  return (
    <>
      <button type="button" className="pointer-events-auto -mr-2.5 flex h-[44px] w-[44px] items-center justify-center lg:hidden" aria-label="Open the menu" onClick={() => box.current?.showModal()}><svg width="24" height="18" viewBox="0 0 24 18" aria-hidden="true"><path d="M1 1.5h22M1 9h22M1 16.5h22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
      <dialog ref={box} aria-label="Menu" className="pointer-events-auto m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-dusk px-[var(--g)] pb-6 text-paper backdrop:bg-transparent">
        <div className="flex min-h-full flex-col">
          <div className="flex h-[72px] shrink-0 items-center justify-between low:h-14"><Logo className="h-[42px] low:h-[34px]" /><button type="button" onClick={close} aria-label="Close the menu" className="-mr-2.5 flex h-[44px] w-[44px] items-center justify-center"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2l16 16M18 2 2 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button></div>
          <nav aria-label="All pages" className="mt-4"><ul>{([['Home', 'home'], ['Launch tickets', 'tickets'], ...NAV] as [string, Page][]).map(([l, id]) => <li key={id} className="border-t"><a href={'#' + id} onClick={close} aria-current={page === id ? 'page' : undefined} className="head block py-4 text-[clamp(31px,9.6vw,38px)] low:py-2 low:text-[27px]">{l}</a></li>)}</ul></nav>
          <div className="mt-auto border-t pt-5"><p>Questions? Call</p><a className="inline-flex min-h-[44px] head items-center text-[36px] low:text-[28px]" href={tel(c.contact.phone)}>{c.contact.phone}</a></div>
        </div>
      </dialog>
    </>
  )
}
export function Header({ page }: { page: Page }) {
  const bar = useRef<HTMLElement>(null), buy = useRef<HTMLAnchorElement>(null), [room, setRoom] = useState(0)
  const [, tick] = useState(0), [past, setPast] = useState(0), c = useContent(); useEffect(() => world.on(() => tick(n => n + 1)), [])
  useEffect(() => { const look = () => { const pin = document.querySelector('[data-pin]'); const y = pin ? pin.getBoundingClientRect().bottom : 0; setPast(!pin ? 0 : y < (bar.current?.offsetHeight ?? 72) + 8 ? 2 : y < innerHeight - 2 ? 1 : 0) }; look(); addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); return () => { removeEventListener('scroll', look); removeEventListener('resize', look) } }, [page])
  useLayoutEffect(() => { const el = bar.current!, read = () => { document.documentElement.style.setProperty('--bar', el.offsetHeight + 'px'); world.top = (el.firstElementChild === el.lastElementChild ? 0 : (el.firstElementChild as HTMLElement).offsetHeight); setRoom(buy.current ? buy.current.offsetWidth + parseFloat(getComputedStyle(buy.current.parentElement!).columnGap || '0') : 0); world.emit() }; read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [c.notice.on, c.notice.text, page])
  // past: 1 when the page below the 3D view comes up, 2 when the view has left the screen. The first and the last stop have their own Launch tickets button, so the one up here is only there when those are not.
  const solid = page !== 'home' || past > 0, own = page === 'home' && past < 2 && (world.stage === 0 || world.stage === LAST), hide = page === 'home' && world.stage === 0 && !solid
  return (
    <>
      {page === 'home' && <Loading />}
      <header ref={bar} className="over pointer-events-none fixed inset-x-0 top-0 z-40">
        {c.notice.on && c.notice.text && <p role="status" className="pointer-events-auto bg-rose px-[var(--g)] py-2 text-center text-[17px] font-[600] leading-snug">{c.notice.text}</p>}
        <div className={cx('wide flex h-[72px] items-center justify-between gap-4 transition-colors duration-200 low:h-14 max-[299px]:gap-2', solid && 'bg-dusk')}>
          <a href="#home" onClick={() => page === 'home' && scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Starship Station, home" className={cx('pointer-events-auto transition-opacity duration-300', hide && 'opacity-0')}><Logo className="h-[44px] low:h-[36px]" /></a>
          <div className="flex shrink-0 items-center gap-3 lg:gap-8 max-[299px]:gap-1">
            <nav aria-label="Pages" style={own ? { transform: `translateX(${room}px)` } : undefined} className={cx('pointer-events-auto transition-transform duration-200 head hidden items-center gap-7 text-[21px] !font-[700] lg:flex', !solid && 'shade')}>{NAV.map(([l, id]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} className={cx('py-2 underline-offset-[7px] hover:underline', page === id && 'underline decoration-2')}>{l}</a>)}</nav>
            {page !== 'tickets' && <a ref={buy} href="#tickets" className={cx('btn sm transition-[opacity,visibility,background-color] duration-200', own ? 'invisible opacity-0' : 'pointer-events-auto')}>Launch tickets</a>}
            <Menu page={page} />
          </div>
        </div>
      </header>
    </>
  )
}
/** Lets a visitor choose between the 3D view and the still pictures. Not there when the 3D cannot work on this device. */
function Switch() {
  const [, tick] = useState(0); useEffect(() => world.on(() => tick(n => n + 1)), []); if (world.broken || !('WebGL2RenderingContext' in window)) return null
  const on = world.view === '3d', wait = !on && world.run !== false
  return <button type="button" className="link pointer-coarse:py-2.5 disabled:no-underline" disabled={wait} onClick={() => choose(on ? 'still' : '3d')}>{on ? 'Show still pictures' : wait ? 'Loading the 3D view' : 'Show the 3D view'}</button>
}
const TAP = 'inline-block hover:underline pointer-coarse:py-2'
export function Footer() {
  const { contact: k } = useContent(), social = ([['Facebook', k.facebook], ['X', k.x], ['YouTube', k.youtube]] as const).filter(s => s[1])
  return (
    <footer data-cover className="over relative z-10 bg-dusk">
      <div className="wide grid gap-x-12 gap-y-10 pb-8 pt-14 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.2fr_1fr_.7fr]">
        <a href="#home" aria-label="Starship Station, home" className="inline-block"><Logo className="h-[76px]" /></a>
        <address className="not-italic">{k.street}<br />{k.city}<br /><Out className="link mt-2 inline-block pointer-coarse:py-2" href={k.map}>Get directions</Out></address>
        <p className="grid content-start justify-items-start gap-1"><a className={cx(TAP, 'head text-[32px]')} href={tel(k.phone)}>{k.phone}</a>{k.email && <a className={TAP} href={'mailto:' + k.email}>{k.email}</a>}{social.map(([l, h]) => <Out key={l} className={TAP} href={h}>{l}</Out>)}</p>
        <ul className="grid content-start gap-1">{([['Launch tickets', 'tickets'], ...NAV] as [string, Page][]).map(([l, id]) => <li key={id}><a className={TAP} href={'#' + id}>{l}</a></li>)}</ul>
      </div>
      <div className="wide flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 pb-7 text-[16.5px] text-paper/75">
        <ul className="flex flex-wrap gap-x-6">{([['Privacy policy', 'privacy'], ['Terms', 'terms']] as [string, Page][]).map(([l, id]) => <li key={id}><a className="link inline-block pointer-coarse:py-2.5" href={'#' + id}>{l}</a></li>)}<li><Switch /></li></ul>
        <p>Starship Station is not part of SpaceX.</p>
      </div>
    </footer>
  )
}
