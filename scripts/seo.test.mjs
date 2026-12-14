import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('root metadata and private route SEO are defined', () => {
  const layout = read('../app/layout.tsx')
  const accountDeletion = read('../app/account-deletion/page.tsx')
  assert.match(layout, /metadataBase/)
  assert.ok(layout.includes("canonical: '/'"))
  assert.match(layout, /openGraph/)
  assert.match(layout, /twitter/)
  assert.match(accountDeletion, /robots:\s*\{\s*index:\s*false/)
})

test('robots and sitemap cover public pages and exclude private routes', () => {
  const robots = read('../app/robots.ts')
  const sitemap = read('../app/sitemap.ts')
  assert.match(robots, /disallow:\s*\[.*\/app\/.*\/auth\/.*\/account-deletion\//s)
  assert.match(robots, /sitemap:/)
  assert.match(sitemap, /\/safety/)
  assert.match(sitemap, /\/legal\/terms/)
  assert.match(sitemap, /\/legal\/privacy/)
})

test('not-found and error pages avoid raw implementation details', () => {
  const notFound = read('../app/not-found.tsx')
  const appError = read('../app/app/error.tsx')
  const rootError = read('../app/error.tsx')
  assert.match(notFound, /Page not found/)
  assert.doesNotMatch(appError + rootError, /error\.message/)
  assert.match(appError, /We could not load this page/)
})

test('preview route smoke runner asserts public, private, and redirect behavior', () => {
  const smoke = read('../scripts/preview-route-smoke.mjs')
  assert.match(smoke, /PREVIEW_URL/)
  assert.match(smoke, /\/sitemap\.xml/)
  assert.match(smoke, /\/app/)
  assert.match(smoke, /searchParams\.get\('next'\).*\/app/)
  assert.match(smoke, /no-store/)
  assert.match(smoke, /\/app\/teen\/jobs/)
  assert.match(smoke, /\/app\/adult/)
  assert.match(smoke, /\/app\/guardian/)
  assert.match(smoke, /\/app\/admin/)
  assert.match(smoke, /\/auth\/callback/)
  assert.match(smoke, /\/auth\/signout/)
})

test('guardian dashboard only derives teens from active fully-consented links', () => {
  const guardian = read('../app/app/guardian/page.tsx')
  assert.match(guardian, /\.eq\('status', 'active'\)/)
  assert.match(guardian, /isFullyConsented\(connection\)/)
  assert.match(guardian, /activeConsentedConnections/)
})
