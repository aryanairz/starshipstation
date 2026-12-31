import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { called, changes, share } from '../lib/changes'
import { content, mend, save, unread, useContent, type Content, type Photo, type Quote, type Rating, type Rule, type Spot, type Ticket } from '../lib/content'
import { file as pic } from '../lib/file'
import { keep as session } from '../lib/keep'
import { server } from '../lib/server'
import { usd, whenText } from '../lib/when'
import { Guard } from '../ui/Guard'
import { cx, Logo } from '../ui/kit'
import { Rescue, Undo } from './Undo'
const TABS = [['launch', 'Next launch'], ['tickets', 'Ticket types'], ['camping', 'Camping'], ['home', 'Home page'], ['rules', 'Rules'], ['waiver', 'Waiver'], ['contact', 'Contact and address'], ['photos', 'Gallery'], ['legal', 'Privacy and terms'], ['undo', 'Undo'], ['backup', 'Backup']] as const
type Tab = (typeof TABS)[number][0]
let kept: Content | null = session.get('draft') // edits that are not saved yet, so looking at the site and coming back does not lose them

/* ---------- form pieces ---------- */
const Hint = ({ children }: { children: ReactNode }) => <span className="mt-1 block text-[16px] leading-snug text-mute">{children}</span>
type TextProps = { label: string; value: string; on: (v: string) => void; hint?: ReactNode; area?: boolean; type?: string; placeholder?: string; className?: string }
function Text({ label, value, on, hint, area, type = 'text', placeholder, className }: TextProps) {
  const link = type === 'url', fix = () => { if (link && value.trim() && !/^(https?:|mailto:|tel:)/.test(value.trim())) on('https://' + value.trim()) }
  return <label className={cx('block', className)}><span className="mb-1 block text-[17px] font-[600]">{label}</span>{area ? <textarea className="field" rows={3} value={value} placeholder={placeholder} onChange={e => on(e.target.value)} /> : <input className="field" type={link ? 'text' : type} inputMode={link ? 'url' : undefined} value={value} placeholder={placeholder} onChange={e => on(e.target.value)} onBlur={fix} />}{hint && <Hint>{hint}</Hint>}</label>
}
/** A list of short lines, one per row of the box. */
const Lines = ({ label, value, on }: { label: string; value: string[]; on: (v: string[]) => void }) => { const [s, set] = useState(value.join('\n')); useEffect(() => { if (s.split('\n').map(x => x.trim()).filter(Boolean).join('\n') !== value.join('\n')) set(value.join('\n')) }, [value]); return <label className="block"><span className="mb-1 block text-[17px] font-[600]">{label}</span><textarea className="field" rows={6} value={s} onChange={e => { set(e.target.value); on(e.target.value.split('\n').map(x => x.trim()).filter(Boolean)) }} /><Hint>One per line.</Hint></label> }
/** A number that can be cleared while typing. An empty box means `empty`. */
function Num({ label, value, on, empty, money, hint, placeholder }: { label: string; value: number | null; on: (v: number | null) => void; empty: number | null; money?: boolean; hint?: string; placeholder?: string }) {
  const show = (v: number | null) => (v == null ? '' : money ? String(v) : String(v)), [s, set] = useState(show(value)); useEffect(() => { if ((s === '' ? empty : +s) !== value) set(show(value)) }, [value])
  return <label className="block"><span className="mb-1 block text-[17px] font-[600]">{label}</span><span className="relative block">{money && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute">$</span>}<input className={cx('field tabular-nums', money && '!pl-8')} type="number" min="0" step={money ? '0.01' : '1'} inputMode={money ? 'decimal' : 'numeric'} value={s} placeholder={placeholder} onChange={e => { const v = e.target.value; set(v); on(v === '' ? empty : Math.max(0, money ? Math.round(+v * 100) / 100 : Math.floor(+v))) }} /></span>{hint && <Hint>{hint}</Hint>}</label>
}
const Check = ({ label, value, on, hint }: { label: string; value: boolean; on: (v: boolean) => void; hint?: string }) => <label className="flex cursor-pointer items-start gap-3 py-1"><input type="checkbox" className="mt-[3px] h-[22px] w-[22px] shrink-0 accent-[var(--rose)]" checked={value} onChange={e => on(e.target.checked)} /><span><span className="font-[600]">{label}</span>{hint && <Hint>{hint}</Hint>}</span></label>
const Pick = ({ label, value, on, options }: { label: string; value: string; on: (v: string) => void; options: [string, string][] }) => <label className="block"><span className="mb-1 block text-[17px] font-[600]">{label}</span><select className="field" value={value} onChange={e => on(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
/** A list the owner can add to, reorder and delete from. What was deleted last can be put back right where it was. */
function List<T>({ items, on, name, add, empty, children }: { items: T[]; on: (v: T[]) => void; name: (t: T, i: number) => string; add?: { label: string; make: () => T }; empty: string; children: (t: T, up: (p: Partial<T>) => void) => ReactNode }) {
  const move = (i: number, d: number) => { const a = [...items], [x] = a.splice(i, 1); a.splice(i + d, 0, x); on(a); setCut(null) }, [cut, setCut] = useState<{ i: number; t: T } | null>(null), small = 'min-h-[44px] rounded-[6px] px-3 text-[16px] font-[600] hover:bg-well disabled:opacity-35 disabled:hover:bg-transparent'
  const gone = cut && <li key="gone" className="flex items-center justify-between gap-4 border-t py-3"><span role="status" className="min-w-0 break-words text-mute">Deleted: {name(cut.t, cut.i)}</span><button type="button" autoFocus className={cx(small, 'text-rose')} onClick={() => { on([...items.slice(0, cut.i), cut.t, ...items.slice(cut.i)]); setCut(null) }}>Undo</button></li>
  return (
    <div>
      {items.length === 0 && <p className="border-y py-5 text-mute">{empty}</p>}
      <ul>{items.flatMap((t, i) => [cut?.i === i && gone, <li key={(t as { id?: string }).id ?? i} className="border-t pb-3 pt-6"><div className="grid gap-4">{children(t, p => on(items.map((x, k) => (k === i ? { ...x, ...p } : x))))}</div><div className="-mx-3 mt-2 flex flex-wrap" role="group" aria-label={name(t, i)}><button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)}>Move up</button><button type="button" className={small} disabled={i === items.length - 1} onClick={() => move(i, 1)}>Move down</button><button type="button" className={cx(small, 'ml-auto text-rose')} onClick={() => { on(items.filter((_, k) => k !== i)); setCut({ i, t }) }}>Delete</button></div></li>])}{cut && cut.i >= items.length && gone}</ul>
      {add && <button type="button" className="btn alt mt-5" onClick={() => { on([...items, add.make()]); setCut(null) }}>{add.label}</button>}
    </div>
  )
}
const Part = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => <section className="mt-12 first:mt-0"><h2 className="text-t3">{title}</h2>{text && <p className="mt-1.5 max-w-[60ch] text-mute">{text}</p>}<div className="mt-5 grid gap-5">{children}</div></section>
/** Titles with a text: rules, facts, and the sections of the privacy and terms pages. */
const Titled = ({ items, on, what, group }: { items: Rule[]; on: (v: Rule[]) => void; what: string; group?: boolean }) => <List<Rule> items={items} on={on} name={r => r.title || 'New ' + what} empty="There is nothing here yet." add={{ label: 'Add a ' + what, make: () => ({ title: '', text: '', ...(group && items.length ? { group: items[items.length - 1].group } : {}) }) }}>{(r, set) => <>{group ? <div className="grid gap-4 sm:grid-cols-2"><Text label="Title" value={r.title} on={v => set({ title: v })} /><Text label="Section" value={r.group ?? ''} on={v => set({ group: v })} /></div> : <Text label="Title" value={r.title} on={v => set({ title: v })} />}<Text label="Text" area value={r.text} on={v => set({ text: v })} /></>}</List>
const id = () => 'n' + Date.now().toString(36)
/** Photos from a phone are several megabytes, so they are made smaller before they are kept. */
async function shrink(f: File): Promise<Photo> { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); return { src: c.toDataURL('image/jpeg', 0.8), w: c.width, h: c.height, alt: '' } }

/* ---------- the page ---------- */
/** Where the pictures of the site are, seen from this page. */
const rootOf = (site: string) => (site.startsWith('#') ? './' : site)
/** If something in the content breaks this page, the way back to an earlier version still works. */
export default function Admin({ site }: { site: string }) { return <Guard or={<Rescue root={rootOf(site)} />}><Editor site={site} /></Guard> }
function Editor({ site }: { site: string }) {
  const live = useContent(), [d, setD] = useState<Content>(() => (kept ? share(live, mend(kept).c) : live)), [tab, setTab] = useState<Tab>('launch'), [note, setNote] = useState(''), [bad, setBad] = useState(''), [sure, setSure] = useState(false), touched = useRef(!!kept), file = useRef<HTMLInputElement>(null), head = useRef<HTMLElement>(null)
  // busy: what is going on right now. back: the draft from before it was replaced as a whole, for the Undo button next to the message.
  const [busy, setBusy] = useState(''), [back, setBack] = useState<{ text: string; to?: Content } | null>(null), newest = useRef(d), use = (c: Content) => { newest.current = c; setD(c) }
  useEffect(() => { document.title = 'Admin, Starship Station'; if (!touched.current) use(live) }, [live])
  const diff = useMemo(() => changes(live, d), [live, d]), dirty = touched.current && diff.length > 0
  useEffect(() => { kept = dirty ? d : null; session.set('draft', kept); if (!dirty) return; const stop = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', stop); return () => removeEventListener('beforeunload', stop) }, [d, dirty])
  // every edit starts from the newest draft, never from the one on screen when something slow began, so typing is not lost while pictures are added
  const edit = (f: (d: Content) => Content) => { touched.current = true; setNote(''); setBad(''); setBack(null); use(f(newest.current)) }, up = <K extends keyof Content>(k: K, p: Partial<Content[K]>) => edit(d => ({ ...d, [k]: { ...(d[k] as object), ...p } as Content[K] })), all = <K extends keyof Content>(k: K) => (v: Content[K]) => edit(d => ({ ...d, [k]: v }))
  /** Replaces the whole draft, with a way back. null: there was nothing to put back. No text: only an edit that was not on the site yet is undone. */
  const swap = (f: (d: Content) => Content | null, text: string) => { const to = newest.current, c = f(to); if (!c) { setBack({ text: 'That is already undone, or it was changed again after that. To get it back, go back to the version before it.' }); return } edit(() => share(live, c)); setBack({ text: !text ? 'Undone.' : text + (changes(live, c).length ? ' Press Save changes to use it on the site.' : ''), to }) }
  const keep = async () => {
    const sent = d; setBusy('Saving'); setBack(null)
    try { await save(sent); if (newest.current === sent) touched.current = false; setNote('Saved'); setBad('') } catch (e) { console.error(e); const n = (e as Error)?.name ?? ''; setBad(/quota/i.test(n) && sent.photos.some(p => p.src.startsWith('data:')) ? 'Could not save. This browser has no room left for your pictures. Delete one and try again.' : 'Could not save. Try again. Your changes are still here.') }
    setBusy('')
  }
  const open = (t: Tab) => { setTab(t); setSure(false); head.current?.scrollIntoView({ block: 'start' }) }
  const addPhotos = async (list: File[]) => { const no: string[] = []; for (const [i, f] of list.entries()) { setBusy(list.length > 1 ? `Adding picture ${i + 1} of ${list.length}` : 'Adding the picture'); try { const p = await shrink(f); edit(d => ({ ...d, photos: [...d.photos, p] })) } catch { no.push(f.name) } } setBusy(''); if (no.length) setBad('These files could not be opened: ' + no.join(', ') + '. Use JPG or PNG files.') }
  const backup = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(live, null, 2)], { type: 'application/json' })); a.download = 'starship-station-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  const restore = async (f?: File) => { if (!f) return; try { const v = JSON.parse(await f.text()); if (!v || typeof v !== 'object' || !v.launch || !Array.isArray(v.tickets)) throw 0; const { c, lost } = mend(v); swap(() => c, 'Backup opened.' + (lost.length ? ' These parts could not be read: ' + lost.map(called).join(', ') + '.' : '')) } catch { setBad('That file is not a backup from this page.') } }
  const L = d.launch, H = d.home, K = d.contact, stop = (k: keyof Content['home'], title: string, text?: string) => <Part key={k} title={title} text={text}><Text label="Heading" value={H[k].title} on={v => up('home', { [k]: { ...H[k], title: v } })} /><Text label="Text" area value={H[k].text} on={v => up('home', { [k]: { ...H[k], text: v } })} /></Part>
  const VIEW: Record<Tab, ReactNode> = {
    launch: <>
      <Part title="Next launch">
        <Text label="Launch name" value={L.name} on={v => up('launch', { name: v })} />
        <div className="grid gap-5 sm:grid-cols-2"><Text label="Date" type="date" value={L.date} on={v => up('launch', { date: v })} hint="Leave empty if there is no date yet." /><Text label="Time" type="time" value={L.time} on={v => up('launch', { time: v })} /></div>
        <Check label="This date is an estimate" value={L.estimated} on={v => up('launch', { estimated: v })} hint="Turn this off once the official date is announced." />
        <Text label="Note under the date" area value={L.note} on={v => up('launch', { note: v })} hint="Only shown while the date is an estimate." />
        <p className="rounded-[6px] bg-well px-4 py-3"><b className="font-[700]">Visitors see:</b> {L.name}. {whenText(L)}.</p>
      </Part>
      <Part title="Ticket sales">
        <Check label="Tickets are on sale" value={L.selling} on={v => up('launch', { selling: v })} hint="When this is off, the tickets page shows your phone number instead of the order form." />
        <Text label="Checkout link" type="url" value={L.buyLink} on={v => up('launch', { buyLink: v })} hint="If you sell tickets on another website, paste the link here and the order button will open it. Leave empty to use the form on this site." />
      </Part>
      <Part title="Message at the top of every page" text="Use this for news such as a new launch date or a closed road.">
        <Check label="Show the message" value={d.notice.on} on={v => up('notice', { on: v })} />
        <Text label="Message" value={d.notice.text} on={v => up('notice', { text: v })} placeholder="The launch moved to Friday. Your tickets are still good." />
      </Part>
    </>,
    tickets: <><Part title="Ticket types" text="These are the prices on the home page and the tickets page.">
      <List<Ticket> items={d.tickets} on={all('tickets')} name={t => t.name || 'New ticket'} empty="There are no tickets yet." add={{ label: 'Add a ticket type', make: () => ({ id: id(), name: '', note: '', price: 0, fee: 0, left: null, kind: 'adult' }) }}>{(t, set) => <>
        <div className="grid gap-4 sm:grid-cols-2"><Text label="Name" value={t.name} on={v => set({ name: v })} /><Text label="Note" value={t.note} on={v => set({ note: v })} /></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4"><Num label="Price" money value={t.price} empty={0} on={v => set({ price: v ?? 0 })} /><Num label="Fee" money value={t.fee} empty={0} on={v => set({ fee: v ?? 0 })} /><Num label="How many left" value={t.left} empty={null} on={v => set({ left: v })} placeholder="No limit" /><Pick label="Type" value={t.kind} on={v => set({ kind: v as Ticket['kind'] })} options={[['adult', 'Adult'], ['kid', 'Kid'], ['vehicle', 'Vehicle parking'], ['night', 'Extra night']]} /></div>
        <p className="text-[16px] text-mute">Visitors pay {usd(Math.round((t.price + t.fee) * 100) / 100)}{t.left === 0 && '. Shown as sold out'}.</p></>}</List></Part>
      <Part title="Under the order form" text="The second list also shows after someone orders."><Lines label="What a ticket covers" value={d.buying.covers} on={v => up('buying', { covers: v })} /><Lines label="Before you come" value={d.buying.before} on={v => up('buying', { before: v })} /></Part>
    </>,
    camping: <>
      <Part title="Camping page"><Text label="Text at the top" area value={d.camping.intro} on={v => up('camping', { intro: v })} /><Text label="Note about launches" area value={d.camping.note} on={v => up('camping', { note: v })} /><Text label="About the host" area value={d.camping.host} on={v => up('camping', { host: v })} hint="Leave empty to hide it." /></Part>
      <Part title="Campsites and RV lots"><Text label="Text above the tent sites" area value={d.camping.tent} on={v => up('camping', { tent: v })} /><Text label="Text above the RV lots" area value={d.camping.rv} on={v => up('camping', { rv: v })} /><List<Spot> items={d.spots} on={all('spots')} name={s => s.name || 'New site'} empty="There are no sites yet." add={{ label: 'Add a site', make: () => ({ id: id(), name: '', type: 'tent', note: '', link: '', open: true }) }}>{(s, set) => <>
        <div className="grid gap-4 sm:grid-cols-2"><Text label="Name" value={s.name} on={v => set({ name: v })} /><Pick label="Type" value={s.type} on={v => set({ type: v as Spot['type'] })} options={[['tent', 'Tent site'], ['rv', 'RV lot']]} /></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4"><Text label="Guests" value={s.guests ?? ''} on={v => set({ guests: v })} /><Text label="Pets" value={s.pets ?? ''} on={v => set({ pets: v })} /><Text label="Check out" value={s.out ?? ''} on={v => set({ out: v })} /><Text label="Rating" value={s.rating ?? ''} on={v => set({ rating: v })} /></div>
        <Text label="Note" value={s.note} on={v => set({ note: v })} />
        <Text label="Airbnb link" type="url" value={s.link} on={v => set({ link: v })} /><Check label="Open for booking" value={s.open} on={v => set({ open: v })} /></>}</List></Part>
      <Part title="At the campsite"><Lines label="What is here" value={d.camping.here} on={v => up('camping', { here: v })} /><Lines label="What is not here" value={d.camping.not} on={v => up('camping', { not: v })} /><Lines label="What to bring" value={d.camping.bring} on={v => up('camping', { bring: v })} /></Part>
      <Part title="Camping rules"><Titled what="rule" items={d.camping.rules} on={v => up('camping', { rules: v })} /></Part>
    </>,
    home: <>{stop('intro', 'First screen')}{stop('view', 'The view')}{stop('camp', 'Camping')}{stop('road', 'Road closure')}{stop('catch', 'Launch and catch')}{stop('sound', 'Sound')}{stop('tickets', 'Prices', 'The price list itself comes from Ticket types.')}
      <Part title="About" text="This is under the 3D view. In the lists, each new line is its own item."><Text label="Heading" value={d.about.title} on={v => up('about', { title: v })} /><Text label="Text" area value={d.about.text} on={v => up('about', { text: v })} /><Titled what="list" items={d.about.facts} on={v => up('about', { facts: v })} /></Part>
      <Part title="Reviews" text="Only use real reviews. With no ratings and no reviews, this part is hidden."><Text label="Heading" value={d.reviews.title} on={v => up('reviews', { title: v })} /><Text label="Text" area value={d.reviews.text} on={v => up('reviews', { text: v })} /></Part>
      <Part title="Ratings"><List<Rating> items={d.reviews.ratings} on={v => up('reviews', { ratings: v })} name={r => r.text || 'New rating'} empty="There are no ratings yet." add={{ label: 'Add a rating', make: () => ({ score: '', text: '', link: '' }) }}>{(r, set) => <><div className="grid gap-4 sm:grid-cols-[110px_1fr]"><Text label="Score" value={r.score} on={v => set({ score: v })} /><Text label="Where it is from" value={r.text} on={v => set({ text: v })} /></div><Text label="What it is for" value={r.note ?? ''} on={v => set({ note: v })} /><Text label="Link to the reviews" type="url" value={r.link} on={v => set({ link: v })} /></>}</List></Part>
      <Part title="Guest reviews" text="These move across the home page. Ten to fifteen works well. Use the guest's own words. You can cut parts out, but do not reword them."><List<Quote> items={d.reviews.quotes} on={v => up('reviews', { quotes: v })} name={q => q.name || 'New review'} empty="There are no reviews yet." add={{ label: 'Add a review', make: () => ({ name: '', text: '', from: '' }) }}>{(q, set) => <><div className="grid gap-4 sm:grid-cols-2"><Text label="Name" value={q.name} on={v => set({ name: v })} placeholder="John D." /><Text label="Website" value={q.from} on={v => set({ from: v })} placeholder="Google" /></div><Text label="What they said" area value={q.text} on={v => set({ text: v })} hint="Quotation marks are added for you." /></>}</List></Part>
    </>,
    rules: <Part title="Rules" text="Rules with the same section are shown together."><Titled what="rule" group items={d.rules} on={all('rules')} /></Part>,
    waiver: <Part title="Waiver"><Text label="Heading" value={d.waiver.title} on={v => up('waiver', { title: v })} /><Text label="Text" area value={d.waiver.text} on={v => up('waiver', { text: v })} /><Text label="Link to the waiver form" type="url" value={d.waiver.link} on={v => up('waiver', { link: v })} /><Lines label="What the form asks for" value={d.waiver.needs} on={v => up('waiver', { needs: v })} /><Lines label="What people agree to, in short" value={d.waiver.terms} on={v => up('waiver', { terms: v })} /></Part>,
    contact: <>
      <Part title="Contact"><div className="grid gap-5 sm:grid-cols-2"><Text label="Phone" type="tel" value={K.phone} on={v => up('contact', { phone: v })} /><Text label="Email" type="email" value={K.email} on={v => up('contact', { email: v })} hint="Leave empty to hide it." /></div></Part>
      <Part title="Address and directions"><div className="grid gap-5 sm:grid-cols-2"><Text label="Street" value={K.street} on={v => up('contact', { street: v })} /><Text label="City, state and ZIP" value={K.city} on={v => up('contact', { city: v })} /></div><Text label="Google Maps link" type="url" value={K.map} on={v => up('contact', { map: v })} /><Text label="How to get here" area value={K.arrive} on={v => up('contact', { arrive: v })} /><Text label="Road closures" area value={K.closure} on={v => up('contact', { closure: v })} hint="Leave empty to hide it." /></Part>
      <Part title="Social media" text="Leave a link empty to hide it."><Text label="Facebook" type="url" value={K.facebook} on={v => up('contact', { facebook: v })} /><Text label="X" type="url" value={K.x} on={v => up('contact', { x: v })} /><Text label="YouTube" type="url" value={K.youtube} on={v => up('contact', { youtube: v })} /></Part>
    </>,
    photos: <Part title="Gallery" text="The gallery is at the bottom of the home page. With no pictures, it is hidden.">
      <Text label="Heading" value={d.gallery.title} on={v => up('gallery', { title: v })} /><Text label="Text under the heading" value={d.gallery.note} on={v => up('gallery', { note: v })} hint="Leave empty to hide it." />
      <label className="btn alt w-max cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink">Add pictures<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { void addPhotos([...(e.target.files ?? [])]); e.target.value = '' }} /></label>
      <List<Photo> items={d.photos} on={all('photos')} name={(_, i) => 'Picture ' + (i + 1)} empty="There are no pictures yet.">{(p, set) => <div className="grid items-start gap-4 sm:grid-cols-[220px_1fr]"><img src={pic(p.src, rootOf(site))} alt="" className="w-full rounded-[6px]" /><Text label="What is in the picture" value={p.alt} on={v => set({ alt: v })} hint="Read out loud to people who cannot see it." /></div>}</List></Part>,
    legal: <>{([['privacy', 'Privacy policy'], ['terms', 'Terms']] as const).map(([k, name]) => <Part key={k} title={name} text={k === 'privacy' ? 'Write {phone} where your phone number should go. Web addresses turn into links. A new line starts a new paragraph.' : undefined}>
        <Text label="Last updated" type="date" value={d[k].updated} on={v => up(k, { updated: v })} /><Text label="Text at the top" area value={d[k].intro} on={v => up(k, { intro: v })} />
        <Titled what="section" items={d[k].parts} on={v => up(k, { parts: v })} /></Part>)}</>,
    undo: <Undo live={live} diff={touched.current ? diff : []} root={rootOf(site)} set={swap} />,
    backup: <>
      <Part title="Download a backup" text="Saves everything that is on the site now to a file on your computer."><button type="button" className="btn alt w-max" onClick={backup}>Download backup</button></Part>
      <Part title="Open a backup" text="Loads a backup file. Nothing changes on the site until you press Save changes."><button type="button" className="btn alt w-max" onClick={() => file.current?.click()}>Choose a file</button><input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={e => { void restore(e.target.files?.[0]); e.target.value = '' }} /></Part>
      <Part title="Start over" text="Puts back the original text, prices, links and pictures on the site right away. You can take that back on the Undo page.">{sure ? <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn" onClick={async () => { try { await save(null); touched.current = false; use(content()); setSure(false); setNote('Original content is back') } catch { setBad('Could not start over. Try again.') } }}>Yes, start over</button><button type="button" className="btn alt" onClick={() => setSure(false)}>Cancel</button></div> : <button type="button" className="btn alt w-max" onClick={() => setSure(true)}>Start over</button>}</Part>
    </>,
  }
  return (
    <div className="on-paper min-h-screen">
      <header className="sticky top-0 z-20 border-b bg-paper"><div className="mx-auto flex min-h-[68px] max-w-[1120px] items-center gap-x-4 px-5 max-sm:gap-x-2.5"><Logo className="h-[38px] shrink-0" /><h1 className="text-[28px] max-[389px]:sr-only">Admin</h1>
        <p role="status" className={cx('ml-auto text-right text-[16px] leading-tight max-sm:sr-only', note ? 'font-[600]' : 'text-mute')}>{busy || note || (dirty ? 'Not saved yet' : '')}</p><a className="btn alt sm whitespace-nowrap max-sm:ml-auto" href={site}>View site</a><button type="button" className="btn sm" disabled={!dirty || busy === 'Saving'} onClick={keep}>Save<span className="max-sm:hidden">&nbsp;changes</span></button></div></header>
      {bad && <p role="alert" className="sticky top-[68px] z-20 bg-rose px-5 py-2.5 text-center font-[600] text-white">{bad}</p>}
      {!bad && (back || busy || note) && <div role="status" className={cx('sticky top-[68px] z-20 flex items-center justify-center gap-5 bg-ink px-5 py-1.5 text-white', !back && 'sm:hidden')}><p className="py-1.5 font-[600] leading-snug">{busy ? busy + '. Stay on this page.' : back?.text ?? note}</p>{!busy && back?.to && <button type="button" className="link min-h-[44px] shrink-0 px-1 font-[700] focus-visible:!outline-white" onClick={() => { const to = back.to!; edit(() => to) }}>Undo</button>}</div>}
      <div className="mx-auto grid max-w-[1120px] gap-x-14 px-5 pb-28 pt-8 lg:grid-cols-[210px_1fr]">
        <nav aria-label="What to edit" className="self-start max-lg:hidden lg:sticky lg:top-[100px]"><ul>{TABS.map(([k, l]) => <li key={k}><button type="button" onClick={() => open(k)} aria-current={tab === k ? 'true' : undefined} className={cx('block min-h-[42px] w-full rounded-[6px] px-3 text-left font-[600]', tab === k ? 'bg-ink text-white' : 'hover:bg-well')}>{l}</button></li>)}</ul></nav>
        <nav aria-label="What to edit, small screens" className="mb-9 lg:hidden"><Pick label="What to edit" value={tab} on={v => open(v as Tab)} options={TABS.map(([k, l]) => [k, l])} /></nav>
        <main ref={head} className="min-w-0 max-w-[760px] scroll-mt-[100px]">
          {unread().length > 0 && !touched.current && <div role="alert" className="mb-9 rounded-[6px] bg-well px-4 py-4"><p className="font-[700]">Part of what was saved could not be read</p><p className="mt-1">Check this, then save it again: {unread().map(called).join(', ')}. Or go back to an earlier version.</p>{tab !== 'undo' && <button type="button" className="btn sm mt-3" onClick={() => open('undo')}>Open Undo</button>}</div>}
          {!server && <p className="mb-9 rounded-[6px] border px-4 py-3 text-[16px] leading-snug">Until the site is connected to its server, what you save here shows only in this browser.</p>}
          {VIEW[tab]}
        </main>
      </div>
    </div>
  )
}
