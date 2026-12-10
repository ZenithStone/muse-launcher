import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import SingleWindowApp from './SingleWindowApp'
import { useBridge } from './hooks/useBridge'
import './styles/globals.css'

const params = new URLSearchParams(location.search)
const mode = params.get('mode')
const accountId = params.get('accountId')

function Root() {
  const ready = useBridge()
  if (!ready) return null
  return mode === 'single' && accountId ? <SingleWindowApp accountId={accountId} /> : <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
)
