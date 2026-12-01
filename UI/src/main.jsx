import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    {/* Mounted once at the root. Top-center keeps toasts clear of the hold tray. */}
    <Toaster position="top-center" richColors closeButton />
  </StrictMode>,
)
