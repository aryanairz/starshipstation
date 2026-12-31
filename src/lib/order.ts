import { useSyncExternalStore } from 'react'
import type { Ticket } from './content'
import { keep } from './keep'
export { sendOrder } from './server'
type Cart = Record<string, number>
/** How many of each ticket the visitor has picked. Kept while they move between pages. */
let cart: Cart = keep.get('cart') ?? {}; const subs = new Set<() => void>()
export const useCart = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => cart)
export const setCount = (id: string, n: number) => { cart = { ...cart, [id]: n }; keep.set('cart', cart); subs.forEach(f => f()) }
export const clearCart = () => { cart = {}; keep.set('cart', null); subs.forEach(f => f()) }
/** How many were picked, whether or not they can still be had. */
export const wish = (t: Ticket, c: Cart) => Math.max(0, Math.floor(+c[t.id]) || 0)
/** How many of those can be ordered. Tickets can sell out after someone picked them, so everything that counts tickets goes through this. */
export const fit = (t: Ticket, c: Cart) => Math.min(wish(t, c), t.left ?? 99)
export const cents = (t: Ticket) => Math.round((t.price + t.fee) * 100)
export const sum = (list: Ticket[], c: Cart) => list.reduce((a, t) => a + cents(t) * fit(t, c), 0) / 100
export type Order = { number: string; name: string; email: string; phone: string; launch: string; when: string; items: { name: string; count: number; each: number }[]; total: number }
