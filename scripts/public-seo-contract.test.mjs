import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const sitemap = readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8')
const robots = readFileSync(new URL('../app/robots.ts', import.meta.url), 'utf8')
const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
const login = readFileSync(new URL('../app/(auth)/login/page.tsx', import.meta.url), 'utf8')
const signup = readFileSync(new URL('../app/(auth)/signup/page.tsx', import.meta.url), 'utf8')
const reset = readFileSync(new URL('../app/(auth)/reset-password/page.tsx', import.meta.url), 'utf8')
const update = readFileSync(new URL('../app/(auth)/update-password/page.tsx', import.meta.url), 'utf8')
const notFound = readFileSync(new URL('../app/not-found.tsx', import.meta.url), 'utf8')
const errorPage = readFileSync(new URL('../app/error.tsx', import.meta.url), 'utf8')
const nextConfig = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8')

test('sitemap lists public marketing and legal URLs including safety', () => {
  for (const path of ['https://mortapp.org/', 'https://mortapp.org/safety', 'https://mortapp.org/legal/terms', 'https://mortapp.org/account-deletion']) {
    assert.match(sitemap, new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
  assert.doesNotMatch(sitemap, /\/app\//)
})

test('robots disallow authenticated and auth recovery surfaces', () => {
  assert.match(robots, /disallow: \['\/app'/)
  assert.match(robots, /\/login/)
  assert.match(robots, /\/reset-password/)
  assert.match(robots, /sitemap: 'https:\/\/mortapp.org\/sitemap.xml'/)
})

test('public metadata and auth pages stay noindex where appropriate', () => {
  assert.match(layout, /metadataBase: new URL\('https:\/\/mortapp.org'\)/)
  assert.match(login, /index: false/)
  assert.match(signup, /index: false/)
  assert.match(reset, /index: false/)
  assert.match(update, /index: false/)
})

test('error and not-found pages offer a recovery path', () => {
  assert.match(notFound, /Back to MORT/)
  assert.match(errorPage, /Try again/)
})

test('security headers keep frame denial and a same-origin CSP', () => {
  assert.match(nextConfig, /X-Frame-Options/)
  assert.match(nextConfig, /frame-ancestors 'none'/)
  assert.match(nextConfig, /Content-Security-Policy/)
  assert.doesNotMatch(layout, /fonts\.googleapis\.com/)
})
