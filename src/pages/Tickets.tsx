import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useContent, type Ticket } from '../lib/content'
import { keep } from '../lib/keep'
import { cents, clearCart, fit, sendOrder, setCount, sum, useCart, wish, type Order } from '../lib/order'
import { server } from '../lib/server'
import { usd, whenText } from '../lib/when'
import { world } from '../world/store'
import { Count, cx, Lines, Out, tel, useScene } from '../ui/kit'
const GROUPS: [string, Ticket['kind'][]][] = [['Tickets', ['adult', 'kid']], ['Vehicle parking', ['vehicle']], ['Extra nights', ['night']]]
const Field = ({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => <label className="block"><span className="mb-1 block text-[17px] font-[600]">{label}</span><input className="field" {...p} /></label>
function Row({ t, cart }: { t: Ticket; cart: Record<string, number> }) {
  const out = t.left === 0, n = fit(t, cart), want = wish(t, cart)
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-t py-3.5">
      <div><p className="font-[700] leading-snug">{t.name}</p>{t.note && <p className="text-[17px] leading-snug text-mute">{t.note}</p>}<p className="mt-0.5 text-[17px] leading-snug tabular-nums"><b className="font-[700]">{usd(cents(t) / 100)}</b>{t.fee > 0 && <span className="text-mute"> with {usd(t.fee)} fee</span>}{t.left != null && !out && <span className={t.left <= 10 ? 'font-[600] text-rose' : 'text-mute'}>, {t.left} left</span>}</p></div>
      {out ? <p className="font-[600] text-mute">Sold out</p> : <Count label={t.name} value={n} max={t.left ?? 99} onChange={v => setCount(t.id, v)} />}
      {want > n && <p role="status" className="col-span-2 mt-2 text-[17px] font-[600] leading-snug text-rose">{out ? 'This sold out, so it was taken off your order.' : `Only ${t.left} left, so your order was changed from ${want} to ${n}.`}</p>}
    </li>
  )
}
/** What to do before the launch. Shown under the order form, and again after someone orders. */
function Before() {
  const { buying: b, waiver: w } = useContent()
  return <><Lines list={b.before} className="mt-4" /><p className="mt-4 flex flex-wrap gap-x-7 gap-y-1">{w.link && <Out className="link font-[600] pointer-coarse:py-2" href={w.link}>Open the waiver form</Out>}<a className="link font-[600] pointer-coarse:py-2" href="#rules">Rules and directions</a></p></>
}
export default function Tickets() {
  const c = useContent(), cart = useCart(), L = c.launch, top = useRef<HTMLHeadingElement>(null), covers = useRef<HTMLElement>(null), [done, setDone] = useState<Order | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [who] = useState<Record<string, string>>(() => keep.get('who') ?? {})
  useScene('tickets', 'camp')
  const by = (k: Ticket['kind']) => c.tickets.filter(t => t.kind === k), num = (k: Ticket['kind']) => by(k).reduce((a, t) => a + fit(t, cart), 0), adults = num('adult'), kids = num('kid'), picked = c.tickets.filter(t => fit(t, cart) > 0), total = sum(c.tickets, cart), online = server || !!L.buyLink
  // the camp next to the form shows who is coming
  const rig = useMemo(() => { const v = by('vehicle').sort((a, b) => a.price - b.price); let r = 0; v.forEach((t, i) => { if (fit(t, cart) > 0) r = v.length < 3 ? i + 1 : Math.min(3, 1 + Math.round((i / (v.length - 1)) * 2)) }); return r }, [cart, c])
  useEffect(() => { const n = adults + kids, beds = [0, 0, 2, 5][rig]; world.party = { adults: Math.min(8, adults), kids: Math.min(6, kids), rig, tents: Math.min(4, Math.ceil(Math.max(0, n - beds) / 3)), dog: false } }, [adults, kids, rig])
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!adults && !kids) { setErr('Add at least one adult or kids ticket.'); return } setErr(''); if (L.buyLink) { open(L.buyLink, '_blank', 'noopener'); return }
    const f = new FormData(e.currentTarget), get = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true)
    try { const o = await sendOrder({ name: get('name'), email: get('email'), phone: get('phone'), launch: L.name, when: whenText(L), items: picked.map(t => ({ name: t.name, count: fit(t, cart), each: cents(t) / 100 })), total }); setDone(o); clearCart(); keep.set('who', null); world.go = performance.now(); scrollTo({ top: 0, behavior: 'smooth' }); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })) } catch { setErr('The order did not go through. Try again, or call ' + c.contact.phone + '.') } setBusy(false)
  }
  // keep showing the group that was booked while the launch plays
  useEffect(() => { if (done) { const q = (n: string) => done.items.filter(i => c.tickets.find(t => t.name === i.name)?.kind === n).reduce((a, i) => a + i.count, 0); const v = by('vehicle').sort((a, b) => a.price - b.price), big = v.reduce((r, t, i) => done.items.some(x => x.name === t.name) ? Math.min(3, i + 1) : r, 0), n = q('adult') + q('kid'); world.party = { adults: Math.min(8, q('adult')), kids: Math.min(6, q('kid')), rig: big, tents: Math.min(4, Math.ceil(Math.max(0, n - [0, 0, 2, 5][big]) / 3)), dog: false } } }, [done, adults, kids, rig])
  const head = <><p className="mt-4 text-[22px] font-[700] leading-snug">{done?.launch ?? L.name}</p><p className="leading-snug">{done?.when ?? whenText(L)}</p></>
  return (
    <div className="pt-[var(--bar)] lg:grid lg:grid-cols-[1fr_minmax(500px,46%)] xl:grid-cols-[1fr_640px]">
      <div className="h-[44svh] lg:h-auto" />
      <div data-cover className="over on-paper min-h-[calc(100svh-72px)] px-[var(--g)] pb-16 pt-9 lg:px-[clamp(28px,3vw,48px)]">
        {done ? (
          <>
            <h1 ref={top} tabIndex={-1} className="text-[clamp(48px,4.9vw,76px)] outline-none">Order {done.number}</h1>{head}
            <ul className="mt-7">{done.items.map(i => <li key={i.name} className="flex justify-between gap-6 border-t py-3"><span>{i.count} × {i.name}</span><span className="tabular-nums">{usd(i.count * i.each)}</span></li>)}<li className="flex head items-baseline justify-between gap-6 border-t py-3 text-[32px]"><span>Total</span><span className="tabular-nums">{usd(done.total)}</span></li></ul>
            <p className="mt-2 text-mute">{done.name}, {done.email}{done.phone && ', ' + done.phone}</p>
            <h2 className="mt-10 text-t3">Before you come</h2>
            <Before />
            <button type="button" className="btn alt mt-9" onClick={() => { setDone(null); world.go = 0; scrollTo({ top: 0 }) }}>Start a new order</button>
          </>
        ) : (
          <>
            <h1 className="text-[clamp(48px,4.9vw,76px)]">Launch tickets</h1>{head}{L.note && L.estimated && <p className="mt-1 max-w-[52ch] text-[17px] leading-snug text-mute">{L.note}</p>}
            {c.buying.covers.length > 0 && <p className="mt-2"><button type="button" className="link text-[18px] font-[600] pointer-coarse:py-2" onClick={() => covers.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>What a ticket covers</button></p>}
            {!L.selling ? <p className="mt-8 rounded-[6px] bg-well px-4 py-4">Tickets are not on sale right now. Call <a className="link font-[700]" href={tel(c.contact.phone)}>{c.contact.phone}</a> with questions.</p> : (
              <form onSubmit={submit} onInput={e => keep.set('who', Object.fromEntries(new FormData(e.currentTarget)))} className="mt-7">
                {GROUPS.map(([title, kinds]) => { const list = c.tickets.filter(t => kinds.includes(t.kind)); return list.length > 0 && <fieldset key={title} className="mt-7 first:mt-0"><legend className="mb-2 text-[29px]">{title}</legend><ul className="border-b">{list.map(t => <Row key={t.id} t={t} cart={cart} />)}</ul></fieldset> })}
                {online && !L.buyLink && <fieldset className="mt-9"><legend className="mb-3 text-[29px]">Your details</legend><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="Full name" name="name" autoComplete="name" defaultValue={who.name} required /></div><Field label="Email" name="email" type="email" autoComplete="email" defaultValue={who.email} required /><Field label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={who.phone} required /></div></fieldset>}
                <div className="mt-9 border-t pt-5" aria-live="polite">
                  {picked.map(t => <p key={t.id} className="flex justify-between gap-6 text-[18px]"><span>{fit(t, cart)} × {t.name}</span><span className="tabular-nums">{usd((cents(t) * fit(t, cart)) / 100)}</span></p>)}
                  <p className={cx('head flex items-baseline justify-between gap-6 text-[36px]', picked.length > 0 && 'mt-3')}><span>Total</span><span className="tabular-nums">{usd(total)}</span></p>
                  {adults + kids > 0 && !rig && by('vehicle').length > 0 && <p className="mt-2 text-[17px] text-mute">You have not added parking. Each vehicle needs a parking ticket.</p>}
                </div>
                {err && <p role="alert" className="mt-4 font-[600] text-rose">{err}</p>}
                {online ? <><button className="btn mt-5 w-full" disabled={busy}>{L.buyLink ? 'Continue to checkout' : 'Place order'}</button>
                <p className="mt-3 text-[17px] text-mute">By ordering you agree to the <a className="link" href="#rules">rules</a>, the <a className="link" href="#terms">terms</a> and the <a className="link" href="#privacy">privacy policy</a>.</p></>
                  : <div className="mt-6 rounded-[6px] bg-well px-4 py-4"><p className="font-[700]">Online ordering is not open yet.</p><p className="mt-0.5">Call <a className="link font-[700]" href={tel(c.contact.phone)}>{c.contact.phone}</a> with questions about tickets.</p></div>}
              </form>)}
            {c.buying.covers.length > 0 && <section ref={covers} className="mt-14 scroll-mt-[calc(var(--bar)+24px)]"><h2 className="text-t3">What a ticket covers</h2><Lines list={c.buying.covers} className="mt-4" /></section>}
            <section className="mt-12"><h2 className="text-t3">Before you come</h2><Before /></section>
          </>
        )}
      </div>
    </div>
  )
}
