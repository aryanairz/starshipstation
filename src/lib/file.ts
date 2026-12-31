// Pictures and shapes normally sit in files next to the page. In the one-file download they are packed inside the page itself.
const packed = (globalThis as { __packed?: Record<string, string> }).__packed
export const pic = (p: string) => packed?.[p] ?? './' + p
export async function shape(p: string) { const el = document.getElementById(p); return el ? JSON.parse(el.textContent!) : (await fetch('./' + p)).json() }
/** Where a gallery picture is: one that came with the site, or one the owner added. */
export const file = (src: string, root = './') => (/^(data:|blob:|https?:)/.test(src) ? src : root + src)
