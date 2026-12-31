import { TOP } from '../lib/name'
const between = (a: number, x: number, b: number) => Math.max(a, Math.min(b, x))
/** Where the big name sits on the first screen, in pixels. The 3D view, the loading screen and the still pictures use the same sums, so they line up. foot: room for the words under it, top: the message bar above it. */
export function heroSpot(W: number, H: number, foot = 0, top = 0) {
  const tall = W / H < 1.05, x0 = tall ? -44.91 : -59.21, x1 = tall ? 20.67 : 25.26, w = x1 - x0, room = H - Math.min(H * 0.66, Math.max(foot, H * (tall ? 0.30 : 0.235)))
  // the space above it gets smaller on low windows, like a phone held sideways
  const air = tall ? between(72, H * 0.16, 120) : between(36, H * 0.2 - 32, 92)
  // never so small that the beach in the still picture ends before the window does: that one is 124 or 280 metres wide (see still.ts)
  const least = Math.min(W / (tall ? 124 : 280), (room - top - 8) / TOP), k = Math.max(W * 0.18 / w, least, Math.min((W * (tall ? 0.92 : 0.90)) / w, (room - air - top) / TOP)), left = (W - w * k) / 2
  return { k, x: left - x0 * k, ground: tall ? Math.min(room, (room + air + top + TOP * k) / 2) : room, tall, left, right: left + w * k }
}
/** Pixels that the form on the tickets page takes on the right side of the window. The numbers have to match the columns in pages/Tickets.tsx. */
export const formSide = (W: number) => (innerWidth < 1024 ? 0 : innerWidth < 1280 ? Math.max(500, W * 0.46) : 640)
