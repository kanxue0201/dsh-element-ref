/**
 * Element-reference plugin — host half.
 *
 * Serves the picker script, the element rows, and the bookkeeping routes the right-sidebar panel
 * polls, all on the interface's own origin.
 *
 * Security has one home: every route asks the composition's `connection` service for a rejection
 * first (`requestRejection`, the same fence `@deepseek-ai/dsh-host-open-in-app` uses). That service
 * applies the Host/Origin fence — which defeats DNS rebinding and cross-site calls — and requires
 * the interface's login cookie, so a web page in another tab can neither read nor write these rows.
 * A loopback `Host` check runs ahead of it, and stands in for it when the running host has no
 * `connection` service. Because the fence applies to all of them, the picker is injected into the
 * right-sidebar browser only; a `<script src=…>` tag in some other browser is no longer a way in.
 *
 * Nothing here touches the agent: the panel turns a descriptor into text and inserts it into
 * the composer, so the request stays a normal user message.
 */
import { readFile } from 'node:fs/promises'
import { mkdir, writeFile } from 'node:fs/promises'
import { appendFileSync, existsSync, readFileSync as readFileSyncLike, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-element-ref'
export const inject = ['webServer', 'tools']

/** One list holds every pick; the panel shows the newest first. */
const MAX_ITEMS = 50
/** Pick descriptors are small; a page cannot post more than this. */
const MAX_BODY = 512 * 1024

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '600',
}

/**
 * The interface is served on loopback. A request addressed by any other name is not ours, even
 * when that name resolves to 127.0.0.1 — which is exactly what a DNS-rebinding page arranges.
 */
const LOOPBACK_HOST = /^(?:127\.0\.0\.1|localhost|\[::1\]|::1)(?::\d{1,5})?$/i

function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...CORS,
  })
  res.end(JSON.stringify(body))
}

function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function apply(ctx) {
  /**
   * 宿主半边在一个进程里可能被装配不止一次：profile 把包列进 `dsh.profile.bundles`，包又被依赖
   * 解析成插件，两次装配各有自己的模块作用域——一次 POST 落进甲实例的路由，工具调用却落在乙实例，
   * 于是「界面上看得到、模型读不到」。状态挂到进程级的 globalThis 上，所有实例共用一个库。
   * 换了 key 就换一份干净的库，老版本留下的对象不会混进来。
   */
  const SHARED_STORE = Symbol.for('dsh-element-ref.store.v1')
  const store = globalThis[SHARED_STORE] || (globalThis[SHARED_STORE] = {
    items: [],
    drafts: [],
    seq: 0,
    rev: 0,
    debugLog: [],
    commands: [],
    commandSeq: 0,
    jobs: [],
    jobSeq: 0,
    jobWaiters: new Map(),
    shots: new Map(),
    boots: 0,
  })
  store.boots += 1
  const { items, drafts, debugLog, commands, jobs, jobWaiters, shots } = store
  // The smoke test drives this same file, so it may point the log somewhere else: a test run must
  // never trim away the lines a live failure left behind.
  const HOST_LOG = process.env.DSH_ELEMENT_REF_LOG
    ? String(process.env.DSH_ELEMENT_REF_LOG)
    : joinPath(tmpdir(), 'dsh-element-ref-host.log')
  let hostLogLines = 0
  const HOST_LOG_LIMIT = Number(process.env.DSH_ELEMENT_REF_LOG_LIMIT) > 0
    ? Number(process.env.DSH_ELEMENT_REF_LOG_LIMIT)
    : 400
  const hostLog = (stage, extra) => {
    try {
      appendFileSync(HOST_LOG, JSON.stringify({
        at: new Date().toISOString(),
        pid: process.pid,
        boots: store.boots,
        stage,
        ...extra,
      }) + '\n')
      hostLogLines += 1
      if (hostLogLines % HOST_LOG_LIMIT === 0) {
        // Keep the file small enough to read in one go: the newest 200 lines are the interesting ones.
        const lines = readFileSyncLike(HOST_LOG, 'utf8').split('\n').filter(Boolean).slice(-Math.ceil(HOST_LOG_LIMIT / 2))
        writeFileSync(HOST_LOG, lines.join('\n') + '\n')
      }
    } catch {
      /* the log is a debugging aid; never let it break a request */
    }
  }
  hostLog('boot', { items: items.length, drafts: drafts.length })
  const MAX_COMMANDS = 200
  /**
   * Screenshots of picked media elements, keyed by ref. An <img>/<svg>/<canvas> has no pixels in
   * the markup we hand the model, so the sidebar photographs the element and parks the file here;
   * the path travels with the row and the agent tool hands it to the model.
   */
  /**
   * Where the in-page script lives.
   *
   * `import.meta.url` is resolved **when the module loads**, and Node resolves it through any
   * junction to the real directory. So if the plugin folder is moved while the app keeps
   * running, this path points at a directory that no longer exists — the route then throws and
   * the sidebar only shows "注入失败". Probe the path per request and say which paths were
   * tried, so the failure explains itself instead of returning an empty 400.
   */
  const pickerCandidates = () => {
    const list = []
    try {
      list.push(fileURLToPath(new URL('./picker.js', import.meta.url)))
    } catch {
      /* the module URL is always a file URL here, but never let this throw */
    }
    const override = process.env.DSH_ELEMENT_REF_PICKER
    if (typeof override === 'string' && override !== '') list.push(override)
    return list
  }

  const resolvePickerFile = () => {
    for (const candidate of pickerCandidates()) {
      try {
        if (existsSync(candidate)) return candidate
      } catch {
        /* unreadable candidate: try the next one */
      }
    }
    return ''
  }

  const shotsDir = joinPath(tmpdir(), 'dsh-element-ref-shots')

  const enqueue = (command) => {
    store.commandSeq += 1
    const entry = { id: store.commandSeq, ...command, at: new Date().toISOString() }
    commands.push(entry)
    while (commands.length > MAX_COMMANDS) commands.shift()
    store.rev += 1
    return entry
  }

  /**
   * Work for the renderer, which owns the only road into the page (the sidebar webview).
   *
   * The bridge that drives the picker only runs while a round is armed, and the picker itself is
   * gone after Esc, so the model's `element_ref_resolve` / `element_ref_verify` cannot ride it:
   * they queue a job here, the renderer polls, runs a self-contained script in the visible tab
   * and posts the answer back. Entry ids double as the poll cursor, like the command queue.
   */
  const MAX_JOBS = 100
  /** id → { resolve, timer }: one waiting tool call per job. */
  /** Slack for the renderer's own polling and one round-trip, on top of the job's own budget. */
  const JOB_GRACE = 5000
  const JOB_MAX_WAIT = 30 * 1000

  const runJob = (job, budgetMs = 0) => {
    store.jobSeq += 1
    const entry = { id: store.jobSeq, ...job, at: new Date().toISOString() }
    jobs.push(entry)
    while (jobs.length > MAX_JOBS) jobs.shift()
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        jobWaiters.delete(entry.id)
        resolve({
          ok: false,
          error: 'no answer from the sidebar in time. Open a page in the right-panel browser and refresh the window (Ctrl+R) so the newest interface half is running, then try again.',
        })
      }, Math.min(JOB_MAX_WAIT, JOB_GRACE + Math.max(0, budgetMs)))
      if (typeof timer.unref === 'function') timer.unref()
      jobWaiters.set(entry.id, { resolve, timer })
    })
  }

  const clampNumber = (value, fallback, min, max) => {
    const number = Number(value)
    if (!Number.isFinite(number)) return fallback
    return Math.min(max, Math.max(min, number))
  }

  const origin = () => {
    try {
      return ctx.webServer.getOrigin()
    } catch {
      return 'http://127.0.0.1:59276'
    }
  }

  /**
   * The origin the *caller* used. `getOrigin()` throws when the listener binds a wildcard
   * address (no URL form) or when this plugin answers before `listen`, so fall back to the
   * request's own Host header — that is exactly the address the browser just reached us on.
   */
  const originFor = (req) => {
    const host = req && req.headers && req.headers.host
    if (typeof host === 'string' && host !== '') {
      const secure = req.socket && req.socket.encrypted === true
      return `${secure ? 'https' : 'http'}://${host}`
    }
    return origin()
  }

  /**
   * The composition's trust service, read lazily: the package that owns it is a browser-side one,
   * and a host that does not expose it must still load this plugin (the local fence covers it).
   */
  const connectionOf = () => {
    let service
    try {
      service = typeof ctx.get === 'function' ? ctx.get('connection') : undefined
    } catch (error) {
      service = undefined
    }
    if (service === undefined || service === null) {
      try {
        service = Reflect.get(ctx, 'connection')
      } catch (error) {
        service = undefined
      }
    }
    return service && typeof service.requestRejection === 'function' ? service : undefined
  }

  /**
   * Why this request may not reach a route, as `{ status, why }`; status 0 means "allowed".
   *
   * `requestRejection` is the authority when it exists: it applies the Host/Origin fence and the
   * interface's login cookie, and answers 401 for a page that has neither. Without it, the same
   * fence is applied here from the headers a browser always sends — a cross-site `Sec-Fetch-Site`
   * or a foreign `Origin` — and anything else is the interface's own same-origin request, which
   * carries no Origin on a GET.
   */
  const refusalOf = (req) => {
    const host = String((req.headers && req.headers.host) || '')
    if (!LOOPBACK_HOST.test(host)) return { status: 403, why: 'host' }
    const service = connectionOf()
    if (service !== undefined) {
      let rejection
      try {
        rejection = service.requestRejection(req)
      } catch (error) {
        rejection = 403
      }
      return rejection === undefined ? { status: 0, why: 'connection' } : { status: rejection, why: 'connection' }
    }
    const site = String((req.headers && req.headers['sec-fetch-site']) || '')
    if (site === 'cross-site') return { status: 403, why: 'site' }
    const origin = String((req.headers && req.headers.origin) || '')
    if (origin !== '' && origin !== originFor(req)) return { status: 403, why: 'origin' }
    return { status: 0, why: 'local' }
  }

  /** A refused `<script src>` gets an explanation instead of a JSON body the browser would throw. */
  const refuseToScript = (req, res, refusal) => {
    if (String((req.headers && req.headers['sec-fetch-dest']) || '') !== 'script') return false
    res.writeHead(refusal.status, {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end(
      '(function(){var m="element-ref 只能在 DeepSeek Harness 的右栏浏览器里使用";'
      + 'try{console.warn(m)}catch(e){}'
      + 'try{var d=document.createElement("div");d.textContent=m;'
      + 'd.style.cssText="position:fixed;z-index:2147483647;left:16px;bottom:16px;padding:10px 14px;'
      + 'border-radius:10px;background:#111;color:#fff;font:13px system-ui";'
      + 'document.body.appendChild(d);setTimeout(function(){d.remove()},7000)}catch(e){}})();\n',
    )
    return true
  }

  /**
   * The only way a route is exposed: the fence decides first, the handler never sees a caller it
   * would have had to authenticate itself. CORS preflight carries no credentials, so it answers
   * before the fence — a preflight that leaked anything would be the hole this closes.
   */
  const guarded = (handler) => (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return undefined
    }
    const refusal = refusalOf(req)
    if (refusal.status === 0) return handler(req, res)
    debugLog.push({
      at: new Date().toISOString(),
      stage: 'refused',
      why: refusal.why,
      path: String((req && req.url) || ''),
    })
    while (debugLog.length > 60) debugLog.shift()
    if (refuseToScript(req, res, refusal)) return undefined
    sendJson(res, refusal.status, { error: 'element-ref refuses this request', why: refusal.why })
    return undefined
  }

  const servePicker = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    // Read per request: the picker is small, and edits then land without a restart.
    const file = resolvePickerFile()
    if (file === '') {
      const tried = pickerCandidates()
      debugLog.push({ at: new Date().toISOString(), stage: 'picker-missing', tried: tried.join(' | ') })
      sendJson(res, 500, {
        error: 'picker.js was not found on disk',
        tried,
        hint: 'restart DSH so the plugin is loaded from its current folder again',
      })
      return
    }
    let source = ''
    try {
      source = await readFile(file, 'utf8')
    } catch (error) {
      sendJson(res, 500, { error: String(error?.message ?? error), file })
      return
    }
    source = source.replace('%%ENDPOINT%%', `${originFor(req)}/element-ref`)
    res.writeHead(200, {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'no-store',
      ...CORS,
    })
    res.end(source)
  }

  const collect = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload
    try {
      payload = JSON.parse(await readBody(req))
    } catch (error) {
      sendJson(res, 400, { error: String(error?.message ?? error) })
      return
    }
    if (payload === null || typeof payload !== 'object') {
      sendJson(res, 400, { error: 'expected an element descriptor' })
      return
    }
    store.seq += 1
    const item = {
      ...payload,
      ref: `el-${store.seq}`,
      receivedAt: new Date().toISOString(),
    }
    items.push(item)
    hostLog('collect', { ref: item.ref, host: String(req.headers.host || '') })
    while (items.length > MAX_ITEMS) items.shift()
    store.rev += 1
    sendJson(res, 200, { ok: true, ref: item.ref })
  }

  const list = async (req, res) => {
    if (!store.itemsLogged) {
      store.itemsLogged = true
      hostLog('items', { host: String(req.headers.host || '') })
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    sendJson(res, 200, {
      items: [...items, ...drafts].map((row) => (
        shots.has(row.ref) ? { ...row, screenshot: shots.get(row.ref) } : row
      )),
      seq: store.seq,
      rev: store.rev,
      version: store.commandSeq,
      endpoint: `${originFor(req)}/element-ref`,
    })
  }

  const mutate = async (req, res, remove) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    remove(payload)
    store.rev += 1
    sendJson(res, 200, { ok: true, seq: store.seq, rev: store.rev, count: items.length + drafts.length })
  }

  const findItem = (ref) => items.find((item) => item.ref === ref) || drafts.find((item) => item.ref === ref) || null

  /**
   * Stores the screenshot the sidebar took of one picked element. The bytes arrive as base64 from
   * the renderer (it has the `<webview>` and can crop the element's rect); this half only writes
   * the file and remembers where it is.
   */
  const shot = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req, 8 * 1024 * 1024)) || '{}')
    } catch {
      payload = {}
    }
    const ref = typeof payload.ref === 'string' ? payload.ref : ''
    const data = typeof payload.data === 'string' ? payload.data : ''
    if (!ref || !data) {
      sendJson(res, 400, { error: 'expected { ref, data }' })
      return
    }
    const safe = ref.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40) || 'shot'
    const file = joinPath(shotsDir, `${safe}-${Date.now()}.png`)
    try {
      await mkdir(shotsDir, { recursive: true })
      await writeFile(file, Buffer.from(data, 'base64'))
    } catch (error) {
      debugLog.push({ at: new Date().toISOString(), stage: 'shot', ok: false, why: String((error && error.message) || error) })
      sendJson(res, 200, { ok: false, error: String((error && error.message) || error) })
      return
    }
    shots.set(ref, file)
    store.rev += 1
    debugLog.push({ at: new Date().toISOString(), stage: 'shot', ok: true, ref })
    sendJson(res, 200, { ok: true, path: file, bytes: Buffer.byteLength(data, 'base64') })
  }

  /** Live upsert from the page: one row per pin while its comment is still being written. */
  /**
   * A finished round leaves the host, not the memory of a page reload.
   * The rows stay readable for the agent tool, but they are marked spent so the composer can
   * never show them again — an in-memory "already sent" set died with every hot reload and the
   * old chips reappeared as if a new pick had just happened.
   */
  const consume = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const refs = Array.isArray(payload.refs) ? payload.refs.map(String) : []
    const wanted = (ref) => refs.length === 0 || refs.includes(ref)
    let spent = 0
    for (const item of items) {
      if (!wanted(item.ref)) continue
      item.spent = true
      spent += 1
    }
    // A pick lives in `drafts` until it is consumed. Deleting it here used to erase the only copy,
    // so `element_ref_details` answered "[]" for a message the user had just sent. Move the row over
    // instead: spent, still readable, no longer offered as a live chip.
    for (let i = drafts.length - 1; i >= 0; i -= 1) {
      const row = drafts[i]
      if (!row || !wanted(row.ref)) continue
      if (!items.some((item) => item && item.ref === row.ref)) {
        items.push({ ...row, spent: true })
        spent += 1
      }
      drafts.splice(i, 1)
    }
    while (items.length > MAX_ITEMS) items.shift()
    store.rev += 1
    hostLog('consume', { refs, spent, items: items.length, drafts: drafts.length, host: String(req.headers.host || '') })
    sendJson(res, 200, { ok: true, spent, seq: store.seq })
  }

  /**
   * Drop every record owned by one conversation key.
   *
   * A brand-new task has no id until its first message, so its picks share the `new-task` bucket.
   * Once that task is named (or closed), the leftovers must not stay in `/items`: the agent tool
   * reads that list, and stale rows would hand the model elements the user already walked away from.
   */
  const purge = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const session = typeof payload.session === 'string' ? payload.session : ''
    if (session === '') {
      sendJson(res, 400, { error: 'expected { session }' })
      return
    }
    let dropped = 0
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i]
      // Spent rows are what the model reads back after a send: keep them, drop the abandoned ones.
      if (!item || item.session !== session || item.spent === true) continue
      shots.delete(item.ref)
      items.splice(i, 1)
      dropped += 1
    }
    for (let i = drafts.length - 1; i >= 0; i -= 1) {
      if (drafts[i] && drafts[i].session === session) drafts.splice(i, 1)
    }
    if (dropped > 0) store.rev += 1
    sendJson(res, 200, { ok: true, dropped })
  }

  /**
   * Hand a bucket of rows over to a real session.
   *
   * The unnamed task cannot be purged safely: the app creates the session *because* we typed the
   * markers into its editor, so the send and the rename race. Re-homing beats deleting — the rows
   * survive for `element_ref_details`, they just stop being filed under `new-task`.
   */
  const reassign = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const from = typeof payload.from === 'string' ? payload.from : ''
    const to = typeof payload.to === 'string' ? payload.to : ''
    if (from === '' || to === '' || from === to) {
      sendJson(res, 400, { error: 'expected { from, to }' })
      return
    }
    let moved = 0
    for (const item of items) {
      if (!item || item.session !== from) continue
      item.session = to
      moved += 1
    }
    for (const row of drafts) {
      if (!row || row.session !== from) continue
      row.session = to
    }
    if (moved > 0) store.rev += 1
    sendJson(res, 200, { ok: true, moved })
  }

  const draft = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const draftId = typeof payload.draftId === 'string' ? payload.draftId : ''
    if (!draftId) {
      sendJson(res, 400, { error: 'expected { draftId }' })
      return
    }
    const at = drafts.findIndex((row) => row.draftId === draftId)
    if (payload.remove) {
      if (at !== -1) drafts.splice(at, 1)
      store.rev += 1
      sendJson(res, 200, { ok: true, count: drafts.length })
      return
    }
    const ref = `draft-${draftId}`
    const previous = at === -1 ? null : drafts[at]
    const next = {
      ...payload,
      ref,
      draft: true,
      receivedAt: previous ? previous.receivedAt : new Date().toISOString(),
    }
    delete next.remove
    // 页面草稿把意图放在 comment 里，落库条目叫 requirement。两条路径在这里对齐，
    // 否则「正在写、还没点发送」的批注在卡片和 Prompt 里都是空的。
    if (typeof next.comment === 'string' && next.requirement === undefined) next.requirement = next.comment
    // 归属只认第一次落库时的会话：之后切到别的对话继续写批注，也不能把这条标注搬走。
    if (previous && previous.session && !next.session) next.session = previous.session
    if (at === -1) drafts.push(next)
    else drafts[at] = next
    hostLog('draft', { draftId, ref: next.ref, total: drafts.length, host: String(req.headers.host || '') })
    while (drafts.length > MAX_ITEMS) drafts.shift()
    store.rev += 1
    sendJson(res, 200, { ok: true, ref })
  }

  /** Edit one annotation: the comment text lives here and is mirrored into the page. */
  const update = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const item = findItem(payload.ref)
    if (!item) {
      sendJson(res, 404, { error: 'no such annotation' })
      return
    }
    if (typeof payload.requirement === 'string') {
      item.requirement = payload.requirement
      store.rev += 1
      enqueue({ type: 'comment', ref: item.ref, text: item.requirement })
    }
    sendJson(res, 200, { ok: true, item })
  }

  /** Ask the page to do something to one element (remove it, put it back, open its panel). */
  const command = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const allowed = ['delete', 'undo', 'focus', 'comment', 'cancel']
    if (!allowed.includes(payload.type)) {
      sendJson(res, 400, { error: `unknown command "${payload.type}"` })
      return
    }
    const entry = enqueue({
      type: payload.type,
      ref: typeof payload.ref === 'string' ? payload.ref : '',
      selector: typeof payload.selector === 'string' ? payload.selector : '',
      text: typeof payload.text === 'string' ? payload.text : '',
    })
    sendJson(res, 200, { ok: true, id: entry.id, version: store.commandSeq })
  }

  /** The picker's cursor into the command queue. */
  const commandsOf = async (req, res) => {    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    let since = 0
    try {
      since = Number(new URL(req.url, 'http://127.0.0.1').searchParams.get('since') || 0) || 0
    } catch {
      since = 0
    }
    sendJson(res, 200, { commands: commands.filter((entry) => entry.id > since), version: store.commandSeq })
  }

  /** The renderer's queue of page inspections; `since` is the last id it ran. */
  const jobsOf = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    let since = 0
    try {
      since = Number(new URL(req.url, 'http://127.0.0.1').searchParams.get('since') || 0) || 0
    } catch {
      since = 0
    }
    if (!store.jobsLogged) {
      store.jobsLogged = true
      hostLog('jobs', { host: String(req.headers.host || '') })
    }
    sendJson(res, 200, { jobs: jobs.filter((entry) => entry.id > since), version: store.jobSeq })
  }

  /** The renderer's answer: `{ id, ok, ...result }` or `{ id, ok: false, error }`. */
  const jobResult = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const id = Number(payload && payload.id)
    hostLog('job-result', { id, ok: payload.ok === true, host: String(req.headers.host || '') })
    const waiter = Number.isFinite(id) ? jobWaiters.get(id) : undefined
    if (waiter) {
      clearTimeout(waiter.timer)
      jobWaiters.delete(id)
      waiter.resolve(payload)
    }
    const entry = jobs.find((job) => job.id === id)
    if (entry) entry.answered = { ok: payload.ok !== false, error: payload.error || '' }
    sendJson(res, 200, { ok: Boolean(waiter) })
  }

  /** The renderer reports what its dock is doing; GET returns the recent reports. */
  const debug = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method === 'GET') {
      sendJson(res, 200, { beacons: debugLog })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    debugLog.push({ at: new Date().toISOString(), ...payload })
    while (debugLog.length > 60) debugLog.shift()
    // The interface half's beacons are the only window into "why is there no chip" (cold
    // composer, missing face, rejected span). Keep them out of the 60-row ring's reach: the
    // chip-insert / chip-face / stale-drop families go to the host log, which survives the
    // ring being flooded by row/enter-shim noise and can be read from the tool side.
    const stage = String(payload.stage || '')
    // `seat` says whether the composer seat ever mounted at all and whether its session had an id;
    // `owner` says which conversation the pick was filed under. Without them "no chip" cannot be
    // told apart from "the seat never landed" or "the pick went to another conversation".
    if (/^chip-|^seat$|^owner$|^sync-skip$|^post-queued$|^draft-insert$|^draft-sync$|stale-drop|round-dropped|reload-off|^arm$|^inject$|^hero-|^marker-splice$/.test(stage)) {
      hostLog('beacon', { stage, ...payload })
    }
    sendJson(res, 200, { ok: true })
  }

  /** Undo a removal: the panel hands the whole annotation back. */
  const restore = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'use POST' })
      return
    }
    let payload = {}
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch {
      payload = {}
    }
    const item = payload && typeof payload.item === 'object' && payload.item ? payload.item : null
    if (!item || typeof item.ref !== 'string' || !item.ref) {
      sendJson(res, 400, { error: 'expected { item: { ref, ... } }' })
      return
    }
    if (!findItem(item.ref)) {
      if (String(item.ref).startsWith('draft-')) drafts.push(item)
      else items.push(item)
    }
    store.rev += 1
    sendJson(res, 200, { ok: true, count: items.length + drafts.length })
  }

  /**
   * The route table. Registration is the only place a route becomes reachable, so the fence is
   * applied here instead of asking fifteen handlers to remember it — there is no route that can
   * answer a caller `guarded` has not admitted.
   */
  const ROUTES = [
    ['/element-ref/picker.js', 'picker script', servePicker],
    ['/element-ref/collect', 'collect route', collect],
    ['/element-ref/items', 'items route', list],
    ['/element-ref/draft', 'draft route', draft],
    ['/element-ref/update', 'update route', update],
    ['/element-ref/command', 'command route', command],
    ['/element-ref/commands', 'commands route', commandsOf],
    ['/element-ref/jobs', 'jobs route', jobsOf],
    ['/element-ref/job-result', 'job result route', jobResult],
    ['/element-ref/restore', 'restore route', restore],
    ['/element-ref/delete', 'delete route', (req, res) => mutate(req, res, (payload) => {
      const at = items.findIndex((item) => item.ref === payload.ref)
      if (at !== -1) items.splice(at, 1)
      const draftAt = drafts.findIndex((item) => item.ref === payload.ref)
      if (draftAt !== -1) drafts.splice(draftAt, 1)
    })],
    ['/element-ref/clear', 'clear route', (req, res) => mutate(req, res, () => {
      items.length = 0
      drafts.length = 0
      // A cancelled round has no commands worth replaying: a page that opens later would
      // otherwise apply them one by one and report "this element is gone" for each.
      commands.length = 0
      // Clearing from the sidebar means "forget this round": the page still shows the pins
      // and the previewed styles, so tell it to put them back.
      enqueue({ type: 'cancel', ref: '', selector: '', text: '' })
    })],
    ['/element-ref/shot', 'screenshot route', shot],
    ['/element-ref/consume', 'consume route', consume],
    ['/element-ref/purge', 'purge route', purge],
    ['/element-ref/debug', 'debug route', debug],
    ['/element-ref/reassign', 'reassign route', reassign],
  ]
  for (const [path, label, handler] of ROUTES) {
    ctx.effect(
      () => ctx.webServer.register({
        // DSH 0.3 gives every web route the `required` admission policy unless it says otherwise,
        // and these routes are called by the sidebar page itself — a same-origin fetch from the
        // GUI. Under the default policy the Connection answers 401 before `guarded` runs, so the
        // whole page half looks dead. `guarded` is still the fence that decides who may call:
        // loopback Host, an admitted browser connection, same-origin script and no cross-site
        // fetch. DSH 0.2 ignores this field, so one registration serves both releases.
        auth: 'anonymous',
        path,
        kind: 'exact',
        handler: guarded(handler),
      }),
      `element-ref: ${label}`,
    )
  }

  /**
   * The model-facing door to the very rows the page posted.
   *
   * The transcript only carries the card the user sees — the element head line and the ask — so the
   * selector, the HTML snapshot and the computed styles are read from here, on demand. That keeps
   * every implementation detail out of the conversation while the model still edits against the
   * real values.
   */
  const detailOf = (item) => ({
    order: item.order || 0,
    // `page` means the note is about the whole document (no element box): selector/styles/outerHTML
    // are empty on purpose, and page/pageTitle/viewport are the useful part. `region` is the same
    // idea for a dragged box: `rect` plus the words inside it are the target.
    scope: item.scope === 'page' ? 'page' : (item.scope === 'region' ? 'region' : 'element'),
    selector: item.selector || '',
    tag: item.tag || '',
    elementId: item.id || '',
    classes: item.classes || '',
    role: item.role || '',
    // The object name the page gave the target (`data-dsh-annotatable="销量图"`), empty for a
    // plain element pick.
    name: item.name || '',
    text: item.text || '',
    page: item.page || '',
    pageTitle: item.pageTitle || '',
    viewport: item.viewport || null,
    rect: item.rect || null,
    outerHTML: item.outerHTML || '',
    // Where the element came from in the source tree (data-* attributes, React/Vue/Svelte dev
    // metadata) and the four ancestors above it: the same two lines the message carries as
    // 源码线索 / 外层结构, so the tool never says less than the card did.
    source: item.source || '',
    ancestors: item.ancestors || '',
    styles: item.styles || {},
    adjustments: item.adjustments || {},
    // The same tweaks as CSS declarations (`color: #a25757`): what `element_ref_verify` checks
    // the page against once the edit is in. Empty when the note was words only.
    cssAdjustments: item.cssAdjustments || {},
    // An element inside a same-origin <iframe>: the selector is relative to the frame's document.
    frame: item.frame && item.frame.selector ? item.frame : null,
    // Border previews the page style overrode (or SVG shapes that never paint CSS borders).
    previewLimits: item.previewLimits || '',
    requirement: item.requirement || item.comment || '',
    // A picked <img>/<svg>/<canvas> is also photographed: the markup carries no pixels, and
    // "what does this picture show" is a question the text cannot answer.
    screenshot: shots.get(item.ref) || item.screenshot || '',
  })

  try {
    ctx.tools.register({
      name: 'element_ref_details',
      description:
        'Read the elements the user just picked in the sidebar browser, each with the change they asked for. '
        + 'Call this before editing whenever a user message carries reference cards: a quoted block whose first line looks like '
        + '`<h1 id="hero-name"> 文本“Elia”` and is followed by `要改成 …` and/or `标注 …`. '
        + 'Returns, one entry per card in card order: order, scope (`element`, `page` or `region`), selector, tag, elementId, classes, role, `name` (the object name the page gave it — use it when you refer to the element), text, page, pageTitle, '
        + 'viewport, rect (the dragged box for a region), '
        + 'the outerHTML snapshot, `source` (where the markup lives: data-* attributes, React/Vue/Svelte dev file and line), '
        + '`ancestors` (up to four parents, outermost first), the current computed styles, the requested CSS adjustments, '
        + '`cssAdjustments` (the same tweaks as CSS declarations — the values `element_ref_verify` checks after your edit), the note, and `screenshot`, an absolute path to a PNG. For a region or a picked element it is the **whole viewport with the pin and the dashed frame left in** (the way Codex returns it): you get the page around the target and the exact spot to act on. For a picked img/svg/canvas it is a tight crop of that picture instead. '
        + ' **Always open a region\'s screenshot**: it is the only way to see whether the user framed a logo, a button or a whole list, '
        + 'since `text` carries only the words inside the box. Open a picked picture\'s screenshot when the user asks what it contains. `frame` is set when the element sits inside a same-origin <iframe> (a Storybook story, say): '
        + 'its `selector` names the iframe on the top page, and the row\'s own `selector` only resolves inside that frame\'s document. '
        + '`previewLimits` explains a border you cannot see in the preview: the page style overrides it on the named sides, '
        + 'or the element is an SVG shape that never paints CSS borders (put the border on the <svg> container instead). '
        + 'A `scope` of `page` means the user annotated the page itself: read the page and act on the '
        + 'whole document, there is no single element to edit. A `scope` of `region` means the user dragged a box over an area: '
        + 'look at the `screenshot` first, then treat `rect` plus `text` as the target, and pick the elements to edit from what you see and the words inside the box. '
        + 'A row that is not spent yet is a draft the user is still writing: it is listed here too, so the pick can be '
        + 'read before the message goes out.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          order: {
            type: 'integer',
            description: 'Only the annotation with this 1-based order, as printed on its card. Omit to read every annotation of this round.',
          },
        },
        required: [],
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            text: { type: 'string', description: 'The annotations, as pretty-printed JSON.' },
          },
          required: ['text'],
        },
        render: (_args, value) => [{ type: 'text', text: value.text }],
      },
      execute(args) {
        // Unsent drafts count: the user picked something and is asking about it right now, before sending.
        hostLog('tool', { items: items.length, drafts: drafts.length })
    const rows = items.concat(drafts)
        const wanted = (args && typeof args.order === 'number')
          ? rows.filter((item) => (item.order || 0) === args.order)
          : rows
        const out = wanted
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map(detailOf)
        return { text: out.length ? JSON.stringify(out, null, 2) : '[]' }
      },
    })
    debugLog.push({ at: new Date().toISOString(), stage: 'tool', ok: true, name: 'element_ref_details' })
  } catch (error) {
    // A missing tool registry must not take the picker down: the cards still work, the model just
    // has to ask for details in the chat.
    debugLog.push({ at: new Date().toISOString(), stage: 'tool', ok: false, message: String(error) })
  }

  /**
   * Reading the live page, for the model.
   *
   * `element_ref_details` is a snapshot from the moment of the pick; these two read the page as
   * it is *now* — the selector still matching after a refactor, the colour the user asked for
   * actually painted after the edit. The renderer runs a self-contained script in the visible
   * tab (no picker needed), with the annotation preview stylesheet lifted for the read so the
   * computed values are the page's own, and posts the answer back.
   */
  const JSON_OUTPUT = {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        text: { type: 'string', description: 'The answer, as pretty-printed JSON.' },
      },
      required: ['text'],
    },
    render: (_args, value) => [{ type: 'text', text: value.text }],
  }

  const inspectWith = async (job, { waitMs = 0, retries = 0, interval = 500 } = {}) => {
    const pause = clampNumber(waitMs, 0, 0, 10 * 1000)
    const tries = clampNumber(retries, 0, 0, 10)
    const gap = clampNumber(interval, 500, 100, 3000)
    const answer = await runJob(
      { type: 'inspect', ...job, waitMs: pause, retries: tries, interval: gap },
      pause + tries * gap,
    )
    // The envelope id is ours, not the page's: do not hand the job number to the model.
    const { id: _jobId, ...rest } = answer && typeof answer === 'object' ? answer : { answer }
    return { text: JSON.stringify(rest, null, 2) }
  }

  /** What `element_ref_verify` checks: the annotation's own selector and asked-for CSS, plus overrides. */
  const verifyTarget = (args) => {
    const byOrder = typeof args.order === 'number'
    const byRef = typeof args.ref === 'string' && args.ref !== ''
    let selector = typeof args.selector === 'string' ? args.selector.trim() : ''
    const expect = { styles: {}, text: '', count: null }
    if (byOrder || byRef) {
      const item = items
        .concat(drafts)
        .find((row) => (byOrder ? (row.order || 0) === args.order : row.ref === args.ref))
      if (!item) {
        return {
          error: `no annotation with ${byOrder ? `order ${args.order}` : `ref ${args.ref}`} in this round — read element_ref_details first`,
        }
      }
      if (item.scope === 'page' || item.scope === 'region') {
        return { error: 'that annotation is about the whole page or a dragged region, not one element: pass a selector' }
      }
      if (!selector) selector = item.selector || ''
      expect.styles = { ...(item.cssAdjustments || {}) }
      // A new copy typed into the panel (the `文本` field) is the text the element should now carry.
      const copy = item.adjustments && item.adjustments['文本']
      if (typeof copy === 'string' && copy.trim() !== '') expect.text = copy.trim()
    }
    if (!selector) return { error: 'selector is empty' }
    if (args.styles && typeof args.styles === 'object' && !Array.isArray(args.styles)) {
      expect.styles = { ...expect.styles, ...args.styles }
    }
    if (typeof args.text === 'string' && args.text.trim() !== '') expect.text = args.text.trim()
    if (args.count !== undefined && args.count !== null && Number.isFinite(Number(args.count))) {
      expect.count = Number(args.count)
    }
    return { selector, expect }
  }

  try {
    ctx.tools.register({
      name: 'element_ref_resolve',
      description:
        'Read a CSS selector in the page the user has open in the sidebar browser *right now*: whether it matches and how '
        + 'many times, and for the first match its tag, `elementId` (the DOM id), classes, role, text, box, outerHTML (first 2000 chars) and the '
        + 'computed styles the annotations carry. Works without the picker, so it is available after the annotation round '
        + 'ended. Use it to check that a selector from element_ref_details still matches before editing, and to see what the '
        + 'page computes after your edit. `waitMs` lets a dev-server reload land first; `text` picks, among several matches, '
        + 'the first element containing that text.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          selector: { type: 'string', description: 'CSS selector, e.g. the `selector` of an annotation.' },
          text: { type: 'string', description: 'When the selector matches several elements, read the first one whose text contains this.' },
          waitMs: { type: 'integer', description: 'Milliseconds to wait before reading. Default 0, max 10000.' },
        },
        required: ['selector'],
      },
      output: JSON_OUTPUT,
      async execute(args) {
        const selector = String((args && args.selector) || '').trim()
        if (!selector) return { text: JSON.stringify({ ok: false, error: 'selector is empty' }, null, 2) }
        const pickText = typeof args.text === 'string' && args.text.trim() !== '' ? args.text.trim() : ''
        return inspectWith({ selector, pickText, expect: null }, { waitMs: args.waitMs })
      },
    })
    ctx.tools.register({
      name: 'element_ref_verify',
      description:
        'Check that the page in the sidebar browser now shows an edit. By an annotation\'s `order` (or `ref`) it checks that '
        + 'element\'s selector and the CSS adjustments the user asked for — the `cssAdjustments` of element_ref_details, e.g. '
        + '{"color": "#a25757"} — plus the new copy typed in the panel; by an explicit `selector` it checks what you pass: '
        + '`styles` ({"color": "#a25757", "font-size": "14px"}), `text` (the element must contain it) or `count` (how many '
        + 'matches). Returns every check with expected/actual/ok and an overall `ok`. Colors compare as colors (#fff equals '
        + 'rgb(255, 255, 255)) and lengths with or without px. The page is re-read `retries` times (default 5, every 500ms) '
        + 'because a dev-server reload may still be on its way. Call it after editing, then fix whatever is not ok.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          order: { type: 'integer', description: 'The 1-based order on the annotation card.' },
          ref: { type: 'string', description: 'The annotation ref (el-N), for a card without a printed order.' },
          selector: { type: 'string', description: 'A CSS selector to check instead of / in addition to an annotation.' },
          styles: { type: 'object', description: 'CSS property → expected value; merged over the annotation\'s own adjustments.' },
          text: { type: 'string', description: 'The element\'s text must contain this.' },
          count: { type: 'integer', description: 'The selector must match exactly this many elements.' },
          retries: { type: 'integer', description: 'Re-reads when a check fails. Default 5, max 10.' },
          waitMs: { type: 'integer', description: 'Milliseconds to wait before the first read. Default 0, max 10000.' },
        },
        required: [],
      },
      output: JSON_OUTPUT,
      async execute(args) {
        const target = verifyTarget(args || {})
        if (target.error) return { text: JSON.stringify({ ok: false, error: target.error }, null, 2) }
        return inspectWith({ selector: target.selector, expect: target.expect }, {
          waitMs: args.waitMs,
          retries: args.retries === undefined ? 5 : args.retries,
        })
      },
    })
    debugLog.push({ at: new Date().toISOString(), stage: 'tool', ok: true, name: 'element_ref_resolve+verify' })
  } catch (error) {
    debugLog.push({ at: new Date().toISOString(), stage: 'tool', ok: false, message: String(error) })
  }
}
