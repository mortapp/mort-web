import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://mortapp.org').replace(/\/+$/, '')
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/app', '/app/', '/auth/', '/account-deletion/', '/login', '/signup', '/reset-password', '/update-password'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: 'https://mortapp.org',
  }
}
