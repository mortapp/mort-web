import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const nextConfig = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8')

test('production CSP uses only the intended MORT Supabase project', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs').catch(() => ({}))
  assert.equal(typeof cspOrigin.getSupabaseOrigin, 'function')
  assert.equal(
    cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', 'production'),
    'https://jxbnrkasktbhtiujkhay.supabase.co',
  )
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('https://rakjydmgwwgtdislanbt.supabase.co', 'production'),
    /production Supabase origin/i,
  )
})

test('preview CSP accepts only a valid HTTPS Supabase project origin', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs').catch(() => ({}))
  assert.equal(typeof cspOrigin.getSupabaseOrigin, 'function')
  assert.equal(
    cspOrigin.getSupabaseOrigin('https://preview-project.supabase.co', 'preview'),
    'https://preview-project.supabase.co',
  )
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('https://example.com', 'preview'),
    /HTTPS Supabase project URL/i,
  )
})

test('preview and development cannot use the production Supabase project', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', 'preview'),
    /must not use the production Supabase project/i,
  )
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', 'development'),
    /must not use the production Supabase project/i,
  )
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('', 'preview'),
    /HTTPS Supabase project URL/i,
  )
  const previousPublic = process.env.NEXT_PUBLIC_VERCEL_ENV
  const previousServer = process.env.VERCEL_ENV
  try {
    delete process.env.NEXT_PUBLIC_VERCEL_ENV
    delete process.env.VERCEL_ENV
    assert.throws(
      () => cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', ''),
      /must not use the production Supabase project/i,
    )
    assert.throws(
      () => cspOrigin.getSupabaseOrigin('', ''),
      /HTTPS Supabase project URL/i,
    )
  } finally {
    if (previousPublic === undefined) delete process.env.NEXT_PUBLIC_VERCEL_ENV
    else process.env.NEXT_PUBLIC_VERCEL_ENV = previousPublic
    if (previousServer === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = previousServer
  }
})

test('local development may use a loopback Supabase URL, but preview and production may not', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  assert.equal(cspOrigin.getSupabaseOrigin('http://127.0.0.1:54321', 'development'), 'http://127.0.0.1:54321')
  assert.equal(cspOrigin.getSupabaseOrigin('http://localhost:54321', 'development'), 'http://localhost:54321')
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('http://127.0.0.1:54321', 'preview'),
    /HTTPS Supabase project URL/i,
  )
  assert.throws(
    () => cspOrigin.getSupabaseOrigin('http://127.0.0.1:54321', 'production'),
    /HTTPS Supabase project URL|production Supabase origin/i,
  )
})

test('retired Supabase project is refused in every environment', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  for (const environment of ['production', 'preview', 'development', '']) {
    assert.throws(
      () => cspOrigin.getSupabaseOrigin('https://rakjydmgwwgtdislanbt.supabase.co', environment),
      /retired Supabase project|production Supabase origin/i,
    )
  }
  assert.equal(
    cspOrigin.getCspSupabaseOrigin('https://rakjydmgwwgtdislanbt.supabase.co', 'preview'),
    null,
  )
})

test('preview CSP omits the production Supabase origin instead of failing the build', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  assert.equal(typeof cspOrigin.getCspSupabaseOrigin, 'function')
  assert.equal(
    cspOrigin.getCspSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', 'preview'),
    null,
  )
  assert.equal(cspOrigin.getCspSupabaseOrigin('', 'preview'), null)
  assert.equal(
    cspOrigin.getCspSupabaseOrigin('https://preview-project.supabase.co', 'preview'),
    'https://preview-project.supabase.co',
  )
  assert.match(nextConfig, /getCspSupabaseOrigin/)
})

test('production browser detection uses NEXT_PUBLIC_VERCEL_ENV when VERCEL_ENV is absent', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  const previousPublic = process.env.NEXT_PUBLIC_VERCEL_ENV
  const previousServer = process.env.VERCEL_ENV
  try {
    delete process.env.VERCEL_ENV
    process.env.NEXT_PUBLIC_VERCEL_ENV = 'production'
    assert.equal(
      cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', undefined),
      'https://jxbnrkasktbhtiujkhay.supabase.co',
    )
    process.env.NEXT_PUBLIC_VERCEL_ENV = 'preview'
    assert.throws(
      () => cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', undefined),
      /must not use the production Supabase project/i,
    )
    delete process.env.NEXT_PUBLIC_VERCEL_ENV
    assert.throws(
      () => cspOrigin.getSupabaseOrigin('https://jxbnrkasktbhtiujkhay.supabase.co', undefined),
      /must not use the production Supabase project/i,
    )
  } finally {
    if (previousPublic === undefined) delete process.env.NEXT_PUBLIC_VERCEL_ENV
    else process.env.NEXT_PUBLIC_VERCEL_ENV = previousPublic
    if (previousServer === undefined) delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV = previousServer
  }
  assert.match(nextConfig, /NEXT_PUBLIC_VERCEL_ENV/)
})

test('camera permission is limited to MORT same-origin pages and microphone stays disabled', () => {
  assert.match(nextConfig, /camera=\(self\)/)
  assert.match(nextConfig, /microphone=\(\)/)
})
