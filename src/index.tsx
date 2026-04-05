import './app/globals.css'
import React from 'react'
import { createRoot } from 'react-dom/client'
import RootLayout from './app/layout'
import App from './app/components/App'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root element #root not found')

createRoot(rootEl).render(
  <React.StrictMode>
    <RootLayout>
      <App />
    </RootLayout>
  </React.StrictMode>
)
