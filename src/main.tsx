import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { storage } from './storage/local'

storage.purgeLegacyKey()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
