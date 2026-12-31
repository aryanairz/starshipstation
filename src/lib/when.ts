/** Dates are plain text like 2027-01-21, so they never shift with the visitor's time zone. */
const parts = (d: string) => { const [y, m, n] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, n, 12)) }
export const longDate = (d: string) => (d ? parts(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
export const shortDate = (d: string) => (d ? parts(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
export const dayText = (d: string) => (d ? parts(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
export const clock = (t: string) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
export const usd = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
/** One line about the next launch: "Estimated Thursday, January 21, 2027, 5:45 PM", or that no date is set. */
export const whenText = (l: { date: string; time: string; estimated: boolean }) => (!l.date ? 'Date not announced yet' : (l.estimated ? 'Estimated ' : '') + longDate(l.date) + (l.time ? ', ' + clock(l.time) : ''))
