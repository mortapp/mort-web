// MORT — monochrome editorial site. Light is the default presentation; the
// voyage atmosphere stays behind routes in dark mode (restrained inside /app).
import './globals.css'
import './mort-2-theme.css'
import { MortAtmosphere } from '@/components/mort-atmosphere'
import { PetCompanion } from '@/components/pet-companion'
import type { Metadata } from 'next'

const themeScript = "try{var t=localStorage.getItem('mort-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}"

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mortapp.org'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'MORT — Earn nearby. Move smart.',
  description: 'MORT is teen-safe local opportunity infrastructure: teens 13–17 find real nearby work, adults and businesses post legitimate local jobs, and guardians, moderation and admins keep it safe.',
  alternates: { canonical: '/' },
  icons: { icon: '/mort-mark.svg' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'MORT',
    title: 'MORT — Earn nearby. Move smart.',
    description: 'A teen-safe local marketplace for ages 13–17.',
  },
  twitter: {
    card: 'summary',
    title: 'MORT — Earn nearby. Move smart.',
    description: 'A teen-safe local marketplace for ages 13–17.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <MortAtmosphere />
        {children}
        <PetCompanion />
      </body>
    </html>
  )
}
