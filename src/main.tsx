import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installAutoRefraction } from './components/liquid/autoRefraction'
import { installTouchGlow } from './components/liquid/touchGlow'
import { installTheme } from './theme'

/*
 * Demande au navigateur de ne pas effacer nos données s'il manque de place
 * (sinon IndexedDB peut être vidé en cas de stockage saturé). Sans effet si refusé.
 */
void navigator.storage?.persist?.()

installTheme()
installTouchGlow()
installAutoRefraction()

const root = document.getElementById('root')
if (!root) throw new Error('Élément #root introuvable dans index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
