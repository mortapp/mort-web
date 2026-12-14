const baseUrl = String(process.env.PREVIEW_URL || '').replace(/\/+$/, '')
if (!baseUrl) {
  console.error('PREVIEW_URL is required')
  process.exit(2)
}

if (!/^https:\/\/[^/]+/.test(baseUrl)) {
  console.error('PREVIEW_URL must be an HTTPS deployment URL')
  process.exit(2)
}

const routes = [
  ['/', 200],
  ['/safety', 200],
  ['/legal/terms', 200],
  ['/legal/privacy', 200],
  ['/login', 200],
  ['/signup', 200],
  ['/robots.txt', 200],
  ['/sitemap.xml', 200],
  ['/app', 307],
  ['/not-a-real-mort-route', 404],
]

const protectedRoutes = [
  '/app/teen/jobs',
  '/app/adult',
  '/app/guardian',
  '/app/admin',
  '/app/profile',
  '/app/messages',
  '/app/verify',
  '/app/safety',
  '/app/payments',
]

const authRoutes = [
  ['/reset-password', 200],
  ['/update-password', 200],
  ['/auth/confirm', 307],
  ['/auth/callback', 307],
]

let failures = 0
for (const [path, expectedStatus] of routes) {
  const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' })
  const location = response.headers.get('location')
  console.log(`${path} ${response.status}${location ? ` -> ${location}` : ''}`)
  if (response.status !== expectedStatus) failures += 1
  if (['/app', '/login', '/signup'].includes(path)) {
    const cacheControl = response.headers.get('cache-control') || ''
    if (!/no-store/i.test(cacheControl)) {
      console.error(`${path} missing no-store cache control`)
      failures += 1
    }

    for (const path of protectedRoutes) {
      const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' })
      const location = response.headers.get('location')
      console.log(`${path} ${response.status}${location ? ` -> ${location}` : ''}`)
      if (response.status !== 307) {
        console.error(`${path} did not fail closed for an unauthenticated request`)
        failures += 1
      }
      if (location) {
        const locationUrl = new URL(location, baseUrl)
        if (locationUrl.pathname !== '/login' || locationUrl.searchParams.get('next') !== path) {
          console.error(`${path} redirect did not preserve the exact protected destination`)
          failures += 1
        }
      }
    }

    for (const [path, expectedStatus] of authRoutes) {
      const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' })
      const location = response.headers.get('location')
      console.log(`${path} ${response.status}${location ? ` -> ${location}` : ''}`)
      if (response.status !== expectedStatus) failures += 1
      if (['/reset-password', '/update-password'].includes(path)) {
        const cacheControl = response.headers.get('cache-control') || ''
        if (!/no-store/i.test(cacheControl)) {
          console.error(`${path} missing no-store cache control`)
          failures += 1
        }
      }
    }

    const signoutResponse = await fetch(`${baseUrl}/auth/signout`, {
      method: 'POST',
      redirect: 'manual',
    })
    console.log(`/auth/signout ${signoutResponse.status}`)
    if (signoutResponse.status !== 307) failures += 1
  }
  if (path === '/app' && location) {
    const locationUrl = new URL(location, baseUrl)
    if (locationUrl.pathname !== '/login' || locationUrl.searchParams.get('next') !== '/app') {
      console.error('/app redirect did not preserve the protected destination')
      failures += 1
    }
  }
}

if (failures) process.exit(1)
