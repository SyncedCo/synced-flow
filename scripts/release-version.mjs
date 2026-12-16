import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'

function parts(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`Expected a stable major.minor.patch version, got ${version}`)
  }
  return version.split('.').map(BigInt)
}

function requireIncrease(version, previous) {
  const next = parts(version)
  const base = parts(previous)
  const index = next.findIndex((value, i) => value !== base[i])
  if (index === -1 || next[index] < base[index]) {
    throw new Error(`Release ${version} must be newer than ${previous}`)
  }
}

export async function releaseVersion(before, current, sha, getRegistry) {
  const { name, version } = current
  if (!name || name !== before.name) throw new Error('Package name changed')
  if (version === before.version) return ''
  requireIncrease(version, before.version)

  const registry = await getRegistry(name)
  if (registry.name !== name || !registry.versions) throw new Error('Unexpected npm metadata')
  const published = registry.versions[version]
  if (published) {
    if (published.gitHead === sha) return ''
    throw new Error(`${name}@${version} already exists on npm`)
  }
  requireIncrease(version, registry['dist-tags']?.latest)
  return version
}

if (import.meta.main) {
  const { BEFORE, GITHUB_SHA, GITHUB_OUTPUT } = process.env
  const previous = JSON.parse(execFileSync('git', ['show', `${BEFORE}:package.json`], { encoding: 'utf8' }))
  const current = JSON.parse(readFileSync('package.json', 'utf8'))
  const version = await releaseVersion(previous, current, GITHUB_SHA, async name => {
    const registry = execFileSync('npm', ['config', 'get', 'registry'], { encoding: 'utf8' }).trim()
    const response = await fetch(new URL(encodeURIComponent(name), registry), { signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`)
    return response.json()
  })
  console.log(version ? `Release ${current.name}@${version}` : 'No new package version to publish')
  appendFileSync(GITHUB_OUTPUT, `version=${version}\n`)
}
