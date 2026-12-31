import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import {
  DISABLED_RPCS,
  EDGE_FUNCTIONS,
  FORBIDDEN_TABLES,
  PRODUCTION_RPCS,
  PRODUCTION_TABLES,
} from '../lib/backend-contract.mjs'

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, files)
    else if (/\.(ts|tsx|mjs|js)$/.test(entry)) files.push(path)
  }
  return files
}

const roots = ['../app', '../lib'].map((relative) => new URL(relative, import.meta.url).pathname)
const files = roots.flatMap((root) => walk(root))
const sources = files.map((file) => ({ file, source: readFileSync(file, 'utf8') }))
const combined = sources.map((item) => item.source).join('\n')

function collect(pattern) {
  return [...combined.matchAll(pattern)].map((match) => match[1])
}

test('every website RPC is on the Mort PR 155 production contract', () => {
  const used = new Set(collect(/\.rpc\(\s*['"]([^'"]+)['"]/g))
  for (const rpc of used) {
    assert.equal(PRODUCTION_RPCS.includes(rpc), true, `unexpected RPC ${rpc}`)
    assert.equal(DISABLED_RPCS.includes(rpc), false, `disabled RPC ${rpc} must not be called`)
  }
  for (const rpc of PRODUCTION_RPCS) {
    assert.equal(used.has(rpc), true, `missing website call for ${rpc}`)
  }
})

test('every website table query is on the production catalog and forbidden tables stay unused', () => {
  const used = new Set(collect(/\.from\(\s*['"]([^'"]+)['"]/g))
  for (const table of used) {
    if (table === 'verification-evidence' || table === 'proof-uploads') continue
    assert.equal(PRODUCTION_TABLES.includes(table), true, `unexpected table ${table}`)
  }
  for (const table of FORBIDDEN_TABLES) {
    assert.equal(used.has(table), false, `forbidden table ${table} is queried`)
  }
})

test('the only Edge Function invocation is password-guard', () => {
  const used = new Set([
    ...collect(/functions\.invoke\(\s*['"]([^'"]+)['"]/g),
    ...collect(/\/functions\/v1\/([A-Za-z0-9_-]+)/g),
  ])
  assert.deepEqual([...used].sort(), [...EDGE_FUNCTIONS].sort())
})

test('staff and proof call sites use production enums and parameter names', () => {
  const adminActions = readFileSync(new URL('../app/app/admin/actions.ts', import.meta.url), 'utf8')
  const adultActions = readFileSync(new URL('../app/app/adult/actions.ts', import.meta.url), 'utf8')
  const adultJob = readFileSync(new URL('../app/app/adult/jobs/[id]/page.tsx', import.meta.url), 'utf8')
  const support = readFileSync(new URL('../app/app/support/page.tsx', import.meta.url), 'utf8')
  assert.match(adminActions, /p_job_id: parsed\.jobId/)
  assert.match(adminActions, /p_approve: parsed\.approve/)
  assert.match(adminActions, /p_status: 'active'/)
  assert.match(adultActions, /p_action: parsed\.action/)
  assert.match(adultJob, /value="approved"/)
  assert.match(adultJob, /value="rejected"/)
  assert.doesNotMatch(adultJob, /value="approve"/)
  assert.match(support, /account_sign_in/)
  assert.doesNotMatch(support, /value="pending"/)
})
