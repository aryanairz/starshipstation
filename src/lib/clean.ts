/* Checks everything that was saved before the site uses it. One value of the wrong kind, such as a launch date that is a number, used to blank every page. Now a text falls back to the original one, and a date, a price or a list item that makes no sense is left out. The admin page then says where. */
import type { Content, Photo, Quote, Rating, Rule, Spot, Ticket } from './content'
type Bag = Record<string, unknown>
const bag = (v: unknown): v is Bag => !!v && typeof v === 'object' && !Array.isArray(v), KINDS = ['adult', 'kid', 'vehicle', 'night']
/** 2027-01-21, and only if that day exists. The rest of a longer time stamp is cut off. */
const isDay = (s: string) => { const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d)); return /^\d{4}-\d\d-\d\d$/.test(s) && t.getUTCMonth() === m - 1 && t.getUTCDate() === d }
/** lost: where something could not be read, such as 'launch.date' or 'tickets'. */
export function clean(c: Content, start: Content): { c: Content; lost: string[] } {
  const lost = new Set<string>(), miss = <T>(at: string, or: T) => { lost.add(at); return or }
  const text = (v: unknown, at: string, or = '') => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : v == null ? or : miss(at, or)
  const yes = (v: unknown, at: string, or: boolean) => typeof v === 'boolean' ? v : v === 'true' || v === 1 ? true : v === 'false' || v === 0 ? false : v == null ? or : miss(at, or)
  const day = (v: unknown, at: string) => { const s = typeof v === 'string' ? v.trim().slice(0, 10) : v == null ? '' : 'x'; return !s || isDay(s) ? s : miss(at, '') }
  const time = (v: unknown, at: string) => { const s = typeof v === 'string' ? v.trim().slice(0, 5) : v == null ? '' : 'x'; return !s || /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : miss(at, '') }
  const num = (v: unknown) => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? +v : NaN; return Number.isFinite(n) && n >= 0 ? n : null }
  /** the fields that are there, and only those */
  const some = (x: Bag, at: string, names: string[]) => Object.fromEntries(names.filter(n => x[n] != null).map(n => [n, text(x[n], at)]))
  const list = <T>(v: unknown, at: string, one: (x: Bag, i: number) => T | null): T[] => !Array.isArray(v) ? miss(at, []) : v.flatMap((x, i) => { const y = bag(x) ? one(x, i) : null; return y ? [y] : miss(at, []) })
  const lines = (v: unknown, at: string) => !Array.isArray(v) ? miss(at, [] as string[]) : v.flatMap(x => typeof x === 'string' || typeof x === 'number' ? [String(x)] : miss(at, []))
  const ids = new Set<string>(), id = (v: unknown, i: number) => { let s = text(v, ''); while (!s || ids.has(s)) s = (s || 'x') + '-' + i; ids.add(s); return s }
  const rule = (at: string) => (x: Bag): Rule => ({ title: text(x.title, at), text: text(x.text, at), ...some(x, at, ['group']) })
  const LIST: Record<string, (v: unknown, at: string) => unknown> = {
    tickets: (v, at) => list<Ticket>(v, at, (x, i) => { const price = num(x.price), left = x.left == null ? null : num(x.left), bad = price == null || (x.left != null && left == null); if (bad) lost.add(at); return { id: id(x.id, i), name: text(x.name, at), note: text(x.note, at), price: price ?? 0, fee: num(x.fee ?? 0) ?? miss(at, 0), left: bad ? 0 : left == null ? null : Math.floor(left), kind: KINDS.includes(x.kind as string) ? x.kind as Ticket['kind'] : miss(at, 'adult' as const) } }), // a ticket without a price that can be read is shown as sold out, never as free
    spots: (v, at) => list<Spot>(v, at, (x, i) => ({ id: id(x.id, i), name: text(x.name, at), type: x.type === 'rv' || x.type === 'tent' ? x.type : miss(at, 'tent' as const), note: text(x.note, at), link: text(x.link, at), open: yes(x.open, at, false), ...some(x, at, ['guests', 'pets', 'out', 'rating']) })),
    photos: (v, at) => list<Photo>(v, at, x => typeof x.src === 'string' && x.src ? { src: x.src, alt: text(x.alt, at), ...(num(x.w) && num(x.h) ? { w: num(x.w)!, h: num(x.h)! } : {}) } : null),
    rules: (v, at) => list(v, at, rule(at)), 'about.facts': (v, at) => list(v, at, rule(at)), 'camping.rules': (v, at) => list(v, at, rule(at)), 'privacy.parts': (v, at) => list(v, at, rule(at)), 'terms.parts': (v, at) => list(v, at, rule(at)),
    'reviews.ratings': (v, at) => list<Rating>(v, at, x => ({ score: text(x.score, at), text: text(x.text, at), link: text(x.link, at), ...some(x, at, ['note']) })),
    // reviews saved by older versions: the first ones had no website, and the ones marked as not exact were in someone else's words, so they are left out
    'reviews.quotes': (v, at) => list<Quote>(Array.isArray(v) ? v.filter(x => !bag(x) || x.exact !== false) : v, at, x => ({ name: text(x.name ?? x.who, at), text: text(x.text, at), from: text(x.from, at) })),
  }
  const value = (v: unknown, or: unknown, at: string): unknown => at in LIST ? LIST[at](v, at) : at === 'launch.date' || at.endsWith('.updated') ? day(v, at) : at === 'launch.time' ? time(v, at) : Array.isArray(or) ? lines(v, at) : typeof or === 'boolean' ? yes(v, at, or) : bag(or) ? Object.fromEntries(Object.entries(or).map(([k, o]) => [k, value(bag(v) ? v[k] : v == null ? undefined : miss(at, undefined), o, at + '.' + k)])) : text(v, at, or as string)
  const out = Object.fromEntries(Object.entries(start).map(([k, or]) => [k, k === 'v' ? start.v : value((c as unknown as Bag)[k], or, k)])) as unknown as Content
  return { c: out, lost: [...lost] }
}
