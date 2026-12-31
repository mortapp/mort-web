import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const port = '48151'
const base = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port], {
  stdio: 'inherit',
  env: {
    ...process.env,
    VERCEL_ENV: process.env.VERCEL_ENV || 'production',
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV || 'production',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jxbnrkasktbhtiujkhay.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_ci_build_placeholder',
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:' + port,
  },
})

async function waitForServer() {
  for (let attempt = 0; attempt < 40 && server.exitCode === null; attempt++) {
    try {
      const result = await fetch(base + '/login', { signal: AbortSignal.timeout(2_000) })
      if (result.ok) return
    } catch {
      // The production server is still starting.
    }
    await delay(250)
  }
  throw new Error('Production server did not become ready')
}

try {
  await waitForServer()

  for (const path of ['/app', '/app/teen/jobs', '/app/teen/reviews', '/app/adult', '/app/business', '/app/business/post-job', '/app/guardian', '/app/guardian/payments', '/app/admin', '/app/payments', '/app/support', '/app/safety']) {
    const response = await fetch(base + path, { redirect: 'manual' })
    assert.equal(response.status, 307, path + ' signed-out request must redirect')
    const location = response.headers.get('location') || ''
    assert.match(location, /\/login\?/, path + ' must redirect to login')
  }

  const home = await fetch(base + '/')
  assert.equal(home.status, 200)
  const headers = home.headers
  assert.equal(headers.get('x-frame-options'), 'DENY')
  assert.equal(headers.get('x-content-type-options'), 'nosniff')
  const csp = headers.get('content-security-policy') || ''
  assert.match(csp, /frame-ancestors 'none'/)
  assert.match(csp, /jxbnrkasktbhtiujkhay\.supabase\.co/)
  assert.doesNotMatch(csp, /rakjydmgwwgtdislanbt/)

  const safety = await fetch(base + '/safety')
  assert.equal(safety.status, 200)

  const sitemap = await fetch(base + '/sitemap.xml')
  assert.equal(sitemap.status, 200)
  const sitemapBody = await sitemap.text()
  assert.match(sitemapBody, /https:\/\/mortapp\.org\/safety/)
  assert.doesNotMatch(sitemapBody, /\/app\//)

  const robots = await fetch(base + '/robots.txt')
  assert.equal(robots.status, 200)
  const robotsBody = await robots.text()
  assert.match(robotsBody, /Disallow: \/app/)

  const missing = await fetch(base + '/this-page-does-not-exist-mort')
  assert.equal(missing.status, 404)

  console.log('Web route smoke checks passed.')
} finally {
  server.kill('SIGTERM')
}
