// MORT — professional marketplace site. Dark is the default presentation;
// light remains a fully designed counterpart. Atmosphere stays restrained inside /app.
import type { Metadata } from 'next'
import './globals.css'
import './mort-2-theme.css'
import { MortAtmosphere } from '@/components/mort-atmosphere'
import { PetCompanion } from '@/components/pet-companion'

const themeScript = "try{var t=localStorage.getItem('mort-theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:'dark'}catch(e){document.documentElement.dataset.theme='dark'}"

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mortapp.org'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'MORT — Local work marketplace',
    template: '%s · MORT',
  },
  description: 'MORT is a local marketplace where eligible teens 13–17 can find nearby work and adults or businesses can post local jobs. Guardians can connect for oversight. MORT does not employ users or process payroll.',
  alternates: { canonical: '/' },
  icons: { icon: '/mort-mark.svg' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'MORT',
    title: 'MORT — Local work marketplace',
    description: 'Find nearby work or post a local job. Eligibility, verification, and available features vary by age, role, location, and account status.',
  },
  twitter: {
    card: 'summary',
    title: 'MORT — Local work marketplace',
    description: 'Find nearby work or post a local job. Eligibility, verification, and available features vary by age, role, location, and account status.',
  },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <MortAtmosphere />
        {children}
        <PetCompanion />
      </body>
    </html>
  )
}
