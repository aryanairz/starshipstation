import { useEffect, useLayoutEffect, useState } from 'react'
import { keep } from './keep'
export const PAGES = ['home', 'tickets', 'camping', 'rules', 'waiver', 'privacy', 'terms', 'admin'] as const
export type Page = (typeof PAGES)[number]
const read = (): Page => { const h = location.hash.replace('#', ''); return (PAGES as readonly string[]).includes(h) ? (h as Page) : 'home' }
/** How far down the visitor was at each step of the browser's history, so Back and Forward return to that place. */
const spots: Record<string, number> = keep.get('spots') ?? {}; let step = ''
/** Finds out which step this is, and how far down it was left. A link makes a new step, and that one starts at the top. */
const arrive = () => { const known: string | undefined = history.state?.step; step = known ?? Date.now().toString(36); if (!known) history.replaceState({ ...history.state, step }, ''); return { page: read(), top: spots[step] ?? 0 } }
/** Each page lives at a plain #name, so links and the back button work. */
export function usePage() {
  const [now, go] = useState(arrive)
  // the page has to be there before it can be scrolled, so this runs right after it is drawn and before anybody sees it
  useLayoutEffect(() => { scrollTo(0, now.top) }, [now]) // the braces matter: in newer versions of Chrome scrollTo returns something, and React would take it for a clean-up function
  useEffect(() => {
    history.scrollRestoration = 'manual' // the browser would scroll too early, while the page before this one is still there
    const note = () => { spots[step] = scrollY }, on = () => { note(); go(arrive()) }, hide = () => { note(); keep.set('spots', spots) }
    addEventListener('hashchange', on); addEventListener('pagehide', hide); addEventListener('visibilitychange', hide)
    return () => { removeEventListener('hashchange', on); removeEventListener('pagehide', hide); removeEventListener('visibilitychange', hide) }
  }, [])
  return now.page
}
