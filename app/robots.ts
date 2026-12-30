import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/app', '/app/', '/auth/', '/login', '/signup', '/reset-password', '/update-password'],
      },
    ],
    sitemap: 'https://mortapp.org/sitemap.xml',
    host: 'https://mortapp.org',
  }
}
