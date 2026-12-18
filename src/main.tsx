import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { loadLiveStatus, onClaudeCall } from './lib/claude'
import { useCairn } from './store/useCairn'

// Ask the local server whether live agents are available, then render. Missing server means mock only.
await loadLiveStatus()
onClaudeCall((call) => useCairn.getState().recordCall(call))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
