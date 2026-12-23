#!/usr/bin/env node
/**
 * Authenticated dashboard smoke for the four MORT roles.
 * Uses only QA credentials and a non-production Supabase project.
 * Missing credentials fail closed; this script never treats a skip as a pass.
 */
import { createClient } from '@supabase/supabase-js'

const PRODUCTION_PROJECT = 'jxbnrkasktbhtiujkhay'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
const previewUrl = String(process.env.PREVIEW_URL || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')

const roles = [
  { name: 'teen', email: process.env.MORT_QA_TEEN_EMAIL, password: process.env.MORT_QA_TEEN_PASSWORD, home: '/app', forbidden: ['/app/adult', '/app/guardian', '/app/admin'] },
  { name: 'adult', email: process.env.MORT_QA_ADULT_EMAIL, password: process.env.MORT_QA_ADULT_PASSWORD, home: '/app/adult', forbidden: ['/app/teen/jobs', '/app/guardian', '/app/admin'] },
  { name: 'guardian', email: process.env.MORT_QA_GUARDIAN_EMAIL, password: process.env.MORT_QA_GUARDIAN_PASSWORD, home: '/app/guardian', forbidden: ['/app/teen/jobs', '/app/adult', '/app/admin'] },
  { name: 'admin', email: process.env.MORT_QA_ADMIN_EMAIL, password: process.env.MORT_QA_ADMIN_PASSWORD, home: '/app/admin', forbidden: ['/app/teen/jobs'] },
]

function fail(message, code = 1) {
  console.error(message)
  process.exit(code)
}

if (!url || !key) {
  fail('QA dashboard smoke requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.', 2)
}
if (url.includes(PRODUCTION_PROJECT)) {
  fail('QA dashboard smoke refuses the production Supabase project.', 2)
}
if (!previewUrl) {
  fail('QA dashboard smoke requires PREVIEW_URL or NEXT_PUBLIC_SITE_URL.', 2)
}

const missing = roles.filter((role) => !role.email || !role.password).map((role) => role.name)
if (missing.length) {
  fail(`QA dashboard smoke is blocked: missing credentials for ${missing.join(', ')}.`, 2)
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function signIn(role) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: role.email,
    password: role.password,
  })
  if (error || !data.session) {
    fail(`${role.name} sign-in failed: ${error?.message || 'no session'}`)
  }
  return data.session
}

async function fetchPath(path, accessToken) {
  const response = await fetch(`${previewUrl}${path}`, {
    redirect: 'manual',
    headers: {
      cookie: `sb-access-token=${accessToken}`,
    },
  })
  return response
}

let failures = 0
for (const role of roles) {
  const session = await signIn(role)
  const home = await fetchPath(role.home, session.access_token)
  if (![200, 307, 302].includes(home.status)) {
    console.error(`${role.name} home ${role.home} returned ${home.status}`)
    failures += 1
  } else {
    console.log(`${role.name} home ${role.home} -> ${home.status}`)
  }
  for (const path of role.forbidden) {
    const response = await fetchPath(path, session.access_token)
    if (response.status === 200) {
      console.error(`${role.name} unexpectedly reached ${path}`)
      failures += 1
    } else {
      console.log(`${role.name} blocked from ${path} -> ${response.status}`)
    }
  }
  await supabase.auth.signOut()
}

if (failures) fail(`QA dashboard smoke failed ${failures} check(s).`)
console.log('QA dashboard smoke completed for teen, adult, guardian, and admin.')
