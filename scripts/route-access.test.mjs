import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import {
  dashboardHomeForRole,
  requiredRolesForPath,
  roleMayAccessPath,
} from '../lib/route-access.mjs'

test('role homes stay on the matching dashboard', () => {
  assert.equal(dashboardHomeForRole('teen'), '/app')
  assert.equal(dashboardHomeForRole('adult'), '/app/adult')
  assert.equal(dashboardHomeForRole('guardian'), '/app/guardian')
  assert.equal(dashboardHomeForRole('admin'), '/app/admin')
})

test('role path gates deny cross-role dashboard URLs', () => {
  assert.deepEqual(requiredRolesForPath('/app/teen/jobs'), ['teen'])
  assert.equal(roleMayAccessPath('adult', '/app/teen/jobs'), false)
  assert.equal(roleMayAccessPath('teen', '/app/teen/jobs'), true)
  assert.equal(roleMayAccessPath('teen', '/app/adult/jobs'), false)
  assert.equal(roleMayAccessPath('adult', '/app/adult/assignments'), true)
  assert.equal(roleMayAccessPath('guardian', '/app/admin'), false)
  assert.equal(roleMayAccessPath('admin', '/app/admin'), true)
  assert.equal(roleMayAccessPath('admin', '/app/guardian'), true)
  assert.equal(roleMayAccessPath('teen', '/app/notifications'), true)
  assert.equal(roleMayAccessPath('teen', '/app/guardian/payments'), false)
  assert.equal(roleMayAccessPath('guardian', '/app/guardian/payments'), true)
  assert.equal(roleMayAccessPath('adult', '/app/admin'), false)
  assert.deepEqual(requiredRolesForPath('/app/business/post-job'), ['adult', 'admin'])
  assert.equal(roleMayAccessPath('teen', '/app/business'), false)
  assert.equal(roleMayAccessPath('adult', '/app/business/jobs'), true)
})

test('signed-out app proxy redirects and auth callbacks stay same-origin', () => {
  const proxy = readFileSync(new URL('../lib/supabase/proxy.ts', import.meta.url), 'utf8')
  const callback = readFileSync(new URL('../app/auth/callback/route.ts', import.meta.url), 'utf8')
  const confirm = readFileSync(new URL('../app/auth/confirm/route.ts', import.meta.url), 'utf8')
  assert.match(proxy, /loginRedirect/)
  assert.match(proxy, /isAppPath\(pathname\) && !user/)
  assert.match(callback, /safeNext/)
  assert.match(confirm, /safeNext/)
})

test('teen discovery pages enforce teen role on the server', () => {
  for (const file of [
    '../app/app/teen/jobs/page.tsx',
    '../app/app/teen/jobs/[id]/page.tsx',
    '../app/app/teen/saved/page.tsx',
    '../app/app/teen/applications/page.tsx',
    '../app/app/teen/active/page.tsx',
    '../app/app/teen/earnings/page.tsx',
    '../app/app/teen/reviews/page.tsx',
  ]) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.match(source, /requireRole\(\['teen'\]\)/)
  }
})

test('adult, guardian, and admin layouts enforce server-side roles', () => {
  assert.match(readFileSync(new URL('../app/app/adult/layout.tsx', import.meta.url), 'utf8'), /requireRole\(\['adult', 'admin'\]\)/)
  assert.match(readFileSync(new URL('../app/app/guardian/layout.tsx', import.meta.url), 'utf8'), /requireRole\(\['guardian', 'admin'\]\)/)
  assert.match(readFileSync(new URL('../app/app/admin/layout.tsx', import.meta.url), 'utf8'), /requireRole\(\['admin'\]\)/)
})

test('users without a role are sent to onboarding, and public auth paths are not role-gated', () => {
  assert.equal(dashboardHomeForRole(null), '/app/onboarding')
  assert.equal(dashboardHomeForRole('pending'), '/app/onboarding')
  assert.equal(requiredRolesForPath('/app/onboarding'), null)
  assert.equal(requiredRolesForPath('/login'), null)
  assert.equal(requiredRolesForPath('/auth/callback'), null)
  assert.equal(requiredRolesForPath('/reset-password'), null)
  assert.equal(requiredRolesForPath('/update-password'), null)
  assert.equal(requiredRolesForPath('/safety'), null)
})

test('proxy enforces authentication and role gates for app routes', () => {
  const source = readFileSync(new URL('../lib/supabase/proxy.ts', import.meta.url), 'utf8')
  assert.match(source, /loginRedirect/)
  assert.match(source, /requiredRolesForPath/)
  assert.match(source, /roleMayAccessPath|requiredRoles\.includes/)
})
