import Konva from 'konva'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initPersistence } from './persistence'
import './styles.css'

// Only the left button may start a node drag (the default also includes the middle button).
Konva.dragButtons = [0]

initPersistence()

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
