import { useEffect } from 'react'
import { useContent, type Rule } from '../lib/content'
import { FLAT, SHIP, TOP } from '../lib/name'
import { world, type Place } from '../world/store'
export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')
/** The name with the ship standing in for the I. Same drawing as the 3D letters on the first screen. */
export const Logo = ({ className, tall }: { className?: string; tall?: boolean }) => { const f = FLAT[tall ? 'tall' : 'wide']; return <svg viewBox={`${f.x0 - 0.5} -0.5 ${f.x1 - f.x0 + 1} ${TOP + 1.6}`} className={className} aria-hidden="true"><path d={f.d} fill="currentColor" fillRule="evenodd" /><path d={SHIP} fill="currentColor" /></svg> }
/** Plus and minus, for choosing how many. */
export function Count({ value, max = 99, label, onChange }: { value: number; max?: number; label: string; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center" role="group" aria-label={label}>
      <button type="button" className="step" aria-label={'One less: ' + label} disabled={value <= 0} onClick={() => onChange(value - 1)}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
      <output className="w-[40px] text-center text-[19px] font-[700] tabular-nums" aria-live="polite">{value}</output>
      <button type="button" className="step" aria-label={'One more: ' + label} disabled={value >= max} onClick={() => onChange(value + 1)}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
    </div>
  )
}
/** Tells the 3D view what this page looks at. */
export function useScene(scene: string, place: Place, p = 0, rise = 0) { useEffect(() => { world.scene = scene; world.rise = rise; world.place = place; world.tp = p; world.stage = Math.round(p); world.go = 0; world.party = null; world.emit() }, []) }
/** Opens another site in a new tab, and says so to screen readers. */
export const Out = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={className}>{children}<span className="sr-only"> (opens in a new tab)</span></a>
export const tel = (p: string) => 'tel:+1' + p.replace(/\D/g, '').replace(/^1/, '')
/** Text the owner can edit. A new line starts a new paragraph, {phone} turns into the phone number, and web addresses turn into links. */
export function Say({ text }: { text: string }) {
  const { contact: k } = useContent()
  return <>{text.split('\n').filter(l => l.trim()).map((l, i) => <p key={i}>{l.split(/(https?:\/\/\S+|\{phone\})/).map((s, j) => s === '{phone}' ? <a key={j} className="link whitespace-nowrap font-[600]" href={tel(k.phone)}>{k.phone}</a> : /^https?:/.test(s) ? <Out key={j} className="link long" href={s}>{s.replace(/^https?:\/\/(www\.)?/, '')}</Out> : s)}</p>)}</>
}
/** Starts a new line after every sentence, so a rule can be read one step at a time. Short forms such as St. or Dr. do not end a sentence. */
export const steps = (t: string) => t.replace(/(\S+[.!?]) +(?=[A-Z{])/g, (all, word) => /^(St|Dr|Mr|Mrs|Ms|Jr|[A-Z])\.$/.test(word) ? all : word + '\n')
/** A group of facts: a strong line, and the heading under it. */
export const GROUP = 'border-t-[3px] !border-ink pt-4'
/** Short lines with a rule between them. */
export const Lines = ({ list, className }: { list: string[]; className?: string }) => <ul className={cx('border-b', className)}>{list.map((t, i) => <li key={i} className="border-t py-3">{t}</li>)}</ul>
/** Names on the left, what they mean on the right. On a phone the name stands on top. */
export const Facts = ({ list, className }: { list: Rule[]; className?: string }) => <dl className={className}>{list.map((r, i) => <div key={i} className="grid gap-x-8 gap-y-1.5 border-t py-5 first:border-t-0 sm:grid-cols-[190px_1fr]"><dt className="text-[22px] font-[700] leading-[1.35]">{r.title}</dt><dd className="grid max-w-[62ch] gap-2"><Say text={steps(r.text)} /></dd></div>)}</dl>
