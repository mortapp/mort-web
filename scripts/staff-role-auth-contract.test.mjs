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

test('admin onboarding bypass requires an active private staff assignment', () => {
  assert.match(requireUser, /rpc\('mort_current_staff_roles_v1'\)/)
  assert.match(requireUser, /!error && data\?\.is_admin === true/)
  assert.doesNotMatch(requireUser, /profile\?\.role === 'admin'\) return ctx/)
})

test('admin authorization fails closed when the staff-role RPC is missing or errors', () => {
  assert.match(requireRole, /roles\.includes\('admin'\)/)
  assert.match(requireRole, /rpc\('mort_current_staff_roles_v1'\)/)
  assert.match(requireRole, /!error && data\?\.is_admin === true/)
  assert.doesNotMatch(requireRole, /profileRole === 'admin'\) return ctx/)
})

test('ordinary marketplace roles retain DOB, active-account, and onboarding gates', () => {
  assert.match(requireRole, /!ctx\.profile\?\.date_of_birth/)
  assert.match(requireRole, /ctx\.profile\.account_status !== 'active'/)
  assert.match(requireRole, /!ctx\.profile\.onboarding_completed_at/)
})
