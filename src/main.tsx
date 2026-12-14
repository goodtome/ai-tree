import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './garden.css'
import App from './Garden.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
