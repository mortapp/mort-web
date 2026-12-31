import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-23')
  return [
    { url: 'https://mortapp.org/', lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: 'https://mortapp.org/legal/terms', lastModified, changeFrequency: 'monthly', priority: 0.4 },
    { url: 'https://mortapp.org/legal/privacy', lastModified, changeFrequency: 'monthly', priority: 0.4 },
    { url: 'https://mortapp.org/legal/community', lastModified, changeFrequency: 'monthly', priority: 0.3 },
    { url: 'https://mortapp.org/legal/safety', lastModified, changeFrequency: 'monthly', priority: 0.3 },
    { url: 'https://mortapp.org/safety', lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: 'https://mortapp.org/account-deletion', lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
