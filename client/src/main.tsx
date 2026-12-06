import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// index.css first: its @layer order must be declared before any Astryx theme CSS.
import './index.css'
import './astryx-themes'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
