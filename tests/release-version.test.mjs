import assert from 'node:assert/strict'
import test from 'node:test'
import { releaseVersion } from '../scripts/release-version.mjs'

const before = { name: '@example/flow', version: '0.9.9' }
const candidate = { ...before, version: '0.10.0' }
const registry = { name: before.name, 'dist-tags': { latest: before.version }, versions: {} }

test('unchanged versions skip release without contacting npm', async () => {
  assert.equal(await releaseVersion(before, { ...before, description: 'Updated' }, 'sha', assert.fail), '')
})

test('a new stable version is compared numerically against main and npm', async () => {
  for (const version of ['0.9.10', '0.10.0', '1.0.0']) {
    assert.equal(await releaseVersion(before, { ...before, version }, 'sha', () => registry), version)
  }
  await assert.rejects(releaseVersion(before, candidate, 'sha', () => ({
    ...registry, 'dist-tags': { latest: '1.0.0' },
  })), /must be newer/)
})

test('renames, rollbacks and non-stable versions do not reach npm', async () => {
  await assert.rejects(releaseVersion(before, { ...candidate, name: 'other' }, 'sha', assert.fail), /name changed/)
  for (const version of ['0.8.0', '1.0.0-beta.1', '1.02.0', '1.0', undefined]) {
    await assert.rejects(releaseVersion(before, { ...before, version }, 'sha', assert.fail), /newer|stable/)
  }
})

test('a published commit is a no-op on retry, and a different commit cannot reuse its version', async () => {
  const published = () => ({ ...registry, versions: { [candidate.version]: { gitHead: 'sha' } } })
  assert.equal(await releaseVersion(before, candidate, 'sha', published), '')
  await assert.rejects(releaseVersion(before, candidate, 'other', published), /already exists/)
})

test('registry failures and incomplete responses stop a release', async () => {
  await assert.rejects(releaseVersion(before, candidate, 'sha', () => Promise.reject(new Error('offline'))), /offline/)
  await assert.rejects(releaseVersion(before, candidate, 'sha', () => ({})), /metadata/)
  await assert.rejects(releaseVersion(before, candidate, 'sha', () => ({ ...registry, 'dist-tags': {} })), /stable/)
})
