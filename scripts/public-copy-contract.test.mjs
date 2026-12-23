import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const files = [
  '../app/layout.tsx',
  '../components/mort-marketing-home.tsx',
  '../components/auth-shell.tsx',
  '../app/(auth)/signup/page.tsx',
  '../app/(auth)/login/page.tsx',
  '../app/app/adult/page.tsx',
]

test('public and auth copy avoid unsupported safety, employment, and payroll claims', () => {
  const combined = files.map((file) => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')
  for (const phrase of [
    'teen-safe',
    'Teen-safe',
    'keep it safe',
    'keep everyone safe',
    'Start and finish PINs',
    'hire verified teens',
    'Hire verified teens',
  ]) {
    assert.equal(combined.includes(phrase), false, `unexpected claim: ${phrase}`)
  }
  assert.match(combined, /does not employ|not an employer|marketplace/i)
})
