import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://mortapp.org').replace(/\/+$/, '')
  const lastModified = new Date('2026-12-23')
  return [
    { url: baseUrl, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/safety`, lastModified, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/legal/terms`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/privacy`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/community`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/safety`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/account-deletion`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
