import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './forest.css'
import App from './Forest.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
