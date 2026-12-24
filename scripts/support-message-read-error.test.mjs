import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const page = readFileSync(new URL('../app/app/support/[id]/page.tsx', import.meta.url), 'utf8')
const list = readFileSync(new URL('../app/app/support/page.tsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../app/app/admin/page.tsx', import.meta.url), 'utf8')

test('support pages do not query the missing production support tables', () => {
  for (const source of [page, list, admin]) {
    assert.doesNotMatch(source, /from\('support_tickets'\)/)
    assert.doesNotMatch(source, /from\('support_ticket_messages'\)/)
  }
  assert.match(page, /support@mortapp\.org/)
  assert.match(list, /support@mortapp\.org/)
  assert.match(admin, /No support-table query is attempted/)
})
