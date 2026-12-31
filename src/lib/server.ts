/* ------------------------------------------------------------------
   Everything that needs a server is in this file. It is the only one to
   change when Supabase is connected. Until then, what is edited in the
   admin page stays in this browser, and tickets cannot be ordered online.
------------------------------------------------------------------- */
import type { Content } from './content'
import type { Order } from './order'
/** Turn this on once the functions below talk to the server. It opens the order form, and takes the note about this browser off the admin page. */
export const server: boolean = false

/* ---------- the content of the site ---------- */
const KEY = 'starship-station-content'
/** The saved content, or null when nothing was saved yet. It is checked after this (see clean.ts), so it can be handed over as it is. */
export async function read(): Promise<unknown> { return JSON.parse(localStorage.getItem(KEY) || 'null') }
/** Saves the content for everyone. null means: go back to the content the site came with. It has to throw when saving fails. */
export async function write(c: Content | null) { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY) }
/** Calls back when somebody else saved something, so open pages follow along. */
export const watch = (f: () => void) => addEventListener('storage', e => { if (e.key === KEY) f() })

/* ---------- earlier versions, for the Undo page ---------- */
/** at: when it was saved. what: what changed in it, in plain words. */
export type Version = { at: number; what: string[]; size: number }
const MOST = 40, ROOM = 60e6
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('starship-station', 1); r.onupgradeneeded = () => { r.result.createObjectStore('list', { keyPath: 'at' }); r.result.createObjectStore('full') }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')) })
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
/** Newest first. Only the list: the content itself can be large, so it is opened one at a time. */
export async function versions(): Promise<Version[]> { const d = await db(); try { return (await ask<Version[]>(d.transaction('list').objectStore('list').getAll())).reverse() } finally { d.close() } }
export async function version(at: number): Promise<unknown> { const d = await db(); try { return JSON.parse(await ask<string>(d.transaction('full').objectStore('full').get(at))) } finally { d.close() } }
/** Keeps one more version. The oldest ones go when there are too many, or when they take too much room. */
export async function keepVersion(c: Content, what: string[], at = Date.now()) {
  const old = await versions(), text = JSON.stringify(c), d = await db()
  try {
    const t = d.transaction(['list', 'full'], 'readwrite'), list = t.objectStore('list'), full = t.objectStore('full'), end = new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error) })
    if (old.length) at = Math.max(at, old[0].at + 1); list.put({ at, what, size: text.length }); full.put(text, at)
    let room = text.length; old.forEach((v, i) => { room += v.size; if (i + 2 > MOST || room > ROOM) { list.delete(v.at); full.delete(v.at) } }); await end
  } finally { d.close() }
}

/* ---------- ticket orders ---------- */
/** Takes the whole order and returns it with its number. Work out the prices and what is left again on the server, because numbers sent from a browser can be changed. */
export async function sendOrder(o: Omit<Order, 'number'>): Promise<Order> { throw new Error('Orders are not connected yet: ' + o.items.length + ' items were not sent') }
