import { lazy, Suspense, useEffect } from 'react'
import { useContent } from './lib/content'
import { usePage } from './lib/router'
import { Guard } from './ui/Guard'
import { tel } from './ui/kit'
import Scene from './ui/Scene'
import { Footer, Header } from './ui/Shell'
import Home from './pages/Home'
import Tickets from './pages/Tickets'
import { Camping, Privacy, Rules, Terms, Waiver } from './pages/Info'
const Admin = lazy(() => import('./admin/Admin'))
const TITLE = { home: '', tickets: 'Launch tickets', camping: 'RV and tent camping', rules: 'Rules and directions', waiver: 'Waiver', privacy: 'Privacy policy', terms: 'Terms', admin: 'Admin' }
const VIEWS = { home: Home, tickets: Tickets, camping: Camping, rules: Rules, waiver: Waiver, privacy: Privacy, terms: Terms }
/** In place of a page that broke. The header and the footer stay. */
function Sorry() { const { contact: k } = useContent(); return <div data-cover className="over on-paper"><div className="wide min-h-[70svh] pb-20 pt-[calc(var(--bar)+48px)]"><h1 className="text-t2">This page did not load</h1><p className="mt-4 max-w-[48ch]">Try again. If it keeps happening, call <a className="link font-[700]" href={tel(k.phone)}>{k.phone}</a>.</p><button type="button" className="btn mt-7" onClick={() => location.reload()}>Try again</button></div></div> }
export default function App() {
  const page = usePage()
  useEffect(() => { document.title = (TITLE[page] ? TITLE[page] + ', ' : '') + 'Starship Station' }, [page])
  if (page === 'admin') return <Guard or={<Sorry />}><Suspense fallback={null}><Admin site="#home" /></Suspense></Guard>
  const View = VIEWS[page]
  return (
    <>
      <Guard or={null}><Scene page={page} /></Guard>
      <Header page={page} />
      <main key={page} className="arrive relative z-10"><Guard or={<Sorry />}><View /></Guard></main>
      <Footer />
    </>
  )
}
