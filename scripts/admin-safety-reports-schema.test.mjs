import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const page = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')
const actions = readFileSync(new URL('../app/app/admin/actions.ts', import.meta.url), 'utf8')

test('admin dashboard reads the production safety_reports schema', () => {
  assert.match(page, /from\('safety_reports'\)/)
  assert.match(page, /reporter_id,reported_user_id,category,description,status,severity,immediate_danger,created_at,assigned_to/)
  assert.doesNotMatch(page, /from\('reports'\)/)
  assert.match(page, /title={r\.category}/)
  assert.match(page, /subtitle={r\.description}/)
})

test('admin dashboard gates support-ticket queries behind a server-only rollout flag', () => {
  assert.match(page, /const supportEnabled = process\.env\.MORT_SUPPORT_TICKETS_ENABLED === 'true'/)
  assert.match(page, /const supportTicketsQuery = supportEnabled/)
  assert.match(page, /supportEnabled && ticketIds\.length/)
  assert.match(page, /No support-table query is attempted/)
})

test('admin report decisions remain disabled until the audited RPC migration is deployed', () => {
  assert.match(page, /const reportReviewEnabled = process\.env\.MORT_ADMIN_REPORT_REVIEW_ENABLED === 'true'/)
  assert.match(page, /reportReviewEnabled \? \(/)
})

test('report-review server action independently enforces the rollout flag', () => {
  assert.match(actions, /MORT_ADMIN_REPORT_REVIEW_ENABLED !== 'true'/)
  assert.match(actions, /admin_update_safety_report_v1/)
})
