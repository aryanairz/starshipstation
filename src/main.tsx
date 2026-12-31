import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
if (/\/admin$/.test(location.pathname)) location.replace(location.pathname + '/')
createRoot(document.getElementById('root')!).render(<App />)
