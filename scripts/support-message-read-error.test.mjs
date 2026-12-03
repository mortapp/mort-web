import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const page = readFileSync(new URL('../app/app/support/[id]/page.tsx', import.meta.url), 'utf8')

test('support detail route does not query the absent production ticket schema', () => {
  assert.doesNotMatch(page, /\.from\('(support_tickets|support_ticket_messages)'\)/)
  assert.match(page, /Ticket unavailable/)
  assert.match(page, /support@mortapp\.org/)
})
