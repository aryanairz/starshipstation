import { useEffect, useState } from 'react'
import { changes, type Change } from '../lib/changes'
import { mend, past, save, unread, type Content } from '../lib/content'
import { file } from '../lib/file'
import { keep as session } from '../lib/keep'
import { version, type Version } from '../lib/server'
const at = (ms: number) => { const d = new Date(ms), day = (x: Date) => x.toDateString(), now = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); return day(d) === day(now) ? 'Today, ' + t : day(d) === day(new Date(now.getTime() - 864e5)) ? 'Yesterday, ' + t : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) }) + ', ' + t }
const open = async (v: Version) => mend(await version(v.at)).c, small = '-my-1 min-h-[44px] shrink-0 rounded-[6px] px-3 text-[17px] font-[700] text-rose hover:bg-well'
const Row = ({ text, img, root, onUndo }: { text: string; img?: string; root: string; onUndo?: () => void }) => <li className="flex items-center gap-4 border-t py-2.5">{img && <img src={file(img, root)} alt="" className="h-[52px] w-[78px] shrink-0 rounded-[4px] object-cover" />}<span className="min-w-0 flex-1 break-words leading-snug">{text}</span>{onUndo && <button type="button" className={small} onClick={onUndo} aria-label={'Undo. ' + text}>Undo</button>}</li>
/** Every save, with what changed in it, so one thing or everything can be put back. */
function Versions({ live, root, pick, undo }: { live: Content; root: string; pick: (c: Content, when: string) => void; undo?: (x?: Change) => void }) {
  const [list, setList] = useState<Version[] | null>(null), [bad, setBad] = useState(''), [long, setLong] = useState<number[]>([])
  useEffect(() => { let on = true; past().then(v => on && setList(v), e => { console.error(e); if (on) { setList([]); setBad('This browser does not let the site keep earlier versions. Private windows often block it.') } }); return () => { on = false } }, [live])
  if (!list) return null; if (bad) return <p role="alert" className="border-y py-5 text-mute">{bad}</p>; if (!list.length) return <p className="border-y py-5 text-mute">Nothing has been saved yet. From your first save on, every version is listed here.</p>
  const safe = (f: () => Promise<void>) => () => { f().catch(e => { console.error(e); setBad('That version could not be opened. Reload this page and try again.') }) }
  return <ol className="grid gap-9">{list.map((v, i) => { const all = long.includes(v.at), lines = all ? v.what : v.what.slice(0, 6), before = list[i + 1]; return (
    <li key={v.at}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2"><h3 className="text-[25px]">{at(v.at)}</h3>{i === 0 && undo && !unread().length ? <p className="font-[600] text-mute">On the site now</p> : <button type="button" className="btn alt sm" onClick={safe(async () => pick(await open(v), at(v.at)))} aria-label={'Go back to this: ' + at(v.at)}>Go back to this</button>}</div>
      <ul className="border-b">{v.what.length ? lines.map((t, n) => <Row key={n} text={t} root={root} onUndo={undo && before && !t.startsWith('Start over') ? safe(async () => { const [a, b] = await Promise.all([open(before), open(v)]); undo(changes(a, b).filter(x => x.text === t)[lines.slice(0, n).filter(x => x === t).length]) }) : undefined} />) : <Row text={before ? 'Saved without a change' : 'How it was before that'} root={root} />}</ul>
      {v.what.length > lines.length && <button type="button" className="link mt-1 min-h-[44px] text-[17px] font-[600]" onClick={() => setLong([...long, v.at])}>Show all {v.what.length} changes</button>}
    </li>) })}</ol>
}
/** The Undo page. Everything here goes into the draft first, like any other edit, so the site only changes with Save changes. */
export function Undo({ live, diff, root, set }: { live: Content; diff: Change[]; root: string; set: (f: (draft: Content) => Content | null, say: string) => void }) {
  return (
    <>
      <section><h2 className="text-t3">Not saved yet</h2>
        {diff.length ? <><ul className="mt-5 border-b">{diff.map((x, n) => <Row key={n} text={x.text} img={x.img} root={root} onUndo={() => set(x.back, '')} />)}</ul>{diff.length > 1 && <button type="button" className="btn alt mt-5" onClick={() => set(() => live, 'Everything is back to how it is on the site.')}>Undo all of these</button>}</> : <p className="mt-5 border-y py-5 text-mute">Everything is saved.</p>}
      </section>
      <section className="mt-14"><h2 className="text-t3">Earlier saves</h2><p className="mb-7 mt-1.5 max-w-[60ch] text-mute">Undo one change, or go back to how everything was. The site changes when you press Save changes.</p>
        <Versions live={live} root={root} pick={(c, when) => set(() => c, `This is how it was on ${when.replace(/^(To|Yester)day/, m => m.toLowerCase())}.`.replace('on today', 'today').replace('on yesterday', 'yesterday'))} undo={x => set(d => x?.back(d) ?? null, 'Put back.')} />
      </section>
    </>
  )
}
/** In place of the admin page when it cannot open. */
export function Rescue({ root }: { root: string }) {
  const [bad, setBad] = useState(''), use = async (c: Content) => { try { session.set('draft', null); await save(c); location.reload() } catch { setBad('That did not work. Try again.') } }
  return (
    <main className="on-paper min-h-screen"><div className="mx-auto max-w-[760px] px-5 pb-24 pt-14">
      <h1 className="text-t2">The admin page could not open</h1><p className="mt-4 max-w-[60ch]">Something in the content is not right. Try again without the changes you had not saved, or go back to an earlier version.</p>
      <button type="button" className="btn mt-6" onClick={() => { session.set('draft', null); location.reload() }}>Try again</button>{bad && <p role="alert" className="mt-4 font-[600] text-rose">{bad}</p>}
      <h2 className="mb-6 mt-14 text-t3">Earlier versions</h2><Versions live={null as unknown as Content} root={root} pick={c => void use(c)} />
    </div></main>
  )
}
