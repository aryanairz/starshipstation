import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { FLAT, SHIP, TOP } from './src/lib/name.ts'
const f = FLAT.wide, short = (d: string) => d.replace(/\.0+(?=\D|$)|(\.\d)\d+/g, '$1')
const svg = `<svg viewBox="${f.x0} 0 ${f.x1 - f.x0} ${TOP + 1}" fill="#fff" fill-rule="evenodd" role="img" aria-label="Starship Station"><path d="${short(f.d + SHIP)}"/></svg>`
/** Puts the logo into index.html itself, so slow wifi shows something before the scripts arrive. The stylesheet comes after it, or the browser would wait for that first. */
const logo = { name: 'logo', transformIndexHtml: { order: 'post' as const, handler(html: string) { if (!html.includes('<!--logo-->')) return html; const css = html.match(/<link rel="stylesheet"[^>]*>/g) ?? []; for (const c of css) html = html.replace(c, ''); return html.replace('<!--logo-->', () => svg).replace('<!--css-->', () => css.join('')) } } }
/** Shared links need the full address of their picture. Netlify tells every build the address of the site, so this stays right when the site gets its own domain. */
const site = (process.env.URL || 'https://starshipstation.netlify.app').replace(/\/$/, ''), share = { name: 'share', transformIndexHtml: { order: 'pre' as const, handler: (html: string) => html.replaceAll('{site}', site) } }
/** Phones from before 2022 do not know the units svh and dvh and skip every line that has them, so each of those lines gets a copy with vh in front of it. */
const older = { name: 'older-phones', enforce: 'post' as const, generateBundle(_: unknown, files: Record<string, { fileName: string; source?: string | Uint8Array }>) { for (const f of Object.values(files)) if (f.fileName.endsWith('.css')) f.source = String(f.source).replace(/([;{])([\w-]+):([^;{}]*\d[sd]vh[^;{}]*)/g, (_all, a, k, v) => `${a}${k}:${v.replace(/(\d)[sd]vh/g, '$1vh')};${k}:${v}`) } }
export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), share, logo, older],
  // es2020 and safari15 so the site also runs on older phones
  build: { target: ['es2020', 'chrome99', 'firefox97', 'safari15'], chunkSizeWarningLimit: 4000, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', admin: 'admin/index.html' } } },
})
