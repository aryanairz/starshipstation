import type { Party } from './camp'
type Fn = () => void
const subs = new Set<Fn>()
export type Place = 'story' | 'camp' | 'plan'
/** Shared between the page (which says where we are) and the view behind it (which draws it). */
export const world = {
  /** home page: which moment of the launch we are at, 0 to 6, and where the scroll wants it to be */
  p: 0, tp: 0, stage: 0, place: 'story' as Place,
  /** which page is open; when it changes the picture fades out and in again */
  scene: '',
  /** pixels kept free for text under the big name on the first screen */
  foot: 0,
  /** height of the message bar at the top, when it is on */
  top: 0,
  /** lifts the picture on pages where only the top part of it shows */
  rise: 0,
  /** what stands behind the pages now: 'wait' while the 3D view loads, 'still' for pictures of the same scenes, '3d' once it runs */
  view: 'wait' as 'wait' | 'still' | '3d',
  /** whether the 3D view should run here: null until that is known, see able.ts */
  run: null as boolean | null,
  /** the 3D view was tried and does not work on this device */
  broken: false, pct: 0,
  /** the camp on the tickets page, and the moment a ticket was booked */
  party: null as Party | null, go: 0,
  on(f: Fn) { subs.add(f); return () => { subs.delete(f) } }, emit() { subs.forEach(f => f()) },
}
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
