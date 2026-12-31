import type { ReactNode } from 'react'
import { useContent, type Paper, type Spot } from '../lib/content'
import { dayText } from '../lib/when'
import type { Place } from '../world/store'
import { Facts, Lines, Out, Say, tel, useScene } from '../ui/kit'
/** Title over the 3D view, then a white page with the information. */
function Sheet({ scene, place, p, rise = 0.2, title, text, children }: { scene: string; place: Place; p?: number; rise?: number; title: string; text?: string; children: ReactNode }) {
  useScene(scene, place, p, rise)
  return (
    <>
      <div className="pointer-events-none relative flex min-h-[max(56svh,340px)] items-end pt-[var(--bar)] low:min-h-[88svh]"><div className="absolute inset-x-0 bottom-0 h-3/4 bg-[linear-gradient(to_top,rgb(11_23_48/.8),transparent)]" /><div className="wide relative pb-9"><h1 className="shade max-w-[18ch] text-t1">{title}</h1>{text && <p className="shade mt-3 max-w-[48ch] text-[clamp(19px,1.55vw,23px)] font-[600] leading-[1.42]">{text}</p>}</div></div>
      <div data-cover className="over on-paper relative"><div className="wide pb-20 pt-14">{children}</div></div>
    </>
  )
}
const Sites = ({ title, text, list }: { title: string; text: string; list: Spot[] }) => list.length === 0 ? null : (
  <section className="mt-14 first:mt-0"><h2 className="text-t3">{title}</h2>{text && <p className="mt-2 max-w-[60ch]">{text}</p>}
    <ul className="mt-5 border-b">{list.map(s => <li key={s.id} className="border-t py-5">
      <div className="flex items-baseline justify-between gap-x-6 gap-y-1 max-sm:flex-col max-sm:items-start"><h3 className="text-[29px]">{s.name}</h3>{s.open && s.link ? <Out className="link font-[700] pointer-coarse:py-2" href={s.link}>See dates on Airbnb<span className="sr-only"> for {s.name}</span></Out> : <p className="font-[600] text-mute">Not available right now</p>}</div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-[1fr_1fr_1.15fr_1.4fr]">{([['Guests', s.guests], ['Pets', s.pets], ['Check out', s.out], ['Rating', s.rating]] as const).map(([l, v]) => v && <div key={l}><dt className="text-[16.5px] leading-tight text-mute">{l}</dt><dd className="mt-0.5 font-[600] leading-snug">{v}</dd></div>)}</dl>
      {s.note && <p className="mt-3 text-[17.5px] leading-snug text-mute">{s.note}</p>}
    </li>)}</ul>
  </section>
)
const Bits = ({ title, list }: { title: string; list: string[] }) => list.length === 0 ? null : <section><h3 className="text-[29px]">{title}</h3><Lines list={list} className="mt-3" /></section>
export function Camping() {
  const { camping: k, spots } = useContent()
  return (
    <Sheet scene="camping" place="plan" title="RV and tent camping" text={k.intro}>
      <div className="grid gap-x-[7%] gap-y-14 lg:grid-cols-[1.45fr_1fr]">
        <div><Sites title="Tent sites" text={k.tent} list={spots.filter(s => s.type === 'tent')} /><Sites title="RV lots" text={k.rv} list={spots.filter(s => s.type === 'rv')} /></div>
        <div className="grid content-start gap-12">
          <section><h2 className="text-t3">Coming for a launch?</h2><p className="mt-3 max-w-[48ch]">{k.note}</p></section>
          {k.host && <section><h2 className="text-t3">Your host</h2><p className="mt-3 max-w-[48ch]">{k.host}</p></section>}
        </div>
      </div>
      <section className="mt-20"><h2 className="text-t2">At the campsite</h2><p className="mt-3 max-w-[60ch]">This is dry camping. Come with everything you need.</p><div className="mt-7 grid gap-x-[5%] gap-y-11 md:grid-cols-3"><Bits title="What is here" list={k.here} /><Bits title="What is not here" list={k.not} /><Bits title="What to bring" list={k.bring} /></div></section>
      {k.rules.length > 0 && <section className="mt-20"><h2 className="text-t2">Camping rules</h2><Facts list={k.rules} className="mt-6 max-w-[980px]" /><p className="mt-6"><a className="link font-[600]" href="#rules">Launch rules and directions</a></p></section>}
    </Sheet>
  )
}
export function Rules() {
  const { rules, contact: k } = useContent(), groups = [...new Set(rules.map(r => r.group || 'Rules'))]
  return (
    <Sheet scene="rules" place="story" p={2} title="Rules and directions">
      <div className="grid gap-x-[7%] gap-y-14 lg:grid-cols-[1.4fr_1fr]">
        <div>{groups.map(g => <section key={g} className="mt-14 first:mt-0"><h2 className="text-t3">{g}</h2><Facts list={rules.filter(r => (r.group || 'Rules') === g)} className="mt-4" /></section>)}</div>
        <div className="grid content-start gap-12">
          <section><h2 className="text-t3">Directions</h2><address className="mt-4 text-[23px] font-[600] not-italic leading-snug">{k.street}<br />{k.city}</address><p className="mt-3 max-w-[46ch]">{k.arrive}</p><Out className="btn mt-5" href={k.map}>Open in Google Maps</Out></section>
          {k.closure && <section><h2 className="text-t3">Road closures</h2><p className="mt-3 max-w-[46ch]">{k.closure}</p></section>}
          <section><h2 className="text-t3">Questions</h2><p className="mt-3">Call <a className="link font-[700]" href={tel(k.phone)}>{k.phone}</a>{k.email && <> or email <a className="link font-[700]" href={'mailto:' + k.email}>{k.email}</a></>}.</p></section>
        </div>
      </div>
    </Sheet>
  )
}
export function Waiver() {
  const { waiver: w, contact: k } = useContent()
  return <Sheet scene="waiver" place="story" p={3} rise={0.03} title={w.title}><p className="max-w-[56ch] text-[clamp(20px,1.7vw,25px)] leading-[1.42]">{w.text}</p>{w.link && <Out className="btn mt-6" href={w.link}>Open the waiver form</Out>}<div className="mt-14 grid gap-x-[7%] gap-y-12 lg:grid-cols-[1fr_1.3fr]">{w.needs.length > 0 && <section><h2 className="text-t3">What the form asks for</h2><Lines list={w.needs} className="mt-4" /></section>}{w.terms.length > 0 && <section><h2 className="text-t3">What you agree to</h2><Lines list={w.terms} className="mt-4" /><p className="mt-4 text-[17px] text-mute">This is a short summary. Read the full terms in the form before you send it.</p></section>}</div><p className="mt-12">Questions? Call <a className="link font-[700]" href={tel(k.phone)}>{k.phone}</a>.</p></Sheet>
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
