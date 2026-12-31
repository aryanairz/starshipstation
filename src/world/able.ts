/* Not everyone can have the 3D view. On slow wifi it takes too long to arrive, and on a weak phone or laptop it stutters. This finds out before any of it is downloaded. When the answer is no, the site shows still pictures of the same scenes instead (see ui/Scene.tsx). */
const KEY = 'starship-view'
type Kept = { view: 'still' | '3d'; until: number; /** the visitor chose it, with the switch at the bottom of the page */ pick?: boolean }
const kept = (): Kept | null => { try { const k = JSON.parse(localStorage.getItem(KEY) || 'null'); return k && k.until > Date.now() ? k : null } catch { return null } }
/** Keeps the answer for some days, so the next visit starts right away. */
export const remember = (view: Kept['view'], days: number, pick = false) => { try { localStorage.setItem(KEY, JSON.stringify({ view, pick, until: Date.now() + days * 864e5 })) } catch { /* blocked: find out again next time */ } }
/** Slow wifi or mobile data, or a visitor who asked the browser to use less data. */
export function slowNet() {
  const n = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  if (n?.saveData || /2g|3g/.test(n?.effectiveType ?? '')) return true
  // not every browser says how fast the connection is, so also look at how long the files of this page just took
  const got = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(e => e.transferSize > 5000 && e.requestStart > 0).sort((a, b) => a.responseStart - b.responseStart)
  let ms = 0, end = 0, size = 0; for (const e of got) { ms += Math.max(0, e.responseEnd - Math.max(end, e.responseStart)); end = Math.max(end, e.responseEnd); size += e.transferSize }
  return got.length > 0 && ((ms > 700 && size * 8 / ms < 800) || Math.min(...got.map(e => e.responseStart - e.requestStart)) > 900) // under 0.8 megabits a second, or almost a second before anything comes back
}
/** What is known without a test: true for the 3D view, false for still pictures, null when the device has to be tested first. */
export function known() { const k = kept(); return k?.pick ? k.view === '3d' : slowNet() || k?.view === 'still' || !('WebGL2RenderingContext' in window) ? false : k ? true : null }
/** Tests the device with a little of the work the 3D view does. Takes about a tenth of a second. */
export function strong() {
  const n = navigator as Navigator & { deviceMemory?: number }
  if (n.deviceMemory && (n.deviceMemory <= 2 || n.hardwareConcurrency <= 2)) return false // only Chrome and Edge tell, other browsers make these numbers up
  // the processor: how many rounds of simple sums fit in 40 milliseconds. A new laptop does about 90, and the 3D view takes too long to build under 20.
  const box = new Float64Array(1024), t = performance.now(); let rounds = 0, x = 1.1, k = 7; while (performance.now() - t < 40) { for (let i = 0; i < 40000; i++) { k = (k * 1103515245 + 12345) & 0x7fffffff; x = Math.sqrt(x * 1.7 + (k & 255)); box[k & 1023] += x } rounds++ }
  if (rounds < 20) return false
  // the graphics chip: how long one small picture full of sums takes. One frame of the 3D view costs about three times as much at its lowest quality.
  const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true, antialias: false }), size = 512; if (!g) return false
  try {
    const name = g.getExtension('WEBGL_debug_renderer_info'), chip = String(g.getParameter(name ? name.UNMASKED_RENDERER_WEBGL : g.RENDERER))
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip) || !(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))) return false
    const p = g.createProgram(), add = (kind: number, code: string) => { const s = g.createShader(kind)!; g.shaderSource(s, code); g.compileShader(s); g.attachShader(p, s) }
    add(g.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}')
    add(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform float t;uniform int n;out vec4 o;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}void main(){vec3 p=vec3(gl_FragCoord.xy*.02,t);float a=0.;for(int i=0;i<n;i++){vec3 f=fract(p);f=f*f*(3.-2.*f);a+=mix(mix(h(p),h(p+1.),f.x),mix(h(p+2.),h(p+3.),f.y),f.z);p+=vec3(.31,.17,.53)+a*1e-4;}o=vec4(a);}')
    g.linkProgram(p); g.useProgram(p); g.canvas.width = g.canvas.height = size; g.viewport(0, 0, size, size)
    const at = g.getUniformLocation(p, 't'), steps = g.getUniformLocation(p, 'n'), px = new Uint8Array(4), draw = (i: number, much: number) => { const a = performance.now(); g.uniform1f(at, i); g.uniform1i(steps, much); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a }
    draw(0, 1); let best = Infinity; for (let i = 1; i < 6 && best > 20; i++) best = Math.min(best, draw(i, 64) - draw(-i, 1)); return best <= 20
  } finally { g.getExtension('WEBGL_lose_context')?.loseContext() }
}
