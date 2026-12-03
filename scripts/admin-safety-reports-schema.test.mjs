import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const page = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')

test('admin dashboard reads the production safety_reports schema', () => {
  assert.match(page, /from\('safety_reports'\)/)
  assert.match(page, /reporter_id,reported_user_id,category,description,status,severity,immediate_danger,created_at,assigned_to/)
  assert.doesNotMatch(page, /from\('reports'\)/)
  assert.match(page, /title={r\.category}/)
  assert.match(page, /subtitle={r\.description}/)
})

test('admin dashboard does not query an absent support-ticket table', () => {
  assert.doesNotMatch(page, /from\('support_tickets'\)/)
  assert.match(page, /Support inbox is not configured/)
  assert.match(page, /No ticket query is attempted/)
  assert.match(page, /const ticketsError = new Error\('Support inbox is not configured'\)/)
})
