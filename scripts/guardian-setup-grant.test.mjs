import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

test('latest profile update grant does not include guardian_setup_status', () => {
  const dir = new URL('../supabase/migrations/', import.meta.url)
  const files = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()
  const revoke = readFileSync(new URL('20261230_revoke_guardian_setup_status_update.sql', dir), 'utf8')
  assert.match(revoke, /revoke update \(guardian_setup_status\) on public\.profiles from authenticated, anon/)
  const laterGrants = files
    .filter((name) => name > '20261230_revoke_guardian_setup_status_update.sql')
    .map((name) => readFileSync(new URL(name, dir), 'utf8'))
    .join('\n')
  assert.doesNotMatch(laterGrants, /grant update \([\s\S]*guardian_setup_status/)
})
