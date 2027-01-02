import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useContent, type Paper, type Spot } from '../lib/content'
import { dayText } from '../lib/when'
import { calm, type Place } from '../world/store'
import { cx, Facts, GROUP, Out, Say, steps, tel, useScene } from '../ui/kit'
/** Title over the 3D view, then a white page with the information. */
function Sheet({ scene, place, p, rise = 0.2, title, text, children }: { scene: string; place: Place; p?: number; rise?: number; title: string; text?: string; children: ReactNode }) {
  useScene(scene, place, p, rise)
  return (
    <>
      <div className="pointer-events-none relative flex min-h-[max(56svh,340px)] items-end pt-[var(--bar)] low:min-h-[88svh]"><div className="absolute inset-x-0 bottom-0 h-3/4 bg-[linear-gradient(to_top,rgb(11_23_48/.8),transparent)]" /><div className="wide relative pb-9"><h1 className="shade max-w-[18ch] text-t1">{title}</h1>{text && <p className="shade mt-3 max-w-[48ch] text-[clamp(19px,1.55vw,23px)] font-[600] leading-[1.42]">{text}</p>}</div></div>
      <div data-cover className="over on-paper relative"><div className="wide pb-20 pt-14 text-[20px] max-sm:pt-10">{children}</div></div>
    </>
  )
}
/** Buttons at the top of a long page on a phone or tablet that go to one of its headings. */
const slug = (t: string) => 'at-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const jump = (t: string) => { const h = document.getElementById(slug(t)); h?.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' }); h?.focus({ preventScroll: true }) }
const Jump = ({ to }: { to: (string | false)[] }) => <nav aria-label="On this page" className="mb-10 flex flex-wrap gap-2 lg:hidden">{to.map(t => t && <button key={t} type="button" className="min-h-[46px] rounded-[6px] bg-well px-4 text-[19px] font-[700] max-[359px]:px-3" onClick={() => jump(t)}>{t}</button>)}</nav>
const H2 = ({ children, big }: { children: string; big?: boolean }) => <h2 id={slug(children)} tabIndex={-1} className={big ? 'text-t2' : 'text-t3'}>{children}</h2>
/** The column on the right. On a wide window it stays on the screen while the rest scrolls by. Where it is taller than the window, it first scrolls until its lower end is in view. On smaller screens it comes first. */
function Side({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const el = box.current!, fit = () => { el.style.top = Math.min(88, innerHeight - el.offsetHeight - 16) + 'px' }; fit(); const ro = new ResizeObserver(fit); ro.observe(el); addEventListener('resize', fit); return () => { ro.disconnect(); removeEventListener('resize', fit) } }, [])
  return <div ref={box} className={cx('lg:sticky lg:col-start-2 lg:text-[18.5px] lg:leading-[1.42]', className)}>{children}</div>
}
const PANEL = 'rounded-[6px] bg-well p-6 max-sm:p-5', TWO = 'grid items-start gap-x-[5%] gap-y-12 lg:grid-cols-[1.75fr_1fr]', LEFT = 'min-w-0 lg:col-start-1 lg:row-start-1'
/** One sentence per line, with a little room between them. */
const Steps = ({ text, className }: { text: string; className?: string }) => <div className={cx('grid gap-2.5', className)}><Say text={steps(text)} /></div>
const MARK = { yes: 'M2 9l4.5 4.5L15 4', no: 'M3.5 3.5l10 10M13.5 3.5l-10 10', plus: 'M8.5 2.5v12M2.5 8.5h12' }
/** Short lines, each with a mark in front: a check, a cross or a plus. */
const Marked = ({ list, mark, className }: { list: string[]; mark: keyof typeof MARK; className?: string }) => <ul className={cx('grid gap-3.5', className)}>{list.map((t, i) => <li key={i} className="grid grid-cols-[17px_1fr] gap-x-3.5 leading-[1.4]"><svg width="17" height="17" viewBox="0 0 17 17" className="mt-[6px]" aria-hidden="true"><path d={MARK[mark]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg><div className="grid gap-1"><Say text={steps(t)} /></div></li>)}</ul>
const Sites = ({ title, text, list }: { title: string; text: string; list: Spot[] }) => list.length === 0 ? null : (
  <section className="mt-16 first:mt-0 max-sm:mt-12"><H2>{title}</H2>{text && <p className="mt-3 max-w-[60ch]">{text}</p>}
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{list.map(s => <li key={s.id} className="flex flex-col rounded-[6px] border p-6 max-sm:p-5">
      <h3 className="text-[29px]">{s.name}</h3>
      <dl className="mb-5 mt-2 max-sm:mb-4 max-sm:mt-1">{([['Guests', s.guests], ['Pets', s.pets], ['Check out', s.out], ['Rating', s.rating]] as const).map(([l, v]) => v && <div key={l} className="flex items-baseline justify-between gap-4 border-t py-2.5 first:border-t-0 max-sm:py-2"><dt className="text-mute">{l}</dt><dd className="text-right font-[700]">{v}</dd></div>)}</dl>
      {s.note && <Steps text={s.note} className="mb-5 !gap-1 leading-[1.4]" />}
      <div className="mt-auto">{s.open && s.link ? <Out className="btn w-full" href={s.link}>See dates on Airbnb<span className="sr-only"> for {s.name}</span></Out> : <p className="font-[600] text-mute">Not available right now</p>}</div>
    </li>)}</ul>
  </section>
)
const Bits = ({ title, list, mark }: { title: string; list: string[]; mark: keyof typeof MARK }) => list.length === 0 ? null : <section className={GROUP}><h3 className="text-[30px]">{title}</h3><Marked list={list} mark={mark} className="mt-4" /></section>
export function Camping() {
  const { camping: k, spots } = useContent(), tents = spots.filter(s => s.type === 'tent'), rvs = spots.filter(s => s.type === 'rv')
  return (
    <Sheet scene="camping" place="plan" title="RV and tent camping" text={k.intro}>
      <Jump to={[tents.length > 0 && 'Tent sites', rvs.length > 0 && 'RV lots', !!k.host && 'Your host', 'At the campsite', k.rules.length > 0 && 'Camping rules']} />
      <div className={TWO}>
        <Side className="grid gap-5 max-lg:contents">
          <section className={PANEL}><H2>Coming for a launch?</H2><Steps text={k.note} className="mt-4" /><p className="mt-5"><a className="link font-[700] pointer-coarse:py-2" href="#tickets">See launch tickets</a></p></section>
          {k.host && <section className={cx(PANEL, 'max-lg:order-last')}><H2>Your host</H2><Steps text={k.host} className="mt-4" /></section>}
        </Side>
        <div className={LEFT}><Sites title="Tent sites" text={k.tent} list={tents} /><Sites title="RV lots" text={k.rv} list={rvs} /></div>
      </div>
      <section className="mt-20 max-sm:mt-16"><H2 big>At the campsite</H2><p className="mt-4">This is dry camping. Come with everything you need.</p><div className="mt-8 grid gap-x-[4%] gap-y-11 md:grid-cols-3"><Bits title="What is here" list={k.here} mark="yes" /><Bits title="What is not here" list={k.not} mark="no" /><Bits title="What to bring" list={k.bring} mark="plus" /></div></section>
      {k.rules.length > 0 && <section className="mt-20 max-sm:mt-16"><H2 big>Camping rules</H2><Facts list={k.rules} className="mt-4 max-w-[980px]" /><p className="mt-6"><a className="link font-[700] pointer-coarse:py-2" href="#rules">Launch rules and directions</a></p></section>}
    </Sheet>
  )
}
export function Rules() {
  const { rules, contact: k } = useContent(), groups = [...new Set(rules.map(r => r.group || 'Rules'))]
  return (
    <Sheet scene="rules" place="story" p={2} title="Rules and directions">
      <Jump to={['Directions', !!k.closure && 'Road closures', ...groups]} />
      <div className={TWO}>
        <Side className={cx(PANEL, 'grid gap-8 lg:gap-7')}>
          <section><H2>Directions</H2><address className="mt-3 text-[24px] font-[700] not-italic leading-snug">{k.street}<br />{k.city}</address><Steps text={k.arrive} className="mt-3 lg:gap-1.5" /><Out className="btn mt-4" href={k.map}>Open in Google Maps</Out></section>
          {k.closure && <section><H2>Road closures</H2><Steps text={k.closure} className="mt-3 lg:gap-1.5" /></section>}
          <p className="border-t pt-5">Questions? Call <a className="link font-[700]" href={tel(k.phone)}>{k.phone}</a>{k.email && <> or email <a className="link long font-[700]" href={'mailto:' + k.email}>{k.email}</a></>}.</p>
        </Side>
        <div className={cx(LEFT, 'grid gap-14')}>{groups.map(g => <section key={g} className={GROUP}><H2>{g}</H2><Facts list={rules.filter(r => (r.group || 'Rules') === g)} className="mt-1" /></section>)}</div>
      </div>
    </Sheet>
  )
}
export function Waiver() {
  const { waiver: w, contact: k } = useContent(), form = (c: string) => w.link && <Out className={cx('btn', c)} href={w.link}>Open the waiver form</Out>
  return (
    <Sheet scene="waiver" place="story" p={3} rise={0.03} title={w.title}>
      <Steps text={w.text} className="max-w-[56ch] text-[clamp(21px,1.7vw,25px)] leading-[1.42]" />{form('mt-6')}
      <div className={cx(TWO, 'mt-14')}>
        <Side className={cx(PANEL, 'grid gap-8 lg:gap-7')}>
          {w.needs.length > 0 && <section><H2>What the form asks for</H2><Marked list={w.needs} mark="yes" className="mt-5" /></section>}
          <p className="border-t pt-5">Questions? Call <a className="link font-[700]" href={tel(k.phone)}>{k.phone}</a>.</p>
        </Side>
        {w.terms.length > 0 && <section className={cx(GROUP, LEFT)}><H2>What you agree to</H2>
          <ol className="mt-1">{w.terms.map((t, i) => { const [first, ...rest] = steps(t).split('\n'); return <li key={i} className="grid grid-cols-[34px_1fr] gap-x-2 border-t py-5 first:border-t-0"><span className="head text-[30px] !leading-none" aria-hidden="true">{i + 1}</span><div className="grid max-w-[62ch] gap-2"><p className="text-[21px] font-[700] leading-[1.4]">{first}</p>{rest.map((l, n) => <p key={n}>{l}</p>)}</div></li> })}</ol>
          <p className="mt-2">This is a short summary. Read the full terms in the form before you send it.</p>{form('mt-6 lg:hidden')}</section>}
      </div>
    </Sheet>
  )
}
/** The privacy policy and the terms look the same. */
function Page({ d, scene }: { d: Paper; scene: string }) {
  return (
    <Sheet scene={scene} place="story" p={2} title={d.title} text={d.intro}>
      {d.updated && <p className="mb-8 text-mute">Last updated {dayText(d.updated)}</p>}
      <div className="max-w-[1080px] border-b">{d.parts.map((q, i) => <section key={i} className="grid gap-x-10 gap-y-2 border-t py-6 lg:grid-cols-[280px_1fr]"><h2 className="text-[30px] !leading-none">{q.title}</h2><div className="grid max-w-[66ch] gap-3"><Say text={q.text} /></div></section>)}</div>
    </Sheet>
  )
}
export const Privacy = () => <Page d={useContent().privacy} scene="privacy" />
export const Terms = () => <Page d={useContent().terms} scene="terms" />
