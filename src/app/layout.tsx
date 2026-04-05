import type { ReactNode } from 'react'
import { Providers } from './providers'
import './globals.css'

// Next.js App Router requires a root <html> and <body>. Use Vite (npm run dev) for the main UI;
// port 3004 is the API — opening it in the browser loads this shell without the Vite error overlay.

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
