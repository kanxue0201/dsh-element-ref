#!/usr/bin/env node
import { readFile, writeFile, rename, unlink } from 'node:fs/promises'
import { dirname, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
const target = process.argv[2]
if (!target) {
  console.error('usage: node scripts/write-atomic.mjs <target> [source]')
  process.exit(2)
}
const body = process.argv[3]
  ? await readFile(process.argv[3])
  : await new Promise((resolve, reject) => {
    const chunks = []
    process.stdin.on('data', (chunk) => chunks.push(chunk))
    process.stdin.on('end', () => resolve(Buffer.concat(chunks)))
    process.stdin.on('error', reject)
  })
const temp = join(dirname(target), `.${basename(target)}.${process.pid}.tmp`)
await writeFile(temp, body)
try {
  await rename(temp, target)
} catch (error) {
  await unlink(temp).catch(() => {})
  throw error
}
console.log(`wrote ${target} atomically (${body.length} bytes)`)
