import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const auth = readFileSync(new URL('../lib/auth.ts', import.meta.url), 'utf8')
const requireUser = auth.slice(
  auth.indexOf('export async function requireUser() {'),
  auth.indexOf('export async function requireRole', auth.indexOf('export async function requireUser() {')),
)
const requireRole = auth.slice(
  auth.indexOf('export async function requireRole(roles: Role[]) {'),
  auth.indexOf('export function isVerifiedEnough', auth.indexOf('export async function requireRole(roles: Role[]) {')),
)

test('admin and moderator onboarding bypass requires matching active staff assignment', () => {
  assert.match(requireUser, /rpc\('mort_current_staff_roles_v1'\)/)
  assert.match(requireUser, /data\?\.is_admin === true/)
  assert.match(requireUser, /data\?\.is_moderator === true/)
  assert.doesNotMatch(requireUser, /profile\?\.role === 'admin'\) return ctx/)
  assert.doesNotMatch(requireUser, /profile\?\.role === 'moderator'\) return ctx/)
})

test('admin and moderator authorization uses the matching caller-bound staff role', () => {
  assert.match(requireRole, /roles\.includes\('admin'\)/)
  assert.match(requireRole, /roles\.includes\('moderator'\)/)
  assert.match(requireRole, /rpc\('mort_current_staff_roles_v1'\)/)
  assert.match(requireRole, /data\?\.is_admin === true/)
  assert.match(requireRole, /data\?\.is_moderator === true/)
  assert.doesNotMatch(requireRole, /profileRole === 'admin'\) return ctx/)
  assert.doesNotMatch(requireRole, /profileRole === 'moderator'\) return ctx/)
})

test('ordinary marketplace roles retain DOB, active-account, and onboarding gates', () => {
  assert.match(requireRole, /!ctx\.profile\?\.date_of_birth/)
  assert.match(requireRole, /ctx\.profile\.account_status !== 'active'/)
  assert.match(requireRole, /!ctx\.profile\.onboarding_completed_at/)
})
