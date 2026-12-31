// MORT — professional marketplace site. Dark is the default presentation;
// light remains a fully designed counterpart. Atmosphere stays restrained inside /app.
import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Schibsted_Grotesk } from 'next/font/google'
import './globals.css'
import './mort-2-theme.css'
import { MortAtmosphere } from '@/components/mort-atmosphere'
import { PetCompanion } from '@/components/pet-companion'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-plus-jakarta',
})

const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  display: 'swap',
  variable: '--font-schibsted',
})

const themeScript = "try{var t=localStorage.getItem('mort-theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:'dark'}catch(e){document.documentElement.dataset.theme='dark'}"

export const metadata: Metadata = {
  metadataBase: new URL('https://mortapp.org'),
  title: {
    default: 'MORT — Local work marketplace',
    template: '%s · MORT',
  },
  description: 'MORT is a local marketplace where eligible teens 13–17 can find nearby work and adults or businesses can post local jobs. Guardians can connect for oversight. MORT does not employ users or process payroll.',
  icons: { icon: '/mort-mark.svg' },
  openGraph: {
    title: 'MORT — Local work marketplace',
    description: 'Find nearby work or post a local job. Eligibility, verification, and available features vary by age, role, location, and account status.',
    url: 'https://mortapp.org',
    siteName: 'MORT',
    type: 'website',
  },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${plusJakarta.variable} ${schibsted.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={plusJakarta.className}>
        <a className="skip-link" href="#main">Skip to content</a>
        <MortAtmosphere />
        {children}
        <PetCompanion />
      </body>
    </html>
  )
}
