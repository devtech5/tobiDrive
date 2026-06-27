import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import PreviewAllSteps from './PreviewAllSteps.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewAllSteps />
  </StrictMode>
)
