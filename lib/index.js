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
import { appendFileSync, existsSync, mkdirSync, readFileSync as readFileSyncLike, renameSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join as joinPath } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-element-ref'
export const inject = ['webServer', 'tools']

/** One list holds every pick; the panel shows the newest first. */
const MAX_ITEMS = 50
/** Pick descriptors are small; a page cannot post more than this. */
const MAX_BODY = 512 * 1024

/** Elements whose visible content is a picture rather than markup: the same set the picker crops. */
const PICTURE_TAGS = new Set(['img', 'svg', 'canvas'])
const PICTURE_EXTENSIONS = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
}

/**
 * What kind of image these bytes actually are. The attachment store verifies this again with a full
 * decode; reading the signature here only lets us declare the truth when a screenshot is saved.
 */
function pictureMediaType(data) {
  const at = (index) => data[index]
  if (data.length >= 8
    && at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47
    && at(4) === 0x0d && at(5) === 0x0a && at(6) === 0x1a && at(7) === 0x0a) return 'image/png'
  if (data.length >= 3 && at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg'
  if (data.length >= 6) {
    const head = String.fromCharCode(at(0), at(1), at(2), at(3), at(4), at(5))
    if (head === 'GIF87a' || head === 'GIF89a') return 'image/gif'
  }
  if (data.length >= 12) {
    const riff = String.fromCharCode(at(0), at(1), at(2), at(3))
    const webp = String.fromCharCode(at(8), at(9), at(10), at(11))
    if (riff === 'RIFF' && webp === 'WEBP') return 'image/webp'
  }
  return ''
}

/** Durable refs already made for a screenshot, per attachment store. A screenshot path is immutable. */
const pictureAttachmentCache = new WeakMap()

/** The shape the host verifies for one durable image handed back to the model. */
const IMAGE_ATTACHMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    attachmentId: { type: 'string' },
    mediaType: { type: 'string', enum: Object.keys(PICTURE_EXTENSIONS) },
    bytes: { type: 'integer' },
    width: { type: 'integer' },
    height: { type: 'integer' },
    name: { type: 'string' },
    originalDimensions: {
      type: 'object',
      additionalProperties: false,
      properties: { width: { type: 'integer' }, height: { type: 'integer' } },
      required: ['width', 'height'],
    },
  },
  required: ['attachmentId', 'mediaType', 'bytes', 'width', 'height'],
}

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
  let freshStore = false
  let store = globalThis[SHARED_STORE]
  if (!store) {
    freshStore = true
    store = globalThis[SHARED_STORE] = {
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
      // 每一轮标注（一批 chip）：编号按轮发放，重开网页后原样恢复。
      orders: {},
      openBatches: {},
      batchSeq: 0,
      roundSeq: 0,
      loaded: false,
    }
  }
  if (!store.orders || typeof store.orders !== 'object') store.orders = {}
  if (!store.openBatches || typeof store.openBatches !== 'object') store.openBatches = {}
  if (!Number.isFinite(Number(store.batchSeq))) store.batchSeq = 0
  if (!Number.isFinite(Number(store.roundSeq))) store.roundSeq = 0
  store.boots += 1
  const { items, drafts, debugLog, commands, jobs, jobWaiters, shots } = store
  /**
   * 拾取记录落盘，重开应用后仍能按 chip 把编号和标记画回网页。
   * 默认放在 DSH 自己的数据目录下；DSH_ELEMENT_REF_DATA 只用于测试和排障时改位置。
   */
  const DATA_FILE = process.env.DSH_ELEMENT_REF_DATA
    ? String(process.env.DSH_ELEMENT_REF_DATA)
    : joinPath(process.env.DSH_HOME ? String(process.env.DSH_HOME) : joinPath(homedir(), '.dsh'), 'storages', 'element-ref', 'state.json')

  const rowSession = (row) => String((row && row.session) || '')
  const rowBatch = (row) => String((row && row.batch) || 'legacy')
  const isPendingRow = (row) => !!row && row.spent !== true
  const allRows = () => items.concat(drafts)
  const rowsOfBatch = (batch) => allRows().filter((row) => row && rowBatch(row) === batch)
  const openBatchOf = (session) => {
    const batch = store.openBatches[session]
    return typeof batch === 'string' && batch !== '' ? batch : ''
  }
  const persist = () => {
    try {
      mkdirSync(dirname(DATA_FILE), { recursive: true })
      const tmp = `${DATA_FILE}.${process.pid}.tmp`
      writeFileSync(tmp, JSON.stringify({
        v: 1,
        items,
        drafts,
        seq: store.seq,
        batchSeq: store.batchSeq,
        orders: store.orders,
        openBatches: store.openBatches,
        shots: Object.fromEntries(shots),
      }))
      renameSync(tmp, DATA_FILE)
    } catch (error) {
      debugLog.push({ at: new Date().toISOString(), stage: 'persist-failed', message: String((error && error.message) || error) })
      while (debugLog.length > 60) debugLog.shift()
    }
  }

  if (freshStore && store.loaded !== true) {
    store.loaded = true
    try {
      if (existsSync(DATA_FILE)) {
        const raw = JSON.parse(readFileSyncLike(DATA_FILE, 'utf8'))
        if (raw && Array.isArray(raw.items)) {
          for (const row of raw.items) {
            if (!row || typeof row !== 'object') continue
            if (!row.batch) row.batch = 'legacy'
            items.push(row)
          }
        }
        if (raw && Array.isArray(raw.drafts)) {
          for (const row of raw.drafts) {
            if (!row || typeof row !== 'object' || typeof row.ref !== 'string') continue
            if (items.some((item) => item && item.ref === row.ref)) continue
            if (!row.batch) row.batch = 'legacy'
            drafts.push(row)
          }
        }
        const seq = Number(raw && raw.seq)
        store.seq = Number.isFinite(seq) && seq > 0 ? seq : 0
        const batchSeq = Number(raw && raw.batchSeq)
        store.batchSeq = Number.isFinite(batchSeq) && batchSeq > 0 ? batchSeq : 0
        const roundSeq = Number(raw && raw.roundSeq)
        store.roundSeq = Math.max(Number.isFinite(roundSeq) && roundSeq > 0 ? roundSeq : 0,
          ...items.map((row) => Number(row.spentRound) || 0), ...drafts.map((row) => Number(row.spentRound) || 0))
        store.orders = raw && raw.orders && typeof raw.orders === 'object' ? { ...raw.orders } : {}
        store.openBatches = raw && raw.openBatches && typeof raw.openBatches === 'object' ? { ...raw.openBatches } : {}
        if (raw && raw.shots && typeof raw.shots === 'object') {
          for (const [ref, file] of Object.entries(raw.shots)) {
            if (typeof file === 'string' && file !== '') shots.set(ref, file)
          }
        }
      }
    } catch (error) {
      debugLog.push({ at: new Date().toISOString(), stage: 'load-failed', message: String((error && error.message) || error) })
    }
  }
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

  const makeBatch = (session) => {
    store.batchSeq += 1
    const batch = `b${store.batchSeq}`
    store.openBatches[session] = batch
    store.orders[batch] = 0
    return batch
  }
  /** 这个会话正在攒的那一轮；没有就新开一轮（编号从 1 起）。 */
  const touchBatch = (session) => openBatchOf(session) || makeBatch(session)
  /**
   * 未确认的草稿共用本轮的下一个号：它们还没出现在输入框里，不算占号。
   * 一旦有一枚 chip 真的出现了（或整页 collect 这类立即生效的号被领走），
   * 把同批还挂着的候选号一起挪到新的下一个号上。
   */
  const bumpDrafts = (batch) => {
    const slot = (Number(store.orders[batch]) || 0) + 1
    for (const row of drafts) {
      if (!row || rowBatch(row) !== batch || row.shown !== false) continue
      row.order = slot
    }
  }
  /**
   * 领走下一个确认号：整页/区域 collect、恢复出来的行这类马上就在本轮里生效的记录用它。
   * 普通草稿不走这里——它们要等 /chip 确认 chip 已经出现在输入框里才占号。
   */
  const nextOrder = (batch) => {
    const counter = (Number(store.orders[batch]) || 0) + 1
    store.orders[batch] = counter
    bumpDrafts(batch)
    return counter
  }
  /**
   * 同一轮里删掉一条标注后，后面的号往前顺延：本轮还会发送的记录始终是连续的 1..k，
   * 新点选接着排在 k+1。已发送的历史行属于关掉的轮次，不参与重排。
   * 返回需要通知页面改号的条目（每条带顺延后的下一个号 nextOrder）。
   */
  const compactBatch = (batch) => {
    if (!batch || !Object.prototype.hasOwnProperty.call(store.orders, batch)) return []
    const confirmed = []
    const provisional = []
    let index = 0
    for (const row of rowsOfBatch(batch)) {
      if (!isPendingRow(row)) continue
      if (row.draft === true && row.shown === false) provisional.push({ row, before: Number(row.order) || 0 })
      else confirmed.push({ row, index })
      index += 1
    }
    confirmed.sort((a, b) => (Number(a.row.order) || 0) - (Number(b.row.order) || 0) || a.index - b.index)
    const changed = []
    let next = 1
    for (const { row } of confirmed) {
      if ((Number(row.order) || 0) !== next) {
        row.order = next
        changed.push({ draftId: row.draftId || '', ref: row.ref || '', order: next })
      }
      next += 1
    }
    const highest = next - 1
    store.orders[batch] = highest
    bumpDrafts(batch)
    const slot = highest + 1
    for (const { row, before } of provisional) {
      if ((Number(row.order) || 0) !== before) {
        changed.push({ draftId: row.draftId || '', ref: row.ref || '', order: row.order, provisional: true })
      }
    }
    for (const entry of changed) entry.nextOrder = slot
    if (changed.length) hostLog('renumber', { batch, slot, moved: changed.length })
    return changed
  }
  /** 一轮里已经没人在等发送了：关掉这一轮，下次拾取重新从 1 开始。 */
  const closeBatchIfEmpty = (batch) => {
    if (!batch || rowsOfBatch(batch).some(isPendingRow)) return
    for (const [session, open] of Object.entries(store.openBatches)) {
      if (open === batch) delete store.openBatches[session]
    }
    delete store.orders[batch]
  }
  const dropRowCleanup = (row) => {
    if (!row) return
    if (row.ref) shots.delete(row.ref)
    if (isPendingRow(row)) closeBatchIfEmpty(rowBatch(row))
  }
  /** 最近关掉的那一轮（已经发出去的 chip），模型发消息后读的就是它。 */
  const latestClosedRows = (all) => {
    let best = null
    for (const row of all) {
      if (!row || row.spent !== true) continue
      if (!best) {
        best = row
        continue
      }
      const rowRound = Number(row.spentRound) || 0
      const bestRound = Number(best.spentRound) || 0
      const newer = rowRound !== bestRound ? rowRound > bestRound : String(row.spentAt || '') >= String(best.spentAt || '')
      if (newer) best = row
    }
    return best ? all.filter((row) => row && rowBatch(row) === rowBatch(best)) : []
  }
  const stampOf = (row, keys) => {
    for (const key of keys) {
      const value = Date.parse((row && row[key]) || '')
      if (Number.isFinite(value)) return value
    }
    return 0
  }
  /** 「当前批」：优先本轮还在攒的 chip；没有就看最近发出去的那批。 */
  const currentBatchRows = (session) => {
    const all = allRows()
    const hasSession = typeof session === 'string' && session !== ''
    if (hasSession) {
      const open = openBatchOf(session)
      if (open && rowsOfBatch(open).some(isPendingRow)) return rowsOfBatch(open)
    }
    const pending = all.filter((row) => isPendingRow(row) && (!hasSession || rowSession(row) === session))
    if (pending.length > 0) {
      let best = pending[0]
      let pendingAt = 0
      for (const row of pending) {
        const at = stampOf(row, ['touchedAt', 'receivedAt'])
        if (at >= pendingAt) {
          best = row
          pendingAt = at
        }
      }
      const batchRows = all.filter((row) => row && rowBatch(row) === rowBatch(best))
      if (hasSession) return batchRows
      // 另一个会话里还没发走的草稿不代表这次对话。哪个动得更晚，哪个才是「当前」：
      // 刚发出去的那批比别处搁着的草稿新，就把刚发的给模型；用户又去改了草稿，则回到草稿。
      const closed = latestClosedRows(all)
      if (closed.length === 0) return batchRows
      const closedAt = closed.reduce((max, row) => Math.max(max, stampOf(row, ['spentAt'])), 0)
      return closedAt > pendingAt ? closed : batchRows
    }
    return latestClosedRows(hasSession ? all.filter((row) => rowSession(row) === session) : all)
  }
  const findToolRow = (args, currentRows) => {
    const all = allRows()
    if (args && typeof args.ref === 'string' && args.ref !== '') {
      return all.find((row) => row && row.ref === args.ref) || null
    }
    if (args && typeof args.order === 'number') {
      const inCurrent = currentRows.find((row) => (row.order || 0) === args.order)
      if (inCurrent) return inCurrent
      const pending = all.filter(isPendingRow).sort((a, b) => String(b.touchedAt || b.receivedAt || '').localeCompare(String(a.touchedAt || a.receivedAt || '')))
      for (const row of pending) {
        if ((row.order || 0) !== args.order) continue
        const siblings = all.filter((other) => other && rowBatch(other) === rowBatch(row) && (other.order || 0) === args.order)
        if (siblings.length) return siblings[0]
      }
      const closed = all.filter((row) => row && row.spent === true).sort((a, b) => String(b.spentAt || '').localeCompare(String(a.spentAt || '')))
      for (const row of closed) {
        if ((row.order || 0) !== args.order) continue
        const siblings = all.filter((other) => other && rowBatch(other) === rowBatch(row) && (other.order || 0) === args.order)
        if (siblings.length) return siblings[0]
      }
    }
    return null
  }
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
    const at = new Date().toISOString()
    const session = typeof payload.session === 'string' ? payload.session : ''
    const batch = touchBatch(session)
    // The host owns the number: one round is one running sequence across every page and tab.
    const order = nextOrder(batch)
    const item = {
      ...payload,
      ref: `el-${store.seq}`,
      batch,
      order,
      session,
      receivedAt: at,
      touchedAt: at,
    }
    items.push(item)
    hostLog('collect', { ref: item.ref, host: String(req.headers.host || '') })
    while (items.length > MAX_ITEMS) {
      const old = items.shift()
      if (old && old.ref) shots.delete(old.ref)
    }
    persist()
    store.rev += 1
    sendJson(res, 200, { ok: true, ref: item.ref, order, batch, session })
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
      orders: { ...store.orders },
      openBatches: { ...store.openBatches },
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
    const info = remove(payload)
    store.rev += 1
    sendJson(res, 200, {
      ok: true,
      seq: store.seq,
      rev: store.rev,
      count: items.length + drafts.length,
      ...(info && typeof info === 'object' ? info : {}),
    })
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
    persist()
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
    const at = new Date().toISOString()
    const round = ++store.roundSeq
    let spent = 0
    const touched = new Set()
    for (const item of items) {
      if (!wanted(item.ref) || item.spent === true) continue
      item.spent = true
      item.spentAt = at
      item.spentRound = round
      touched.add(rowBatch(item))
      spent += 1
    }
    // A pick lives in `drafts` until it is consumed. Deleting it here used to erase the only copy,
    // so `element_ref_details` answered "[]" for a message the user had just sent. Move the row over
    // instead: spent, still readable, no longer offered as a live chip.
    for (let i = drafts.length - 1; i >= 0; i -= 1) {
      const row = drafts[i]
      if (!row || !wanted(row.ref)) continue
      if (!items.some((item) => item && item.ref === row.ref)) {
        items.push({ ...row, spent: true, spentAt: at, spentRound: round })
        spent += 1
      }
      touched.add(rowBatch(row))
      drafts.splice(i, 1)
    }
    while (items.length > MAX_ITEMS) {
      const old = items.shift()
      if (old && old.ref) shots.delete(old.ref)
    }
    for (const batch of touched) closeBatchIfEmpty(batch)
    persist()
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
    let removedDrafts = 0
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i]
      // Spent rows are what the model reads back after a send: keep them, drop the abandoned ones.
      if (!item || item.session !== session || item.spent === true) continue
      shots.delete(item.ref)
      items.splice(i, 1)
      dropped += 1
    }
    for (let i = drafts.length - 1; i >= 0; i -= 1) {
      if (drafts[i] && drafts[i].session === session) {
        shots.delete(drafts[i].ref)
        drafts.splice(i, 1)
        removedDrafts += 1
      }
    }
    const open = openBatchOf(session)
    if (open) {
      delete store.openBatches[session]
      delete store.orders[open]
    }
    persist()
    if (dropped > 0 || removedDrafts > 0) store.rev += 1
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
    let changed = false
    const fromBatch = openBatchOf(from)
    const toBatch = openBatchOf(to)
    const movedPending = []
    for (const item of items) {
      if (!item || item.session !== from) continue
      item.session = to
      moved += 1
      changed = true
      if (isPendingRow(item)) movedPending.push(item)
    }
    for (const row of drafts) {
      if (!row || row.session !== from) continue
      row.session = to
      changed = true
      movedPending.push(row)
    }
    if (fromBatch) {
      delete store.openBatches[from]
      if (toBatch && toBatch !== fromBatch) {
        // 目标会话本来就在攒另一轮：把搬过来的人并进去，按新会话已有的号继续排。
        for (const row of movedPending) {
          if (rowBatch(row) !== fromBatch) continue
          row.batch = toBatch
          // 未确认的草稿只是候选号：并进新一批后由 bumpDrafts 重新挂到下一个确认号上，不占号。
          if (row.draft && row.shown === false) continue
          row.order = nextOrder(toBatch)
        }
        delete store.orders[fromBatch]
        bumpDrafts(toBatch)
      } else {
        store.openBatches[to] = fromBatch
      }
    }
    if (changed) persist()
    if (changed) store.rev += 1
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
      let changed = []
      let batch = ''
      let removedSession = ''
      if (at !== -1) {
        const removed = drafts[at]
        batch = rowBatch(removed)
        removedSession = rowSession(removed)
        drafts.splice(at, 1)
        dropRowCleanup(removed)
        changed = compactBatch(batch)
      }
      persist()
      store.rev += 1
      // 一轮被删空时 closeBatchIfEmpty 已经收走了这个批次，下一个号回到 1。
      const nextOrder = at !== -1 ? (Number(store.orders[batch]) || 0) + 1 : 0
      sendJson(res, 200, { ok: true, count: drafts.length, changed, nextOrder, session: removedSession })
      return
    }
    const ref = `draft-${draftId}`
    const previous = at === -1 ? null : drafts[at]
    const atNow = new Date().toISOString()
    const batch = previous ? rowBatch(previous) : touchBatch(rowSession(payload))
    // 只有已经出现在输入框里的草稿才占着号；新草稿（或还在等 chip 的草稿）拿的是本轮下一个候选号。
    // 页面带 hold: true 表示它会等 chip 露面再来 /chip 定号。没带这个标记的是还没刷新的旧页面：
    // 它不懂 /chip，落库时就得按老规矩把号定下来，否则号永远停在候选位上。
    const holdForChip = payload.hold === true
    const confirmed = previous ? previous.shown !== false : !holdForChip
    let order = confirmed && previous && Number(previous.order) > 0
      ? Number(previous.order)
      : (Number(store.orders[batch]) || 0) + 1
    if (!previous && !holdForChip) order = nextOrder(batch)
    // 归属只认第一次落库时的会话：之后切到别的对话继续写批注，也不能把这条标注搬走。
    const session = previous && previous.session ? String(previous.session) : rowSession(payload)
    const next = {
      ...payload,
      ref,
      draft: true,
      shown: confirmed,
      batch,
      order,
      session,
      receivedAt: previous ? previous.receivedAt : atNow,
      touchedAt: atNow,
    }
    delete next.remove
    delete next.hold
    // 页面草稿把意图放在 comment 里，落库条目叫 requirement。两条路径在这里对齐，
    // 否则「正在写、还没点发送」的批注在卡片和 Prompt 里都是空的。
    if (typeof next.comment === 'string' && next.requirement === undefined) next.requirement = next.comment
    if (at === -1) drafts.push(next)
    else drafts[at] = next
    hostLog('draft', { draftId, ref: next.ref, total: drafts.length, host: String(req.headers.host || '') })
    while (drafts.length > MAX_ITEMS) {
      const old = drafts.shift()
      if (old && old.ref) shots.delete(old.ref)
    }
    persist()
    store.rev += 1
    sendJson(res, 200, { ok: true, ref, order, batch, session, shown: next.shown })
  }

  /**
   * chip 真的出现在输入框里了：这一刻草稿才算数，领走本轮的下一个确认号；
   * 同批其他还没露面的草稿只是候选，一起挪到再下一个号上（页面上它们的针会跟着更新）。
   */
  const chip = async (req, res) => {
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
    const row = drafts.find((entry) => entry && entry.draftId === draftId)
    if (!row) {
      sendJson(res, 404, { ok: false, error: 'unknown draft' })
      return
    }
    const batch = rowBatch(row)
    if (row.shown === false) {
      const order = (Number(store.orders[batch]) || 0) + 1
      row.order = order
      row.shown = true
      store.orders[batch] = order
      bumpDrafts(batch)
      persist()
      store.rev += 1
      hostLog('chip', { draftId, ref: row.ref, order, batch })
    }
    const pending = drafts
      .filter((entry) => entry && entry !== row && rowBatch(entry) === batch && entry.shown === false)
      .map((entry) => ({ draftId: entry.draftId, ref: entry.ref, order: entry.order }))
    sendJson(res, 200, {
      ok: true,
      ref: row.ref,
      order: row.order,
      batch,
      session: rowSession(row),
      shown: row.shown !== false,
      pending,
    })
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
      persist()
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
      session: typeof payload.session === 'string' ? payload.session : '',
      nextOrder: Number(payload.nextOrder) > 0 ? Number(payload.nextOrder) : 0,
    })
    sendJson(res, 200, { ok: true, id: entry.id, version: store.commandSeq })
  }

  /** The picker's cursor into the command queue. */
  const commandsOf = async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS)
      res.end()
      return
    }
    let since = 0
    let session = ''
    try {
      const query = new URL(req.url, 'http://127.0.0.1').searchParams
      since = Number(query.get('since') || 0) || 0
      session = String(query.get('session') || '')
    } catch {
      since = 0
      session = ''
    }
    // A command filed for one conversation (for example "cancel the chips of this one") must not
    // reach another conversation's picker. Commands without a session are for everybody.
    sendJson(res, 200, {
      commands: commands.filter((entry) => entry.id > since && (!session || !entry.session || entry.session === session)),
      version: store.commandSeq,
    })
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
      const session = rowSession(item)
      if (!item.batch) {
        const batch = touchBatch(session)
        item.batch = batch
        const proposed = Number(item.order) || 0
        const taken = allRows().some((row) => isPendingRow(row) && rowBatch(row) === batch && (Number(row.order) || 0) === proposed)
        if (proposed <= 0 || taken) item.order = nextOrder(batch)
        store.orders[batch] = Math.max(Number(store.orders[batch]) || 0, Number(item.order) || 0)
        bumpDrafts(batch)
      }
      if (String(item.ref).startsWith('draft-')) drafts.push(item)
      else items.push(item)
    }
    persist()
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
    ['/element-ref/chip', 'chip route', chip],
    ['/element-ref/update', 'update route', update],
    ['/element-ref/command', 'command route', command],
    ['/element-ref/commands', 'commands route', commandsOf],
    ['/element-ref/jobs', 'jobs route', jobsOf],
    ['/element-ref/job-result', 'job result route', jobResult],
    ['/element-ref/restore', 'restore route', restore],
    ['/element-ref/delete', 'delete route', (req, res) => mutate(req, res, (payload) => {
      const at = items.findIndex((item) => item.ref === payload.ref)
      let removed = null
      if (at !== -1) [removed] = items.splice(at, 1)
      const draftAt = drafts.findIndex((item) => item.ref === payload.ref)
      if (draftAt !== -1) [removed] = drafts.splice(draftAt, 1)
      if (!removed) return { changed: [], nextOrder: 0, session: '' }
      const batch = rowBatch(removed)
      const session = rowSession(removed)
      dropRowCleanup(removed)
      // 历史行（已经发出去的）不参与当前轮的顺延，也不去动这一轮的计数器。
      if (!isPendingRow(removed)) {
        persist()
        return { changed: [], nextOrder: 0, session }
      }
      const changed = compactBatch(batch)
      persist()
      return { changed, nextOrder: (Number(store.orders[batch]) || 0) + 1, session }
    })],
    ['/element-ref/clear', 'clear route', (req, res) => mutate(req, res, (payload) => {
      const session = payload && typeof payload.session === 'string' ? payload.session : ''
      if (session === '') {
        items.length = 0
        drafts.length = 0
        shots.clear()
        store.orders = {}
        store.openBatches = {}
        // A cancelled round has no commands worth replaying: a page that opens later would
        // otherwise apply them one by one and report "this element is gone" for each.
        commands.length = 0
        // Clearing from the sidebar means "forget this round": the page still shows the pins
        // and the previewed styles, so tell it to put them back.
        enqueue({ type: 'cancel', ref: '', selector: '', text: '', session: '' })
      } else {
        // 只清这一个对话攒的批注，别的对话不受影响。
        for (let i = items.length - 1; i >= 0; i -= 1) {
          const row = items[i]
          if (!row || rowSession(row) !== session || row.spent === true) continue
          shots.delete(row.ref)
          items.splice(i, 1)
        }
        for (let i = drafts.length - 1; i >= 0; i -= 1) {
          const row = drafts[i]
          if (!row || rowSession(row) !== session) continue
          shots.delete(row.ref)
          drafts.splice(i, 1)
        }
        const open = openBatchOf(session)
        delete store.openBatches[session]
        if (open) delete store.orders[open]
        for (let i = commands.length - 1; i >= 0; i -= 1) {
          if (commands[i] && commands[i].session === session) commands.splice(i, 1)
        }
        enqueue({ type: 'cancel', ref: '', selector: '', text: '', session })
      }
      persist()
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
  const isPictureRow = (item) => !!item
    && (item.scope || 'element') === 'element'
    && PICTURE_TAGS.has(String(item.tag || '').toLowerCase())
  const shotPathOf = (item) => shots.get(item.ref) || item.screenshot || ''
  // A freshly picked picture may still be in the renderer's capture queue when the model first asks.
  // Wait a bounded moment for it instead of answering "no picture" just because the tool won the race.
  // The renderer normally finishes well inside this window; a host without screen capture pays it once.
  const configuredShotWait = Number(process.env.DSH_ELEMENT_REF_SHOT_WAIT_MS)
  const SHOT_WAIT_MS = Number.isFinite(configuredShotWait) && configuredShotWait >= 0 ? configuredShotWait : 3000
  const waitForPictures = async (rows) => {
    const deadline = Date.now() + SHOT_WAIT_MS
    while (Date.now() < deadline) {
      if (!rows.some((item) => isPictureRow(item) && !shotPathOf(item))) return
      await new Promise((resolve) => setTimeout(resolve, 80))
    }
  }
  /**
   * Save one picked picture's screenshot as a durable attachment so the model can actually look at
   * it. The screenshot is the source of truth for what the user saw (not `src`, which may be a
   * placeholder, cross-origin or generated); nothing here interprets its content.
   */
  const pictureAttachmentOf = async (attachments, item) => {
    const file = shotPathOf(item)
    if (!file) return { error: 'no screenshot has been captured for this picture' }
    let cache = pictureAttachmentCache.get(attachments)
    if (!cache) {
      cache = new Map()
      pictureAttachmentCache.set(attachments, cache)
    }
    let pending = cache.get(file)
    if (!pending) {
      pending = (async () => {
        let data
        try {
          data = await readFile(file)
        } catch (error) {
          throw new Error('the screenshot file could not be read: ' + String((error && error.message) || error))
        }
        const mediaType = pictureMediaType(data)
        if (!mediaType) throw new Error('the screenshot file is not a PNG, JPEG, WebP or GIF image')
        const ref = await attachments.saveImage({
          data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
          mediaType,
          name: `element-ref-order-${item.order || 0}${PICTURE_EXTENSIONS[mediaType]}`,
        })
        if (!ref || typeof ref.attachmentId !== 'string' || ref.attachmentId === '') {
          throw new Error('the attachment store returned no image reference')
        }
        return ref
      })()
      cache.set(file, pending)
      // A failed read or save is not cached: a later call may retry after the file appears.
      pending.catch(() => { if (cache.get(file) === pending) cache.delete(file) })
    }
    try {
      return { attachment: await pending }
    } catch (error) {
      return { error: String((error && error.message) || error) }
    }
  }

  const detailOf = (item) => ({
    order: item.order || 0,
    ref: item.ref || '',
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
    screenshot: shotPathOf(item),
  })

  try {
    ctx.tools.register({
      name: 'element_ref_details',
      description:
        'Read the current round of annotations the user picked in the sidebar browser, each with the change they asked for. '
        + 'A round can span several pages or tabs: every chip has one unique `order` and one `ref`, and each row tells you its `page`. '
        + 'With no argument you get the open drafts if there are any; otherwise you get the batch the user just sent. '
        + 'Pass `order` (or `ref`) to read one annotation from this round, or from an earlier round when this round has no such number. '
        + 'Call this before editing whenever a user message carries reference cards: a quoted block whose first line looks like '
        + '`<h1 id="hero-name"> 文本“Elia”` and is followed by `要改成 …` and/or `标注 …`. '
        + 'Returns, one entry per card in card order: order, ref, scope (`element`, `page` or `region`), selector, tag, elementId, classes, role, `name` (the object name the page gave it — use it when you refer to the element), text, page, pageTitle, '
        + 'viewport, rect (the dragged box for a region), '
        + 'the outerHTML snapshot, `source` (where the markup lives: data-* attributes, React/Vue/Svelte dev file and line), '
        + '`ancestors` (up to four parents, outermost first), the current computed styles, the requested CSS adjustments, '
        + '`cssAdjustments` (the same tweaks as CSS declarations — the values `element_ref_verify` checks after your edit), the note, and `screenshot`, an absolute path to a PNG. For a region or a picked element it is the **whole viewport with the pin and the dashed frame left in** (the way Codex returns it): you get the page around the target and the exact spot to act on. For a picked img/svg/canvas it is a tight crop of that picture instead. '
        + '**For a picked picture (img, svg or canvas) the same tight crop is attached to this tool result as an image you can see directly**, after the JSON text. Its row says `image: { attached: true, mediaType, width, height, bytes }`, and a short line before each image block names the annotation order it belongs to. Look at that attached picture itself whenever you need to know what the image shows or to change it; it is what the user saw, so do not guess from alt text, names or markup. The plugin does not caption or describe the picture. If `image.attached` is false, the picture could not be attached and `image.error` says why: fall back to the metadata and `screenshot` path. '
        + ' **Always open a region\'s screenshot**: it is the only way to see whether the user framed a logo, a button or a whole list, '
        + 'since `text` carries only the words inside the box. For a picked picture whose image is not attached, open its `screenshot` path when you need to see it. `frame` is set when the element sits inside a same-origin <iframe> (a Storybook story, say): '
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
            description: 'Only the annotation with this order, as printed on its chip. Omit to read every annotation of the current round.',
          },
          ref: {
            type: 'string',
            description: 'Read the annotation with this ref (for example one from an earlier round). Omit to read the current round.',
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
            pictures: {
              type: 'array',
              description: 'Picked pictures whose screenshot is attached after the text block, in annotation order.',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  order: { type: 'integer' },
                  ref: { type: 'string' },
                  attachment: IMAGE_ATTACHMENT_SCHEMA,
                },
                required: ['order', 'ref', 'attachment'],
              },
            },
          },
          required: ['text', 'pictures'],
        },
        render: (_args, value) => {
          const blocks = [{ type: 'text', text: value.text }]
          for (const picture of value.pictures || []) {
            blocks.push(
              { type: 'text', text: `Attached picture for annotation order ${picture.order} (ref ${picture.ref}):` },
              { type: 'image', attachment: picture.attachment },
            )
          }
          return blocks
        },
      },
      async execute(args) {
        // Unsent drafts count: the user picked something and is asking about it right now, before sending.
        hostLog('tool', { items: items.length, drafts: drafts.length, batches: Object.keys(store.openBatches).length })
        const options = args || {}
        const session = typeof options.session === 'string' ? options.session : ''
        const current = currentBatchRows(session)
        let wanted = current
        if (typeof options.order === 'number' || (typeof options.ref === 'string' && options.ref !== '')) {
          const hit = findToolRow(options, current)
          wanted = hit ? [hit] : []
        }
        const rows = wanted
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0))
        const out = rows.map(detailOf)
        /** @type {{ order: number, ref: string, attachment: object }[]} */
        const pictures = []
        if (rows.some(isPictureRow)) {
          const attachments = typeof ctx.get === 'function' ? ctx.get('attachments') : undefined
          if (!attachments) {
            for (let i = 0; i < rows.length; i += 1) {
              if (isPictureRow(rows[i])) out[i].image = { attached: false, error: 'the host has no attachment store' }
            }
          } else {
            await waitForPictures(rows)
            for (let i = 0; i < rows.length; i += 1) {
              if (!isPictureRow(rows[i])) continue
              const saved = await pictureAttachmentOf(attachments, rows[i])
              if (!saved.attachment) {
                out[i].image = { attached: false, error: saved.error || 'the picture could not be attached' }
                continue
              }
              const ref = saved.attachment
              out[i].image = { attached: true, mediaType: ref.mediaType, width: ref.width, height: ref.height, bytes: ref.bytes }
              pictures.push({ order: rows[i].order || 0, ref: rows[i].ref || '', attachment: ref })
            }
          }
        }
        return { text: out.length ? JSON.stringify(out, null, 2) : '[]', pictures }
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
      const item = findToolRow(byOrder ? { order: args.order } : { ref: args.ref }, currentBatchRows(''))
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
    const located = (byOrder || byRef) ? findToolRow(byOrder ? { order: args.order } : { ref: args.ref }, currentBatchRows('')) : null
    return {
      selector,
      expect,
      page: located && located.page ? String(located.page) : '',
      ref: located && located.ref ? String(located.ref) : '',
    }
  }

  try {
    ctx.tools.register({
      name: 'element_ref_resolve',
      description:
        'Read a CSS selector in the page the user has open in the sidebar browser *right now*: whether it matches and how '
        + 'many times, and for the first match its tag, `elementId` (the DOM id), classes, role, text, box, outerHTML (first 2000 chars) and the '
        + 'computed styles the annotations carry. Works without the picker, so it is available after the annotation round '
        + 'ended. Pass `order` or `ref` of an annotation to read that annotation\'s own selector on its page: the sidebar tab showing that page is used, and opened if it is not already there. '
        + 'Use it to check that a selector from element_ref_details still matches before editing, and to see what the '
        + 'page computes after your edit. `waitMs` lets a dev-server reload land first; `text` picks, among several matches, '
        + 'the first element containing that text.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          selector: { type: 'string', description: 'CSS selector, e.g. the `selector` of an annotation. Omit when passing `order` or `ref`.' },
          order: { type: 'integer', description: 'Read the selector of this annotation (as printed on its chip) on its own page.' },
          ref: { type: 'string', description: 'Read the selector of the annotation with this ref on its own page.' },
          text: { type: 'string', description: 'When the selector matches several elements, read the first one whose text contains this.' },
          waitMs: { type: 'integer', description: 'Milliseconds to wait before reading. Default 0, max 10000.' },
        },
        required: [],
      },
      output: JSON_OUTPUT,
      async execute(args) {
        const options = args || {}
        let selector = String(options.selector || '').trim()
        let page = ''
        let ref = ''
        const wantsRow = (typeof options.ref === 'string' && options.ref !== '') || typeof options.order === 'number'
        if (wantsRow) {
          const item = findToolRow(
            typeof options.ref === 'string' && options.ref !== '' ? { ref: options.ref } : { order: options.order },
            currentBatchRows(''),
          )
          if (!item) {
            const which = typeof options.ref === 'string' && options.ref !== '' ? `ref ${options.ref}` : `order ${options.order}`
            return { text: JSON.stringify({ ok: false, error: `no annotation with ${which} in this round — read element_ref_details first` }, null, 2) }
          }
          selector = String(item.selector || '').trim()
          page = item.page || ''
          ref = item.ref || ''
          if (!selector) {
            return { text: JSON.stringify({ ok: false, error: 'that annotation is about the whole page or a dragged region and has no selector: pass a selector explicitly' }, null, 2) }
          }
        }
        if (!selector) return { text: JSON.stringify({ ok: false, error: 'selector is empty' }, null, 2) }
        const pickText = typeof options.text === 'string' && options.text.trim() !== '' ? options.text.trim() : ''
        return inspectWith({ selector, pickText, expect: null, page, ref }, { waitMs: options.waitMs })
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
        return inspectWith({ selector: target.selector, expect: target.expect, page: target.page || '', ref: target.ref || '' }, {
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
