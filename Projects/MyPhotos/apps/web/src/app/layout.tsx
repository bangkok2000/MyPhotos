import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from '../components/providers'

export const metadata: Metadata = {
  title: 'MyPhotos - Privacy-First Photo Management',
  description: 'Self-hostable photo management with elegant UX and rock-solid architecture',
  keywords: ['photos', 'privacy', 'self-hosted', 'photo-management'],
  authors: [{ name: 'MyPhotos Team' }],
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3b82f6',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
