import { readFile, writeFile, mkdir, symlink, lstat, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const PKG = 'dsh-element-ref'
const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '..')
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const profileIdx = args.indexOf('--profile')
const profileDir = profileIdx >= 0
  ? resolve(args[profileIdx + 1])
  : resolve(process.env.DSH_HOME ?? `${process.env.USERPROFILE ?? ''}/.dsh`, 'profiles', process.env.DSH_PROFILE ?? 'desktop')
const out = (line) => process.stdout.write(`${line}\n`)
async function exists(path) {
  try { await lstat(path); return true } catch { return false }
}
const manifestPath = `${profileDir}/package.json`
const raw = await readFile(manifestPath, 'utf8')
const manifest = JSON.parse(raw)
const linkSpec = `link:${repo.replaceAll('\\', '/')}`
const bundles = manifest.dsh?.profile?.bundles
if (bundles === undefined) {
  out(`! ${manifestPath} 里没有 dsh.profile.bundles，这看起来不是一个 profile 目录`)
  process.exit(1)
}
const depChanged = manifest.dependencies?.[PKG] !== linkSpec
const bundleChanged = !bundles.includes(PKG)
out(`profile: ${profileDir}`)
out(`  dependencies["${PKG}"]: ${manifest.dependencies?.[PKG] ?? '(缺)'}${depChanged ? '  → 写入 link:' + repo : '  (ok)'}`)
out(`  dsh.profile.bundles: ${bundleChanged ? '(缺) → 追加 ' + PKG + `（第 ${bundles.length + 1} 个）` : '(ok)'}`)
if (depChanged) manifest.dependencies = { ...manifest.dependencies, [PKG]: linkSpec }
if (bundleChanged) bundles.push(PKG)
const linkPath = `${profileDir}/node_modules/${PKG}`
const linkExists = await exists(linkPath)
out(`  node_modules/${PKG}: ${linkExists ? '已存在' : '将创建 junction → ' + repo}`)
if (dryRun) { out('(dry-run：什么都没写)'); process.exit(0) }
if (depChanged || bundleChanged) {
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  out(`已写 ${manifestPath}`)
}
if (!linkExists) {
  await mkdir(`${profileDir}/node_modules`, { recursive: true })
  if (process.platform === 'win32') {
    await symlink(repo, linkPath, 'junction')
  } else {
    await symlink(repo, linkPath, 'dir')
  }
  out(`已建链接 ${linkPath}`)
}
out('完成。重启 DSH 桌面应用后，bundle 才会被合成进运行时。')
void rm
