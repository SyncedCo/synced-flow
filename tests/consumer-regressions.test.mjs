import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const cli = join(packageRoot, 'bin/synced-flow.mjs')
const popoverFamily = ['sf-popover', 'sf-menu-popover', 'sf-menu', 'sf-tooltip', 'sf-toast', 'sf-banner', 'sf-drawer']

function buildProject(config) {
  const cwd = mkdtempSync(join(tmpdir(), 'synced-flow-regression-'))
  mkdirSync(join(cwd, 'src'), { recursive: true })
  writeFileSync(join(cwd, 'src/App.jsx'), '<nav class="sf-nav"><a class="sf-nav__link" href="/">Home</a></nav>\n')
  writeFileSync(join(cwd, 'synced-flow.config.mjs'), `export default ${JSON.stringify({ scan: ['src'], out: 'out.css', ...config }, null, 2)}\n`)
  execFileSync(process.execPath, [cli, 'build', '--cwd', cwd, '--quiet'], { encoding: 'utf8' })
  return readFileSync(join(cwd, 'out.css'), 'utf8')
}

function cssRules(css) {
  const rules = []
  const pattern = /([^{}]+)\{([^{}]*)\}/g
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(pattern)) {
    rules.push({ selectors: match[1].trim().split(/,(?![^(]*\))/).map((selector) => selector.trim()), body: match[2] })
  }
  return rules
}

function lastCompound(selector) {
  // The part after the last combinator that is not inside brackets or parentheses.
  let depth = 0
  let start = 0
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index]
    if (char === '(' || char === '[') depth += 1
    else if (char === ')' || char === ']') depth -= 1
    else if (depth === 0 && /[\s>+~]/.test(char)) start = index + 1
  }
  return selector.slice(start)
}

function sfClasses(css) {
  return new Set(css.match(/\.sf-[a-zA-Z0-9_-]+/g) ?? [])
}

test('closed popover-family elements are never given a display value', () => {
  const css = readFileSync(join(packageRoot, 'components.css'), 'utf8')
  const offenders = []

  for (const rule of cssRules(css)) {
    if (!/(^|;|\s)display\s*:/.test(rule.body) || /display\s*:\s*none/.test(rule.body)) continue
    for (const selector of rule.selectors) {
      // A selector reaches a closed [popover] when it names a family class on its
      // last compound and does not limit that compound to open or non-popover use.
      const compound = lastCompound(selector)
      const family = popoverFamily.find((name) => new RegExp(`\\.${name}(?![a-zA-Z0-9_-])`).test(compound))
      if (!family) continue
      if (/:popover-open|:not\(\[popover\]\)/.test(compound)) continue
      offenders.push(selector)
    }
  }

  assert.deepEqual(offenders, [], 'popover-family display rules are scoped to :popover-open or :not([popover])')
})

test('include-core build contains every class from the shipped layer files', () => {
  const css = buildProject({ includeCore: true, includeDefaults: true })
  const built = sfClasses(css)
  const shipped = ['reset.css', 'base.css', 'defaults.css', 'layout.css', 'components.css', 'utilities.css']
    .flatMap((file) => [...sfClasses(readFileSync(join(packageRoot, file), 'utf8'))])
  const missing = [...new Set(shipped)].filter((name) => !built.has(name))

  assert.deepEqual(missing, [], 'one-file build includes the shipped layers')
  assert.match(css, /^\s{2}\.sf-nav \{/m, 'base .sf-nav rule is included')
  assert.match(css, /^\s{2}\.sf-nav__link \{/m, 'base .sf-nav__link rule is included')
  assert.equal(css.match(/^@layer [a-z, ]+;$/gm)?.length, 1, 'one layer order statement')
  assert.doesNotMatch(css, /Edit src\/tokens\.mjs or scripts\/build-css\.mjs/, 'shipped file headers are stripped')
})

test('config theme values override shipped tokens in the one-file build', () => {
  const css = buildProject({ includeCore: true, theme: { colours: { primary: 'oklch(50% 0.2 300)', brand: 'oklch(60% 0.2 30)' } } })
  const themePrimary = css.indexOf('--sf-colour-primary: oklch(50% 0.2 300);')
  const lastShippedPrimary = css.lastIndexOf('--sf-colour-primary:', themePrimary - 1)
  const shippedDark = css.indexOf('.sf-theme-dark, [data-sf-theme="dark"] {')

  assert.ok(lastShippedPrimary !== -1 && themePrimary > lastShippedPrimary, 'theme token comes after every shipped definition')
  assert.ok(shippedDark !== -1 && shippedDark < themePrimary, 'shipped dark block is present')
  assert.match(css, /:root:where\(:not\(\.sf-theme-dark, \[data-sf-theme="dark"\]\)\) \{\n\s+--sf-colour-primary: oklch\(50% 0\.2 300\);/, 'light theme colours skip a dark root')
  assert.doesNotMatch(css.slice(shippedDark), /color-scheme: light;/, 'nothing resets color-scheme after the dark block')
  assert.match(css, /:root \{\n\s+--sf-colour-brand: oklch\(60% 0\.2 30\);/, 'colours with no dark value stay on :root')
})

test('component theme settings emit tokens the shipped component CSS reads', () => {
  const css = buildProject({
    theme: {
      components: {
        button: { radius: '1rem', blockSize: '3rem', paddingInline: '2rem' },
        card: { radius: '1.5rem', padding: '2.5rem', shadow: 'none' },
        input: { radius: '0.25rem', blockSize: '2.5rem' },
      },
    },
  })
  const shipped = ['components.css', 'base.css', 'layout.css'].map((file) => readFileSync(join(packageRoot, file), 'utf8')).join('\n')
  const expected = {
    '--sf-button-radius': '1rem',
    '--sf-button-block-size': '3rem',
    '--sf-button-padding-inline': '2rem',
    '--sf-card-radius': '1.5rem',
    '--sf-card-padding': '2.5rem',
    '--sf-card-shadow': 'none',
    '--sf-input-radius': '0.25rem',
    '--sf-input-block-size': '2.5rem',
  }

  for (const [token, value] of Object.entries(expected)) {
    assert.ok(css.includes(`${token}: ${value};`), `${token} is emitted`)
    assert.ok(shipped.includes(`var(${token}`), `${token} is read by shipped CSS`)
  }
  assert.ok(css.includes('--card-shadow: none;'), 'unprefixed alias is kept for existing projects')
})

test('lint does not flag the configured one-file output as a project token override', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'synced-flow-regression-'))
  mkdirSync(join(cwd, 'src'), { recursive: true })
  writeFileSync(join(cwd, 'src/App.jsx'), '<nav class="sf-nav"></nav>\n')
  writeFileSync(join(cwd, 'synced-flow.config.mjs'), `export default ${JSON.stringify({ scan: ['src'], out: 'src/site.css', includeCore: true })}\n`)
  execFileSync(process.execPath, [cli, 'build', '--cwd', cwd, '--quiet'], { encoding: 'utf8' })
  const output = JSON.parse(execFileSync(process.execPath, [cli, 'lint', '--cwd', cwd, '--json'], { encoding: 'utf8' }))

  assert.equal(output.issues.some((issue) => issue.rule === 'theme-override-in-css'), false)
})
