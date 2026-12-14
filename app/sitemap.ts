import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://mortapp.org').replace(/\/+$/, '')
  return [
    { url: baseUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/safety`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/legal/terms`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/privacy`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/community`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/legal/safety`, changeFrequency: 'monthly', priority: 0.5 },
  ]
}
