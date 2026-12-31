/* Finds what is different between two versions of the content and says it in plain words, for the Undo page. */
import type { Content } from './content'
import { clock, dayText, usd } from './when'
type Bag = Record<string, unknown>
/** back: puts this one thing back the way it was, in any version of the content. null when it is not there any more, or already back. */
export type Change = { text: string; img?: string; back: (c: Content) => Content | null }
const PAGE = { title: 'heading', updated: 'last updated', intro: 'text at the top', parts: 'sections' }, STOP = { title: 'heading', text: 'text' }
/** What the admin page calls everything. */
const NAME: Record<string, [string, Record<string, string>]> = {
  notice: ['Message at the top of every page', { on: '“Show the message”', text: 'message' }],
  launch: ['Next launch', { name: 'launch name', date: 'date', time: 'time', estimated: '“This date is an estimate”', selling: '“Tickets are on sale”', note: 'note under the date', buyLink: 'checkout link' }],
  tickets: ['Ticket types', { name: 'name', note: 'note', price: 'price', fee: 'fee', left: 'how many left', kind: 'type' }],
  spots: ['Campsites and RV lots', { name: 'name', type: 'type', note: 'note', link: 'Airbnb link', open: '“Open for booking”', guests: 'guests', pets: 'pets', out: 'check out', rating: 'rating' }],
  rules: ['Rules', { title: 'title', text: 'text', group: 'section' }], photos: ['Gallery', { alt: 'what is in the picture' }],
  'home.intro': ['Home page, first screen', STOP], 'home.view': ['Home page, the view', STOP], 'home.camp': ['Home page, camping', STOP], 'home.road': ['Home page, road closure', STOP], 'home.catch': ['Home page, launch and catch', STOP], 'home.sound': ['Home page, sound', STOP], 'home.tickets': ['Home page, prices', STOP],
  about: ['Home page, about', { title: 'heading', text: 'text' }], 'about.facts': ['Home page, about', { title: 'title', text: 'text' }],
  reviews: ['Reviews', { title: 'heading', text: 'text' }], 'reviews.ratings': ['Ratings', { score: 'score', text: 'where it is from', link: 'link', note: 'what it is for' }], 'reviews.quotes': ['Guest reviews', { name: 'name', text: 'what they said', from: 'website' }],
  buying: ['Tickets page', { covers: 'what a ticket covers', before: 'before you come' }],
  camping: ['Camping page', { intro: 'text at the top', note: 'note about launches', tent: 'text above the tent sites', rv: 'text above the RV lots', host: 'about the host', here: 'what is here', not: 'what is not here', bring: 'what to bring' }], 'camping.rules': ['Camping rules', { title: 'title', text: 'text' }],
  gallery: ['Gallery', { title: 'heading', note: 'text under the heading' }], waiver: ['Waiver', { title: 'heading', text: 'text', link: 'link to the form', needs: 'what the form asks for', terms: 'what people agree to' }],
  contact: ['Contact', { phone: 'phone', email: 'email', street: 'street', city: 'city, state and ZIP', map: 'Google Maps link', arrive: 'how to get here', closure: 'road closures', facebook: 'Facebook', x: 'X', youtube: 'YouTube' }],
  privacy: ['Privacy policy', PAGE], terms: ['Terms', PAGE], 'privacy.parts': ['Privacy policy', { title: 'title', text: 'text' }], 'terms.parts': ['Terms', { title: 'title', text: 'text' }],
}
/** 'launch.date' in the words of the admin page: "Next launch: date" */
export const called = (at: string) => { const [a, b] = NAME[at] ? [at, ''] : [at.slice(0, at.lastIndexOf('.')), at.slice(at.lastIndexOf('.') + 1)], n = NAME[a]; return n ? n[0] + (n[1][b] ? ': ' + n[1][b] : '') : at === 'all' ? 'Everything' : 'Home page' }
const bag = (v: unknown): v is Bag => !!v && typeof v === 'object' && !Array.isArray(v), flat = (v: unknown) => JSON.stringify(v, (_, x) => (bag(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)), same = (a: unknown, b: unknown) => a === b || flat(a) === flat(b), rows = (v: unknown): v is Bag[] => Array.isArray(v) && (!v.length || bag(v[0]))
const quote = (s: string, max = 60) => (s.trim() ? '“' + (s.length > max ? s.slice(0, max).trimEnd() + '…' : s) + '”' : 'empty')
/** "from … to …". Of a long text it shows the place where the two begin to differ. */
function fromTo(key: string, a: unknown, b: unknown) {
  const one = (v: unknown) => typeof v === 'boolean' ? (v ? 'on' : 'off') : v == null || v === '' ? (key === 'left' ? 'no limit' : 'empty') : key === 'price' || key === 'fee' ? usd(v as number) : key === 'date' || key === 'updated' ? dayText(v as string) : key === 'time' ? clock(v as string) : typeof v === 'number' ? String(v) : quote(String(v))
  if (Array.isArray(a) || Array.isArray(b)) return 'changed'
  if (typeof a === 'string' && typeof b === 'string' && Math.max(a.length, b.length) > 60) { let i = 0; while (i < a.length && a[i] === b[i]) i++; i = Math.max(0, a.lastIndexOf(' ', Math.max(0, i - 12)) + 1); const cut = (s: string) => (i && s ? quote('…' + s.slice(i)) : quote(s)); return `changed from ${cut(a)} to ${cut(b)}` }
  return `changed from ${one(a)} to ${one(b)}`
}
const get = (c: unknown, at: string) => at.split('.').reduce((v: any, k) => v?.[k], c) as unknown
const put = (c: Content, at: string, v: unknown): Content => { const [k, ...rest] = at.split('.'); return { ...c, [k]: rest.length ? put((c as unknown as Record<string, Content>)[k], rest.join('.'), v) : v } as Content }
/** What tells two items of a list apart when parts of them were changed. */
const key = (x: Bag) => String(x.id ?? x.src ?? x.title ?? x.name ?? x.text), find = (l: Bag[], x: Bag) => { const i = l.findIndex(y => same(x, y)); return i >= 0 ? i : l.findIndex(y => key(y) === key(x)) }
function inList(at: string, a: Bag[], b: Bag[]): Change[] {
  const [where, names] = NAME[at], photo = at === 'photos', out: Change[] = [], pair = new Map<number, number>()
  const match = (ok: (x: Bag, y: Bag) => unknown) => a.forEach((x, i) => { if (pair.has(i)) return; const taken = new Set(pair.values()), j = b.findIndex((y, n) => !taken.has(n) && ok(x, y)); if (j >= 0) pair.set(i, j) })
  match(same); match((x, y) => key(x) === key(y)); match((x, y) => !x.id && ['title', 'name', 'text'].some(f => x[f] && x[f] === y[f])) // the last one: a rule or a review with a new title but the same text
  const gone = [...a.keys()].filter(i => !pair.has(i)), taken = [...pair.values()], fresh = [...b.keys()].filter(j => !taken.includes(j))
  const call = (x: Bag) => { const s = String(x.name || x.title || x.alt || x.text || ''); return photo ? (s ? 'picture ' + quote(s, 48) : 'a picture') : s ? quote(s, 48) : 'an item without a name' }, img = (x: Bag) => (photo ? { img: String(x.src) } : {}), list = (c: Content) => [...(get(c, at) as Bag[])]
  for (const i of gone) out.push({ text: `${where}: deleted ${call(a[i])}`, ...img(a[i]), back: c => { const l = list(c); if (l.some(y => same(y, a[i]))) return null; l.splice(Math.min(i, l.length), 0, a[i]); return put(c, at, l) } })
  for (const j of fresh) out.push({ text: `${where}: added ${call(b[j])}`, ...img(b[j]), back: c => { const l = list(c), k = find(l, b[j]); if (k < 0) return null; l.splice(k, 1); return put(c, at, l) } })
  for (const [i, j] of [...pair].sort((x, y) => x[0] - y[0])) for (const f of new Set([...Object.keys(a[i]), ...Object.keys(b[j])])) if (names[f] && !same(a[i][f] ?? '', b[j][f] ?? '')) out.push({ text: `${where}, ${call(a[i])}: ${names[f]} ${fromTo(f, a[i][f], b[j][f])}`, ...img(b[j]), back: c => { const l = list(c), k = find(l, b[j]); if (k < 0 || same(l[k][f], a[i][f])) return null; l[k] = { ...l[k], [f]: a[i][f] }; if (a[i][f] === undefined) delete l[k][f]; return put(c, at, l) } })
  const order = [...pair].sort((x, y) => x[0] - y[0]).map(p => p[1]); if (order.some((j, n) => n && j < order[n - 1])) out.push({ text: `${where}: the order changed`, back: c => { const l = list(c), known = l.filter(x => find(a, x) >= 0).sort((x, y) => find(a, x) - find(a, y)); let n = 0; const next = l.map(x => (find(a, x) >= 0 ? known[n++] : x)); return same(next, l) ? null : put(c, at, next) } })
  return out
}
/** Everything that changed from a to b. */
export function changes(a: Content, b: Content): Change[] {
  const walk = (at: string, x: unknown, y: unknown): Change[] => {
    if (x === y || same(x, y)) return []
    if (rows(x) && rows(y) && NAME[at]) return inList(at, x, y)
    if (bag(x) && bag(y)) return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap(k => walk(at + '.' + k, x[k], y[k]))
    return [{ text: `${called(at)} ${fromTo(at.slice(at.lastIndexOf('.') + 1), x, y)}`, back: c => (same(get(c, at), x) ? null : put(c, at, x)) }]
  }
  return Object.keys(a).filter(k => k !== 'v').flatMap(k => { const x = a[k as keyof Content] as object, y = b[k as keyof Content] as object; if (x === y) return []; let m = seen.get(x); if (!m) seen.set(x, (m = new WeakMap())); let l = m.get(y); if (!l) m.set(y, (l = walk(k, x, y))); return l })
}
/** Answers from before, by the two parts that were compared. With large pictures in the gallery, comparing them again on every key press would be slow. */
const seen = new WeakMap<object, WeakMap<object, Change[]>>()
/** The same content as `c`, sharing every part that did not change with `from`. */
export const share = (from: Content, c: Content) => Object.fromEntries(Object.entries(c).map(([k, v]) => { const x = from[k as keyof Content]; return [k, same(x, v) ? x : v] })) as unknown as Content
