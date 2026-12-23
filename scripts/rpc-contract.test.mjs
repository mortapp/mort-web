import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, files)
    else if (/\.(ts|tsx)$/.test(entry)) files.push(path)
  }
  return files
}

const appFiles = walk(new URL('../app', import.meta.url).pathname)
const sources = appFiles.map((file) => ({ file, source: readFileSync(file, 'utf8') }))
const combined = sources.map((item) => item.source).join('\n')

const REQUIRED_RPCS = [
  'submit_job_application',
  'save_my_job_v1',
  'save_job_draft_or_publish',
  'update_my_job_application_status_v3',
  'manage_job_v2',
  'send_safe_message_v2',
  'admin_update_report_status',
  'mort_moderate_message',
  'review_payment_dispute',
  'mort_review_job',
  'admin_set_account_status_v2',
  'review_application_proof',
  'complete_job_after_proof',
  'mort_set_guardian_consent',
  'unlink_guardian',
  'get_my_stripe_payout_status',
  'get_stripe_runtime_status',
  'list_my_support_tickets',
  'create_support_conversation',
]

test('website RPC call sites include the documented marketplace and staff contracts', () => {
  for (const rpc of REQUIRED_RPCS) {
    assert.match(combined, new RegExp(`rpc\\('${rpc}'`))
  }
})

test('support pages never query missing support tables', () => {
  for (const { file, source } of sources) {
    if (file.includes('/support') || file.includes('/admin/')) {
      assert.doesNotMatch(source, /from\('support_tickets'\)/)
      assert.doesNotMatch(source, /from\('support_ticket_messages'\)/)
    }
  }
})

test('role-gated actions keep requireRole or requireUser before RPC calls', () => {
  const actionFiles = sources.filter((item) => item.file.endsWith('/actions.ts'))
  for (const { file, source } of actionFiles) {
    if (!source.includes('.rpc(')) continue
    assert.match(source, /requireRole\(|requireUser\(/, file)
  }
})
