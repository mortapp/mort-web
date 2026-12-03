import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const source = await readFile(new URL('../lib/zoom.ts', import.meta.url), 'utf8')

test('Zoom integration stays server-only and uses account-credentials OAuth', () => {
  assert.match(source, /import ['"]server-only['"]?/)
  assert.match(source, /grant_type: 'account_credentials'/)
  assert.match(source, /ZOOM_ACCOUNT_ID/)
  assert.match(source, /ZOOM_CLIENT_ID/)
  assert.match(source, /ZOOM_CLIENT_SECRET/)
  assert.doesNotMatch(source, /NEXT_PUBLIC_ZOOM/)
})

test('MORT interview meetings are scheduled for ten minutes in Pacific Time', () => {
  assert.match(source, /duration: 10/)
  assert.match(source, /timezone: 'America\/Los_Angeles'/)
  assert.match(source, /type: 2/)
})

test('participant protections are requested and recording is disabled by default', () => {
  assert.match(source, /waiting_room: true/)
  assert.match(source, /join_before_host: false/)
  assert.match(source, /auto_recording: 'none'/)
  assert.match(source, /password: newPasscode\(\)/)
})

test('host start URL and credentials are never returned from the integration', () => {
  assert.doesNotMatch(source, /start_url/)
  assert.match(source, /joinUrl: meeting\.join_url/)
  assert.match(source, /return \{\s*id: String\(meeting\.id\),\s*joinUrl:/)
})
