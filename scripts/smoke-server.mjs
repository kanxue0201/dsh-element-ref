/**
 * Host-half smoke test: mount lib/index.js against a stand-in webServer, exercise
 * every route, and check the picker placeholder got substituted.
 *
 *   node scripts/smoke-server.mjs
 */
import { createServer, request } from 'node:http'
import { readFileSync as readText, rmSync, writeFileSync as writeText } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'

// Keep this run's log in a file of its own: the real one is what a live failure is read from, and
// trimming it down for a test would throw that away. The limit stays tiny so the trim is observable.
process.env.DSH_ELEMENT_REF_LOG = joinPath(tmpdir(), 'dsh-element-ref-smoke.log')
process.env.DSH_ELEMENT_REF_LOG_LIMIT = '4'
// A tool call may wait this long for a just-picked picture's screenshot; keep the non-arrival check short.
process.env.DSH_ELEMENT_REF_SHOT_WAIT_MS = '600'
writeText(process.env.DSH_ELEMENT_REF_LOG, '')
// A run starts from an empty ledger, never from the user's real saved state.
process.env.DSH_ELEMENT_REF_DATA = joinPath(tmpdir(), `dsh-element-ref-smoke-${process.pid}-${Date.now()}.json`)
rmSync(process.env.DSH_ELEMENT_REF_DATA, { force: true })

import { apply, inject, name } from '../lib/index.js'

const routes = new Map()
const effects = []
const tools = new Map()

// Stand-in for the host's attachment store: enough to prove the tool verifies and saves a real PNG
// and hands the durable reference to the renderer. The real store does a full image decode itself.
const savedImages = []
let attachmentsOn = true
const fakeAttachments = {
  async saveImage(input) {
    if (!input || !(input.data instanceof Uint8Array)) throw new Error('image data must be bytes')
    const data = input.data
    if (input.mediaType !== 'image/png') throw new Error('unsupported image type ' + input.mediaType)
    if (data.length < 24 || data[0] !== 0x89 || data[1] !== 0x50 || data[2] !== 0x4e || data[3] !== 0x47) {
      throw new Error('not a PNG')
    }
    const width = ((data[16] << 24) | (data[17] << 16) | (data[18] << 8) | data[19]) >>> 0
    const height = ((data[20] << 24) | (data[21] << 16) | (data[22] << 8) | data[23]) >>> 0
    let hash = 2166136261
    for (const byte of data) hash = Math.imul(hash ^ byte, 16777619) >>> 0
    const ref = {
      attachmentId: 'sha256:' + hash.toString(16).padStart(8, '0').repeat(8),
      mediaType: input.mediaType,
      bytes: data.byteLength,
      width,
      height,
      ...(typeof input.name === 'string' && input.name !== '' ? { name: input.name } : {}),
    }
    savedImages.push({ input, ref })
    return ref
  },
}

// The host exposes `connection` (where the interface logs in). This harness toggles it so both
// fences can be exercised: the composition's own rejection when it exists, and the header fence
// that keeps a plugin working on a host which does not expose one.
let connectionOn = false
let connectionSays
const connection = {
  requestRejection() {
    return connectionSays
  },
}

const ctx = {
  get(key) {
    if (key === 'attachments' && attachmentsOn) return fakeAttachments
    return key === 'connection' && connectionOn ? connection : undefined
  },
  effect(factory, label) {
    const dispose = factory()
    effects.push({ label, dispose })
    return dispose
  },
  tools: {
    register(definition) {
      tools.set(definition.name, definition)
      return () => tools.delete(definition.name)
    },
  },
  webServer: {
    getOrigin: () => `http://127.0.0.1:${server.address().port}`,
    get port() {
      return server.address().port
    },
    register(route) {
      if (routes.has(route.path)) throw new Error(`duplicate route ${route.path}`)
      routes.set(route.path, route)
      return () => routes.delete(route.path)
    },
  },
}

const server = createServer((req, res) => {
  const route = routes.get(new URL(req.url, 'http://127.0.0.1').pathname)
  if (!route) {
    res.writeHead(404).end('no route')
    return
  }
  Promise.resolve(route.handler(req, res)).catch((error) => {
    res.writeHead(500).end(String(error))
  })
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

let failures = 0
const check = (ok, label, detail) => {
  if (ok) process.stdout.write(`  ok   ${label}\n`)
  else {
    failures += 1
    process.stdout.write(`  FAIL ${label}${detail === undefined ? '' : ` — ${detail}`}\n`)
  }
}

apply(ctx)
check(name === 'dsh-element-ref', 'plugin name')
check(JSON.stringify(inject) === '["webServer","tools"]', 'injects webServer and tools')
const tool = tools.get('element_ref_details')
check(tool !== undefined, 'registers the details tool')
check(tool && typeof tool.execute === 'function' && typeof tool.output.render === 'function', 'the tool executes and renders')
const ROUTES = ['picker.js', 'collect', 'draft', 'chip', 'items', 'update', 'command', 'commands', 'jobs', 'job-result', 'restore', 'delete', 'clear', 'consume', 'purge', 'reassign', 'debug', 'shot']
check(
  ROUTES.every((name) => routes.has(`/element-ref/${name}`)) && routes.size === ROUTES.length,
  'every route registered',
  [...routes.keys()].join(', '),
)

const picker = await (await fetch(`${base}/element-ref/picker.js`)).text()
check(picker.includes(`"${base}/element-ref"`) || picker.includes(`'${base}/element-ref'`), 'picker endpoint substituted')
check(!picker.includes('%%ENDPOINT%%'), 'no placeholder left in picker')
check(picker.includes('captureSnapshot') || picker.includes('outerHTML'), 'picker builds a descriptor')

const empty = await (await fetch(`${base}/element-ref/items`)).json()
check(Array.isArray(empty.items) && empty.items.length === 0, 'list starts empty')
check(empty.endpoint === `${base}/element-ref`, 'list reports its endpoint', empty.endpoint)

// --- a live draft: what the page is still writing shows up in the composer ---------------
const drafted = await (await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ draftId: 'd1', order: 1, selector: '#hero-name', tag: 'h1', comment: '再大一点' }),
})).json()
check(drafted.ok === true && drafted.ref === 'draft-d1', 'draft accepted', JSON.stringify(drafted))
const withDraft = await (await fetch(`${base}/element-ref/items`)).json()
check(
  withDraft.items.length === 1 && withDraft.items[0].draft === true && withDraft.items[0].comment === '再大一点',
  'draft shows up in the list',
  JSON.stringify(withDraft.items),
)
await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ draftId: 'd1', remove: true }),
})
const noDraft = await (await fetch(`${base}/element-ref/items`)).json()
check(noDraft.items.length === 0, 'draft withdrawn', JSON.stringify(noDraft.items))

const descriptor = {
  page: 'http://localhost:5173/pricing',
  pageTitle: 'Pricing',
  selector: '#plan-pro > button.cta',
  tag: 'button',
  id: '',
  classes: 'cta',
  text: 'Go Pro',
  outerHTML: '<button class="cta">Go Pro</button>',
  styles: { color: 'rgb(255, 255, 255)', 'background-color': 'rgb(47, 107, 255)' },
  source: 'src/components/Pricing.tsx:42:9',
  ancestors: 'main#app > section.plans > div#plan-pro',
  role: 'button',
  pickedAt: new Date().toISOString(),
}
const collected = await fetch(`${base}/element-ref/collect`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(descriptor),
})
const collectedBody = await collected.json()
check(collected.status === 200 && collectedBody.ref === 'el-1', 'collect stores a descriptor', JSON.stringify(collectedBody))
check(collected.headers.get('access-control-allow-origin') === '*', 'collect answers CORS')

const one = await (await fetch(`${base}/element-ref/items`)).json()
check(one.items.length === 1 && one.items[0].selector === descriptor.selector, 'list returns the pick')
check(typeof one.items[0].receivedAt === 'string', 'pick carries receivedAt')

// The model-facing rows say at least what the message card says: the source hint, the ancestors,
// the role and the id travel with the row instead of living only in the prompt text.
const earlyRows = JSON.parse((await tools.get('element_ref_details').execute({})).text)
check(earlyRows.length === 1 && earlyRows[0].source === descriptor.source, 'the tool row carries the source hint', JSON.stringify(earlyRows[0]).slice(0, 200))
check(earlyRows[0].ancestors === descriptor.ancestors && earlyRows[0].role === 'button', 'the tool row carries ancestors and role')
check('elementId' in earlyRows[0] && earlyRows[0].elementId === '', 'the tool row carries the elementId field')
check(!('textRange' in earlyRows[0]), 'a plain element pick carries no text range field', JSON.stringify(earlyRows[0]).slice(0, 120))

// 还没发出去的草稿也要能读：用户刚点完、还没按发送的时候，工具就要看得见这一行。
const earlyDraft = await (await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ draftId: 'live-1', order: 2, selector: '#hero-cta', tag: 'button', text: 'Go Pro', comment: '' }),
})).json()
check(earlyDraft.ok === true, 'a draft is stored before it is sent', JSON.stringify(earlyDraft))
const detailRows = JSON.parse((await tools.get('element_ref_details').execute({})).text)
check(detailRows.length === 2 && detailRows.some((row) => row.tag === 'button' && row.selector === '#hero-cta'), 'the tool lists an unsent draft too', JSON.stringify(detailRows.map((row) => row.tag + ' ' + row.selector)))
await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ draftId: 'live-1', remove: true }),
})

// --- model reads of the live page: a job queue the renderer drains and answers -------------------
const resolveTool = tools.get('element_ref_resolve')
const verifyTool = tools.get('element_ref_verify')
check(resolveTool && verifyTool && typeof resolveTool.execute === 'function', 'registers the resolve and verify tools')

const unknownOrder = JSON.parse((await verifyTool.execute({ order: 9 })).text)
check(unknownOrder.ok === false && /no annotation with order 9/.test(unknownOrder.error), 'verify names the missing annotation', JSON.stringify(unknownOrder))
const emptySelector = JSON.parse((await resolveTool.execute({ selector: '  ' })).text)
check(emptySelector.ok === false && emptySelector.error === 'selector is empty', 'resolve refuses an empty selector', JSON.stringify(emptySelector))

const pendingResolve = resolveTool.execute({ selector: '#plan-pro > button.cta', text: 'Pro', waitMs: 1200 })
await new Promise((resolve) => setTimeout(resolve, 30))
const queued = await (await fetch(`${base}/element-ref/jobs?since=0`)).json()
const inspectJob = queued.jobs && queued.jobs[0]
check(queued.jobs.length === 1 && inspectJob.type === 'inspect' && inspectJob.selector === '#plan-pro > button.cta', 'resolve queues one inspect job', JSON.stringify(queued))
check(inspectJob.expect === null && inspectJob.pickText === 'Pro' && inspectJob.waitMs === 1200 && inspectJob.retries === 0, 'the job carries the read parameters', JSON.stringify(inspectJob))
check(queued.version === inspectJob.id, 'the jobs cursor is the entry id', JSON.stringify(queued))
const answered = await fetch(`${base}/element-ref/job-result`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ id: inspectJob.id, ok: true, found: true, count: 1, tag: 'button', text: 'Go Pro', attempt: 1 }),
})
check(answered.status === 200 && (await answered.json()).ok === true, 'a job answer is accepted')
const resolved = JSON.parse((await pendingResolve).text)
check(resolved.ok === true && resolved.found === true && resolved.tag === 'button' && resolved.text === 'Go Pro', 'resolve hands the page answer to the model', JSON.stringify(resolved))
const noMore = await (await fetch(`${base}/element-ref/jobs?since=${inspectJob.id}`)).json()
check(noMore.jobs.length === 0, 'the jobs cursor advances', JSON.stringify(noMore))
const lateAnswer = await (await fetch(`${base}/element-ref/job-result`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ id: 9999, ok: true }),
})).json()
check(lateAnswer.ok === false, 'an answer for an unknown job is noted, not applied', JSON.stringify(lateAnswer))

// verify by annotation: the selector and the asked-for CSS (and the new copy) come from the row.
await fetch(`${base}/element-ref/collect`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    ...descriptor,
    selector: '.hero h1',
    adjustments: { 文本颜色: '#a25757', 文本: 'Ship faster' },
    cssAdjustments: { color: '#a25757', position: 'relative' },
    frame: { selector: 'iframe#story', page: 'http://127.0.0.1:3210/iframe.html', title: 'Story', src: '/iframe.html' },
    previewLimits: '边框预览在上边被页面样式压住，其余 3 条边已生效',
  }),
})
const cssRows = JSON.parse((await tools.get('element_ref_details').execute({})).text)
check(cssRows[1].cssAdjustments && cssRows[1].cssAdjustments.color === '#a25757', 'the tool row carries cssAdjustments', JSON.stringify(cssRows[1].cssAdjustments))
check(cssRows[1].frame && cssRows[1].frame.selector === 'iframe#story' && cssRows[1].frame.title === 'Story', 'the tool row names the iframe the selector lives in', JSON.stringify(cssRows[1].frame))
check(cssRows[1].previewLimits === '边框预览在上边被页面样式压住，其余 3 条边已生效', 'the tool row carries the preview limit', cssRows[1].previewLimits)
check(cssRows[0].frame === null && cssRows[0].previewLimits === '', 'top-page rows have frame null and no limit', JSON.stringify([cssRows[0].frame, cssRows[0].previewLimits]))
// The row's ref is assigned by the host (the deleted word pin used one up), so read it back.
const cssRef = (await (await fetch(`${base}/element-ref/items`)).json()).items[1].ref
const pendingVerify = verifyTool.execute({ ref: cssRef, styles: { 'font-size': '14px' }, count: 1 })
await new Promise((resolve) => setTimeout(resolve, 30))
const verifyQueue = await (await fetch(`${base}/element-ref/jobs?since=${inspectJob.id}`)).json()
const verifyJob = verifyQueue.jobs[0]
check(verifyJob && verifyJob.selector === '.hero h1' && verifyJob.expect.styles.color === '#a25757' && verifyJob.expect.styles['font-size'] === '14px', 'verify checks the annotation selector plus the asked CSS', JSON.stringify(verifyJob && verifyJob.expect))
check(verifyJob.expect.text === 'Ship faster' && verifyJob.expect.count === 1 && verifyJob.retries === 5, 'verify carries the new copy, the count and the retries', JSON.stringify(verifyJob && verifyJob.expect))
await fetch(`${base}/element-ref/job-result`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ id: verifyJob.id, ok: false, found: true, checks: [{ kind: 'style', prop: 'color', expected: '#a25757', actual: 'rgb(0, 0, 0)', ok: false }], attempt: 6 }),
})
const verified = JSON.parse((await pendingVerify).text)
check(verified.ok === false && verified.checks[0].prop === 'color' && verified.attempt === 6, 'verify reports the failed check to the model', JSON.stringify(verified))
const storedAnswer = (await (await fetch(`${base}/element-ref/jobs?since=0`)).json()).jobs.find((job) => job.id === verifyJob.id)
check(storedAnswer && storedAnswer.answered && storedAnswer.answered.ok === false, 'the answer is kept with the job for debugging', JSON.stringify(storedAnswer && storedAnswer.answered))
const removedCss = await (await fetch(`${base}/element-ref/delete`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ref: cssRef }),
})).json()
check(removedCss.count === 1, 'the css pick is removed again', JSON.stringify(removedCss))

// --- annotations: comment edits become commands the page polls for ------------------------
const updated = await (await fetch(`${base}/element-ref/update`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ref: 'el-1', requirement: '标题再大一点' }),
})).json()
check(updated.ok === true, 'update accepts a comment', JSON.stringify(updated))
const withComment = await (await fetch(`${base}/element-ref/items`)).json()
check(withComment.items[0].requirement === '标题再大一点', 'comment reaches the annotation list')

const cmds = await (await fetch(`${base}/element-ref/commands?since=0`)).json()
check(
  cmds.commands.some((c) => c.type === 'comment' && c.ref === 'el-1'),
  'comment is queued for the page',
  JSON.stringify(cmds.commands),
)

const focus = await (await fetch(`${base}/element-ref/command`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ type: 'focus', ref: 'el-1' }),
})).json()
check(focus.ok === true && typeof focus.id === 'number', 'focus command accepted', JSON.stringify(focus))
const afterFocus = await (await fetch(`${base}/element-ref/commands?since=${focus.id}`)).json()
check(afterFocus.commands.length === 0, 'commands cursor advances')

const badCommand = await fetch(`${base}/element-ref/command`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ type: 'nuke', ref: 'el-1' }),
})
check(badCommand.status === 400, 'unknown command rejected', badCommand.status)

const options = await fetch(`${base}/element-ref/collect`, { method: 'OPTIONS' })
check(options.status === 204, 'preflight answered', options.status)

const bad = await fetch(`${base}/element-ref/collect`, { method: 'POST', body: 'not json' })
check(bad.status === 400, 'malformed body rejected', bad.status)

const getCollect = await fetch(`${base}/element-ref/collect`)
check(getCollect.status === 405, 'GET rejected on collect', getCollect.status)

const removed = await (await fetch(`${base}/element-ref/delete`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ref: 'el-1' }),
})).json()
check(removed.count === 0, 'delete removes the pick', JSON.stringify(removed))

const restored = await (await fetch(`${base}/element-ref/restore`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ item: one.items[0] }),
})).json()
const afterRestore = await (await fetch(`${base}/element-ref/items`)).json()
check(restored.ok === true && afterRestore.items.length === 1, 'restore brings the pick back', JSON.stringify(restored))

await fetch(`${base}/element-ref/collect`, { method: 'POST', body: JSON.stringify(descriptor) })
const cleared = await (await fetch(`${base}/element-ref/clear`, { method: 'POST', body: '{}' })).json()
check(cleared.count === 0, 'clear empties the list', JSON.stringify(cleared))

const afterClear = await (await fetch(`${base}/element-ref/commands?since=0`)).json()
check(
  afterClear.commands.length === 1 && afterClear.commands[0].type === 'cancel',
  'clear drops the replayable queue and leaves only the cancel command',
  JSON.stringify(afterClear.commands),
)

// Ownership: the conversation a pick happened in is recorded with the row, and a later draft from
// another conversation must not steal it.
await fetch(`${base}/element-ref/collect`, {
  method: 'POST',
  body: JSON.stringify({ ...descriptor, session: 'task-a' }),
})
const owned = await (await fetch(`${base}/element-ref/items`)).json()
check(owned.items[0].session === 'task-a', 'a pick remembers the conversation it came from')
await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  body: JSON.stringify({ draftId: 'own-1', ref: owned.items[0].ref, selector: owned.items[0].selector, session: 'task-b', comment: '再来一版' }),
})
const reOwned = await (await fetch(`${base}/element-ref/items`)).json()
const ownedRow = reOwned.items.find((row) => row.draftId === 'own-1')
check(
  ownedRow !== undefined && ownedRow.session === 'task-b',
  'a fresh draft carries its own conversation',
  JSON.stringify(ownedRow && ownedRow.session),
)
await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  body: JSON.stringify({ draftId: 'own-1', ref: owned.items[0].ref, selector: owned.items[0].selector, comment: '换个说法' }),
})
const keptOwn = await (await fetch(`${base}/element-ref/items`)).json()
const keptRow = keptOwn.items.find((row) => row.draftId === 'own-1')
check(
  keptRow !== undefined && keptRow.session === 'task-b',
  'a later draft without an owner keeps the one recorded first',
  JSON.stringify(keptRow && keptRow.session),
)
await fetch(`${base}/element-ref/clear`, { method: 'POST', body: '{}' })

// A sent round must stay readable for the model but never come back to the composer — not even
// after a reload, which is what an in-memory "already sent" set failed to survive.
await fetch(`${base}/element-ref/collect`, { method: 'POST', body: JSON.stringify(descriptor) })
const sent = await (await fetch(`${base}/element-ref/items`)).json()
const sentRef = sent.items[0].ref
const consumed = await (await fetch(`${base}/element-ref/consume`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ refs: [sentRef] }),
})).json()
const afterConsume = await (await fetch(`${base}/element-ref/items`)).json()
check(consumed.spent === 1, 'consume marks the sent row', JSON.stringify(consumed))
check(
  afterConsume.items.length === 1 && afterConsume.items[0].spent === true,
  'a consumed row stays readable but is flagged spent',
  JSON.stringify(afterConsume.items),
)

// A brand-new task has no id yet, so its picks share one bucket; once the task is named those rows
// must leave /items entirely — the agent tool lists them, and they are no longer the user's work.
await fetch(`${base}/element-ref/collect`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...descriptor, session: 'new-task' }),
})
const purged = await (await fetch(`${base}/element-ref/purge`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ session: 'new-task' }),
})).json()
const afterPurge = await (await fetch(`${base}/element-ref/items`)).json()
check(purged.dropped === 1, 'purge drops the unnamed task bucket', JSON.stringify(purged))
check(
  afterPurge.items.every((row) => row.session !== 'new-task'),
  'nothing named new-task survives a purge',
  JSON.stringify(afterPurge.items.map((row) => row.session)),
)

// A picked picture has no pixels in the markup, so the sidebar posts a PNG and the row carries the
// path; the agent tool is what finally hands it to the model.
const onePixelPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const shotRes = await (await fetch(`${base}/element-ref/shot`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ref: sentRef, data: onePixelPng }),
})).json()
check(shotRes.ok === true && typeof shotRes.path === 'string' && shotRes.path.endsWith('.png'), 'a screenshot lands on disk', JSON.stringify(shotRes))
const withShot = await (await fetch(`${base}/element-ref/items`)).json()
check(withShot.items[0].screenshot === shotRes.path, 'the row carries its screenshot path', JSON.stringify(withShot.items[0].screenshot))
const details = await tools.get('element_ref_details').execute({})
const shotName = shotRes.path.split(/[\\/]/).pop()
check(details.text.includes(shotName), 'the model-facing tool hands over the screenshot path', details.text.slice(0, 200))

// --- a picked picture travels as a picture, not only as markup or a path ----------------------
await fetch(`${base}/element-ref/clear`, { method: 'POST', body: '{}' })
const pngBytes = Buffer.from(onePixelPng, 'base64')
const collectPicture = async (fields) => (await (await fetch(`${base}/element-ref/collect`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...descriptor, ...fields }),
})).json())
const shoot = async (ref, data = onePixelPng) => (await (await fetch(`${base}/element-ref/shot`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ref, data }),
})).json())

const imgRow = await collectPicture({ selector: '#logo', tag: 'img', id: 'logo', text: '', role: 'img', name: 'B站 b站', outerHTML: '<img id="logo" alt="B站 b站" src="https://i0.hdslb.com/bfs/static/logo.png" width="324" height="156">' })
const svgRow = await collectPicture({ selector: 'svg.brand', tag: 'svg', text: '', role: 'img', outerHTML: '<svg class="brand"><title>B站</title></svg>' })
const canvasRow = await collectPicture({ selector: 'canvas#chart', tag: 'canvas', text: '', role: 'img', outerHTML: '<canvas id="chart"></canvas>' })
const divRow = await collectPicture({ selector: '#plain-card', tag: 'div', text: '文字卡片', role: 'button', outerHTML: '<div id="plain-card">文字卡片</div>' })
check([imgRow, svgRow, canvasRow, divRow].every((row) => row.ok === true), 'picture rows and a plain row are collected for the tool check')
const shotA = await shoot(imgRow.ref)
const shotB = await shoot(svgRow.ref)
const shotC = await shoot(canvasRow.ref)
const shotD = await shoot(divRow.ref)
check([shotA, shotB, shotC, shotD].every((shot) => shot.ok === true), 'the pictures and the plain row each have a screenshot')

attachmentsOn = false
const withoutStore = await tool.execute({})
attachmentsOn = true
const withoutStoreLogo = JSON.parse(withoutStore.text).find((row) => row.selector === '#logo')
check(
  withoutStoreLogo && withoutStoreLogo.image && withoutStoreLogo.image.attached === false && /attachment store/.test(withoutStoreLogo.image.error),
  'without an attachment store the picture stays properties-only and says why',
  JSON.stringify(withoutStoreLogo && withoutStoreLogo.image),
)
check(
  withoutStore.pictures.length === 0 && tool.output.render({}, withoutStore).length === 1,
  'nothing is rendered as an image when it could not be attached',
)

const beforeSaves = savedImages.length
const withPictures = await tool.execute({})
const pictureRows = JSON.parse(withPictures.text)
const logoRow = pictureRows.find((row) => row.selector === '#logo')
const svgDetail = pictureRows.find((row) => row.selector === 'svg.brand')
const canvasDetail = pictureRows.find((row) => row.selector === 'canvas#chart')
const plainDetail = pictureRows.find((row) => row.selector === '#plain-card')
check(
  logoRow && logoRow.image && logoRow.image.attached === true && logoRow.image.mediaType === 'image/png',
  'a picked img gets its screenshot attached to the model-facing result',
  JSON.stringify(logoRow && logoRow.image),
)
check(
  logoRow.image.width === 1 && logoRow.image.height === 1 && logoRow.image.bytes === pngBytes.length,
  'the attached-image metadata comes from the stored attachment',
  JSON.stringify(logoRow.image),
)
check(
  logoRow.outerHTML.includes('alt="B站 b站"') && logoRow.text === '' && logoRow.screenshot === shotA.path,
  'the picture row still carries its markup, name and screenshot path beside the image',
  JSON.stringify({ html: logoRow.outerHTML, text: logoRow.text, screenshot: logoRow.screenshot }),
)
check(
  svgDetail.image && svgDetail.image.attached === true && canvasDetail.image && canvasDetail.image.attached === true,
  'svg and canvas picks are pictures too',
  JSON.stringify([svgDetail.image, canvasDetail.image]),
)
check(
  plainDetail && plainDetail.image === undefined && plainDetail.screenshot === shotD.path,
  'a plain element keeps its screenshot path and is not attached as a picture',
  JSON.stringify(plainDetail && plainDetail.image),
)
check(
  withPictures.pictures.length === 3
    && withPictures.pictures.map((picture) => picture.ref).join(',') === [imgRow.ref, svgRow.ref, canvasRow.ref].join(','),
  'only the three pictures are queued for the model, in annotation order',
  JSON.stringify(withPictures.pictures.map((picture) => [picture.order, picture.ref])),
)
const firstPicture = withPictures.pictures[0]
check(
  firstPicture && firstPicture.order === logoRow.order && firstPicture.attachment.attachmentId === savedImages[beforeSaves].ref.attachmentId,
  'the durable attachment reference is the canonical tool value',
  JSON.stringify(firstPicture),
)
check(
  savedImages.slice(beforeSaves).length === 3
    && savedImages.slice(beforeSaves).every((entry) => entry.input.mediaType === 'image/png'
      && entry.input.data instanceof Uint8Array
      && entry.input.data.byteLength === pngBytes.length
      && /^element-ref-order-\d+\.png$/.test(entry.input.name)),
  'each screenshot is saved as verified PNG bytes under a machine-readable name',
  JSON.stringify(savedImages.slice(beforeSaves).map((entry) => entry.input.name)),
)
const blocks = tool.output.render({}, withPictures)
check(
  blocks.length === 7 && blocks[0].type === 'text' && blocks[0].text === withPictures.text
    && blocks[1].type === 'text' && blocks[1].text.includes(`order ${imgRow.order}`)
    && blocks[2].type === 'image' && blocks[2].attachment.attachmentId === firstPicture.attachment.attachmentId
    && blocks[3].type === 'text' && blocks[3].text.includes(`order ${svgRow.order}`) && blocks[4].type === 'image'
    && blocks[5].type === 'text' && blocks[5].text.includes(`order ${canvasRow.order}`) && blocks[6].type === 'image',
  'render returns the JSON text, then one labelled image block per picture',
  JSON.stringify(blocks.map((block) => block.type)),
)
const savesAfterFirst = savedImages.length
const secondRead = await tool.execute({})
check(
  savedImages.length === savesAfterFirst && JSON.stringify(secondRead.pictures) === JSON.stringify(withPictures.pictures),
  'asking again reuses the saved attachments instead of normalizing the screenshots twice',
)
const onePicture = await tool.execute({ order: svgRow.order })
check(
  JSON.parse(onePicture.text).length === 1 && onePicture.pictures.length === 1 && onePicture.pictures[0].ref === svgRow.ref,
  'asking for one picture returns only that picture',
  JSON.stringify(onePicture.pictures),
)

// A picture sent the instant it was picked may not have its screenshot yet. The tool waits a bounded
// moment for the renderer to finish taking it rather than telling the model there is no picture.
const lateRow = await collectPicture({ selector: '#late-logo', tag: 'img', text: '', outerHTML: '<img id="late-logo">' })
const pendingPicture = tool.execute({ order: lateRow.order })
await new Promise((resolve) => setTimeout(resolve, 120))
await shoot(lateRow.ref)
const lateResult = await pendingPicture
check(
  JSON.parse(lateResult.text)[0].image && JSON.parse(lateResult.text)[0].image.attached === true && lateResult.pictures.length === 1,
  'a just-picked picture waits briefly for its screenshot and then attaches it',
  JSON.stringify(lateResult.pictures),
)
const bareRow = await collectPicture({ selector: '#no-shot', tag: 'img', text: '', outerHTML: '<img id="no-shot">' })
const bareResult = await tool.execute({ order: bareRow.order })
const bareDetail = JSON.parse(bareResult.text)[0]
check(
  bareDetail.image && bareDetail.image.attached === false && /no screenshot has been captured/.test(bareDetail.image.error)
    && bareResult.pictures.length === 0 && tool.output.render({}, bareResult).length === 1,
  'if no screenshot ever arrives the picture stays properties-only with a clear reason',
  JSON.stringify(bareDetail.image),
)
const junkRow = await collectPicture({ selector: '#junk-shot', tag: 'img', text: '', outerHTML: '<img id="junk-shot">' })
await shoot(junkRow.ref, Buffer.from('this is not a picture').toString('base64'))
const junkResult = await tool.execute({ order: junkRow.order })
const junkDetail = JSON.parse(junkResult.text)[0]
check(
  junkDetail.image && junkDetail.image.attached === false && /not a PNG, JPEG, WebP or GIF/.test(junkDetail.image.error)
    && junkResult.pictures.length === 0,
  'bytes that are not a supported picture are refused and reported, not attached',
  JSON.stringify(junkDetail.image),
)

// A pick lives in `drafts` until it is consumed. Consuming used to delete that only copy, so the
// agent tool answered "[]" for a message the user had just sent. The row must survive as spent.
await fetch(`${base}/element-ref/clear`, { method: 'POST', body: '{}' })
await fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...descriptor, draftId: 'smoke-draft-1', selector: '#draft-target', comment: '只发草稿这一条' }),
})
const draftRows = await (await fetch(`${base}/element-ref/items`)).json()
const draftRef = draftRows.items[0].ref
await fetch(`${base}/element-ref/consume`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ refs: [draftRef] }),
})
const afterDraftConsume = await (await fetch(`${base}/element-ref/items`)).json()
const movedRow = afterDraftConsume.items.find((row) => row.ref === draftRef)
check(
  movedRow !== undefined && movedRow.spent === true && movedRow.selector === '#draft-target',
  'a consumed draft becomes a spent row the tool can still read',
  JSON.stringify(afterDraftConsume.items),
)
const draftDetails = await tools.get('element_ref_details').execute({})
check(
  draftDetails.text.includes('#draft-target'),
  'the tool still answers for a draft the user just sent',
  draftDetails.text.slice(0, 200),
)

// --- who may call a route at all ---------------------------------------------------------
// The routes write rows the model reads, so a web page the user happens to have open must not be
// able to use them. These probes go through raw `http` because `fetch` refuses a spoofed Host.
const probe = (path, options = {}) => new Promise((resolve) => {
  const req = request(`${base}${path}`, { method: options.method ?? 'GET', headers: options.headers ?? {} }, (res) => {
    let body = ''
    res.setEncoding('utf8')
    res.on('data', (chunk) => { body += chunk })
    res.on('end', () => resolve({ status: res.statusCode, body }))
  })
  req.on('error', (error) => resolve({ status: 0, body: String(error) }))
  req.end()
})

const foreignHost = await probe('/element-ref/items', { headers: { host: 'evil.example' } })
check(foreignHost.status === 403, 'a non-loopback Host is refused', String(foreignHost.status))
const foreignOrigin = await probe('/element-ref/items', { headers: { origin: 'https://example.com' } })
check(foreignOrigin.status === 403, 'a foreign Origin is refused', String(foreignOrigin.status))
const crossSite = await probe('/element-ref/items', { headers: { 'sec-fetch-site': 'cross-site' } })
check(crossSite.status === 403, 'a cross-site fetch is refused', String(crossSite.status))
const crossScript = await probe('/element-ref/picker.js', {
  headers: { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'script' },
})
check(
  crossScript.status === 403 && crossScript.body.includes('右栏浏览器') && !crossScript.body.trimStart().startsWith('{'),
  'a cross-site <script src> gets an explanation, not the picker',
  crossScript.body.slice(0, 120),
)
const preflight = await probe('/element-ref/items', { method: 'OPTIONS' })
check(preflight.status === 204, 'a preflight is answered without touching a handler', String(preflight.status))
const refusedDebug = await (await fetch(`${base}/element-ref/debug`)).json()
check(
  refusedDebug.beacons.some((entry) => entry.stage === 'refused'),
  'the debug log records a refusal',
  JSON.stringify(refusedDebug.beacons.slice(-2)),
)

// With the host service present it decides alone: the panel carries its login cookie, a page that
// just happens to run on this machine does not.
connectionOn = true
connectionSays = 401
const anonymous = await probe('/element-ref/items')
check(anonymous.status === 401, 'the host rejection is applied when it exists', String(anonymous.status))
connectionSays = undefined
const trusted = await probe('/element-ref/items')
check(trusted.status === 200, 'the host service admits the interface', String(trusted.status))
connectionOn = false

const missing = await fetch(`${base}/element-ref/nothing`)
check(missing.status === 404, 'unknown path stays unhandled', missing.status)

// A process can hold two instances of this plugin: the profile lists the package as a bundle and
// also resolves it as a dependency, so the app mounts it twice with separate module scopes. A POST
// lands in one instance's routes while the tool call lands in the other — the library must be
// shared, or the sidebar shows the pick and the model reads an empty list.
const routesB = new Map()
const toolsB = new Map()
const effectsB = []
const { apply: applySecond } = await import('../lib/index.js?second-instance')
applySecond({
  get() { return undefined },
  effect(factory) {
    const dispose = factory()
    effectsB.push(dispose)
    return dispose
  },
  tools: {
    register(definition) {
      toolsB.set(definition.name, definition)
      return () => toolsB.delete(definition.name)
    },
  },
  webServer: {
    getOrigin: () => base,
    get port() { return server.address().port },
    register(route) {
      routesB.set(route.path, route)
      return () => routesB.delete(route.path)
    },
  },
})
check(toolsB.get('element_ref_details') !== undefined, 'the second instance registers the tool too')
const postDraft = (body) => fetch(`${base}/element-ref/draft`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const firstPost = await postDraft({ draftId: 'two-instances', order: 1, selector: '#shared-library', tag: 'div', text: 'shared' })
check(firstPost.ok, 'the second instance posts through the first instance routes', firstPost.status)
const sharedRows = JSON.parse((await toolsB.get('element_ref_details').execute({})).text)
check(
  sharedRows.some((row) => row.selector === '#shared-library'),
  'the other instance sees rows posted by the first',
  JSON.stringify(sharedRows.map((row) => row.selector)),
)
await postDraft({ draftId: 'two-instances', remove: true })
for (const dispose of effectsB.reverse()) dispose()

// The host log is a debugging aid; it must not grow without bound. (This run's log only: see the
// DSH_ELEMENT_REF_LOG override at the top of the file.)
const hostLogFile = process.env.DSH_ELEMENT_REF_LOG
for (let i = 0; i < 6; i += 1) {
  await fetch(`${base}/element-ref/collect`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ selector: `#trim-${i}`, tag: 'div' }),
  })
}
const logLines = readText(hostLogFile, 'utf8').split('\n').filter(Boolean).length
check(logLines <= 6, 'the host log is trimmed instead of growing forever', logLines)
// The file is the only record that survives a restart, so the families a wrong pick is diagnosed
// from have to reach it: the chip rail, the seat, the owner, and the two newest reports.
const hostSource = readText(new URL('../lib/index.js', import.meta.url), 'utf8')
check(
  hostSource.includes('|^hero-|^marker-splice$'),
  'the host log keeps the hero bridge and the marker splice reports',
)

for (const { dispose } of effects.reverse()) dispose()
check(routes.size === 0, 'effects dispose their routes', routes.size)

server.close()
process.stdout.write(failures === 0 ? '\nhost half: all checks passed\n' : `\nhost half: ${failures} check(s) failed\n`)
process.exitCode = failures === 0 ? 0 : 1
