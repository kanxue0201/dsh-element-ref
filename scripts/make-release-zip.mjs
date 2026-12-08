#!/usr/bin/env node
/**
 * Build `releases/dsh-element-ref-<version>.zip` from a committed tree.
 *
 * The archive mirrors what the release notes tell people to download: the two
 * halves of the plugin, the manifest, the docs and the installer, rooted at
 * `dsh-element-ref/`. `git archive` is used so the zip can only ever contain
 * committed content and never picks up local scratch files.
 *
 *     node scripts/make-release-zip.mjs            # HEAD
 *     node scripts/make-release-zip.mjs --from v0.10.0
 */

import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PREFIX = 'dsh-element-ref/'
const ENTRIES = [
  'lib',
  'assets',
  'cordis.patch.yml',
  'package.json',
  'README.md',
  'CHANGELOG.md',
  'LICENSE',
  'scripts/install-into-profile.mjs',
]

const fromIndex = process.argv.indexOf('--from')
const ref = fromIndex === -1 ? 'HEAD' : process.argv[fromIndex + 1]
if (ref === undefined) {
  console.error('用法：node scripts/make-release-zip.mjs [--from <ref>]')
  process.exit(2)
}

const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const outDir = join(ROOT, 'releases')
const outFile = join(outDir, `dsh-element-ref-${manifest.version}.zip`)

mkdirSync(outDir, { recursive: true })
execFileSync(
  'git',
  ['archive', '--format=zip', `--prefix=${PREFIX}`, `--output=${outFile}`, ref, '--', ...ENTRIES],
  { cwd: ROOT, stdio: 'inherit' },
)

const bytes = statSync(outFile).size
console.log(`${outFile}  ${bytes} B  (${manifest.name}@${manifest.version}, from ${ref})`)
