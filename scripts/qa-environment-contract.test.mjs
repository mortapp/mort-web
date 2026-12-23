import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const PRODUCTION_PROJECT = 'jxbnrkasktbhtiujkhay'

test('example env files keep preview and local QA off the production project', () => {
  const localExample = readFileSync(new URL('../.env.local.example', import.meta.url), 'utf8')
  const qaExample = readFileSync(new URL('../.env.qa.example', import.meta.url), 'utf8')
  assert.match(localExample, /Preview and local QA must use a separate non-production Supabase project/)
  assert.match(localExample, /NEXT_PUBLIC_SUPABASE_URL=https:\/\/your-qa-project\.supabase\.co/)
  assert.doesNotMatch(localExample, new RegExp(`NEXT_PUBLIC_SUPABASE_URL=https://${PRODUCTION_PROJECT}`))
  assert.match(qaExample, /QA_SUPABASE_PROJECT_REF=/)
  assert.doesNotMatch(qaExample, new RegExp(`NEXT_PUBLIC_SUPABASE_URL=https://${PRODUCTION_PROJECT}`))
  assert.doesNotMatch(qaExample, new RegExp(`QA_SUPABASE_PROJECT_REF=${PRODUCTION_PROJECT}`))
  assert.match(localExample, /MORT_ADMIN_REPORT_REVIEW_ENABLED=false/)
})

test('preview runtime refuses the production Supabase project', async () => {
  const cspOrigin = await import('../lib/supabase/csp-origin.mjs')
  assert.throws(
    () => cspOrigin.getSupabaseOrigin(`https://${PRODUCTION_PROJECT}.supabase.co`, 'preview'),
    /must not use the production Supabase project/,
  )
  assert.throws(
    () => cspOrigin.assertSupabaseEnvironment(`https://${PRODUCTION_PROJECT}.supabase.co`, 'development'),
    /must not use the production Supabase project/,
  )
})

test('signup path styles are present in the active stylesheet', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  assert.match(css, /\.signup-path-fieldset/)
  assert.match(css, /\.signup-path-option-panel/)
  assert.match(css, /\.payment-quote/)
  assert.match(css, /\.onboarding-layout/)
})

test('authenticated dashboard QA script fails closed without credentials', () => {
  const source = readFileSync(new URL('../scripts/qa-dashboard-auth-smoke.mjs', import.meta.url), 'utf8')
  assert.match(source, /MORT_QA_TEEN_EMAIL/)
  assert.match(source, /MORT_QA_ADULT_EMAIL/)
  assert.match(source, /MORT_QA_GUARDIAN_EMAIL/)
  assert.match(source, /MORT_QA_ADMIN_EMAIL/)
  assert.match(source, /process\.exit\(code\)/)
  assert.match(source, /fail\([\s\S]*?,\s*2\)/)
  assert.match(source, /jxbnrkasktbhtiujkhay/)
})
