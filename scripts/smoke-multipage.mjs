/**
 * Multi-page round smoke test (host half).
 *
 *   node scripts/smoke-multipage.mjs
 *
 * One round of chips may come from several pages / tabs. The host is the single source of
 * truth for the numbers printed on those chips, keeps the whole round readable to the model
 * grouped by `page`, routes live checks to the right page, closes the round on send, and
 * survives a process restart so the sidebar can redraw the pins from its chips.
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'

const DATA_FILE = joinPath(tmpdir(), `dsh-element-ref-multipage-${process.pid}-${Date.now()}.json`)
process.env.DSH_ELEMENT_REF_DATA = DATA_FILE
process.env.DSH_ELEMENT_REF_LOG = joinPath(tmpdir(), 'dsh-element-ref-multipage.log')
process.env.DSH_ELEMENT_REF_LOG_LIMIT = '400'
writeFileSync(process.env.DSH_ELEMENT_REF_LOG, '')
rmSync(DATA_FILE, { force: true })

const host = await import('../lib/index.js')

let failures = 0
const check = (ok, label, detail) => {
  if (ok) process.stdout.write(`  ok   ${label}\n`)
  else {
    failures += 1
    process.stdout.write(`  FAIL ${label}${detail === undefined ? '' : ` — ${detail}`}\n`)
  }
}

async function mount(mod) {
  const routes = new Map()
  const tools = new Map()
  const effects = []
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
  const ctx = {
    get() { return undefined },
    effect(factory) {
      const dispose = factory()
      effects.push(dispose)
      return dispose
    },
    tools: {
      register(definition) {
        tools.set(definition.name, definition)
        return () => tools.delete(definition.name)
      },
    },
    webServer: {
      getOrigin: () => base,
      get port() { return server.address().port },
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
  }
  mod.apply(ctx)
  return {
    base,
    routes,
    tools,
    close() {
      for (const dispose of effects.reverse()) dispose()
      server.close()
    },
  }
}

const jsonPost = async (base, path, body) => {
  const response = await fetch(`${base}/element-ref/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  return response.json()
}
const getItems = async (base) => (await (await fetch(`${base}/element-ref/items`)).json())

let m = await mount(host)
let base = m.base
const details = m.tools.get('element_ref_details')
const verify = m.tools.get('element_ref_verify')
const resolve = m.tools.get('element_ref_resolve')
const PAGE_HOME = 'http://localhost:5173/index.html'
const PAGE_PRICE = 'http://localhost:5173/pricing.html'
const PAGE_DOCS = 'http://localhost:5173/docs.html'
const A = 'session-a'
const B = 'session-b'

// --- one round, several pages, one running number -----------------------------------------
const d1 = await jsonPost(base, 'draft', {
  draftId: 'a-hero', order: 1, hold: true, page: PAGE_HOME, pageTitle: '首页', selector: '#hero h1', tag: 'h1',
  text: '把复杂留给自己', comment: '标题改短', session: A,
})
const d2 = await jsonPost(base, 'draft', {
  draftId: 'b-price', order: 1, hold: true, page: PAGE_PRICE, pageTitle: '价格', selector: '#plan-pro .cta', tag: 'button',
  text: '开始使用', comment: '主按钮换成品牌色', adjustments: { 文本: '立即开通' }, cssAdjustments: { 'background-color': '#1890ff' },
  session: A,
})
const d3 = await jsonPost(base, 'draft', {
  draftId: 'a-card', order: 2, hold: true, page: PAGE_HOME, pageTitle: '首页', selector: '#features .card', tag: 'div',
  text: '功能一', comment: '卡片加一点留白', session: A,
})
// 新规则：草稿落库只是候选号，chip 真的出现在输入框里（/chip）才占号。
check(d1.ok && d1.order === 1 && d1.ref === 'draft-a-hero' && d1.session === A && d1.shown === false, 'a fresh draft only floats a candidate number until its chip is on screen', JSON.stringify(d1))
check(d2.ok && d2.order === 1 && d2.shown === false && d2.batch === d1.batch, 'another draft on another page shares the same candidate number', JSON.stringify(d2))
check(d3.order === 1 && d3.batch === d1.batch && d3.shown === false, 'the round counter does not move while no chip has appeared', JSON.stringify(d3))
check(d1.batch && d2.batch && d3.batch, 'every row carries its round id', JSON.stringify({ a: d1.batch, b: d2.batch }))
let listed = await getItems(base)
check(!listed.orders[d1.batch], 'the round counter is still untouched before any chip appears', JSON.stringify(listed.orders))

// 第一枚 chip 在输入框里出现：它领走 1，同批其他还没露面的草稿顺延到下一个候选号 2。
const shown1 = await jsonPost(base, 'chip', { draftId: 'a-hero' })
check(shown1.ok && shown1.order === 1 && shown1.shown === true && shown1.ref === d1.ref, 'the first chip that appears in the composer takes number 1', JSON.stringify(shown1))
check(shown1.pending.length === 2 && shown1.pending.every((row) => row.order === 2), 'the other unconfirmed drafts move on to the next candidate number', JSON.stringify(shown1.pending))
const shown1again = await jsonPost(base, 'chip', { draftId: 'a-hero' })
check(shown1again.ok && shown1again.order === 1 && shown1again.pending.every((row) => row.order === 2), 'confirming the same chip again keeps its number', JSON.stringify(shown1again))
const shown2 = await jsonPost(base, 'chip', { draftId: 'b-price' })
check(shown2.ok && shown2.order === 2 && shown2.batch === d1.batch && shown2.pending.length === 1 && shown2.pending[0].order === 3, 'a chip on another page continues the same round at number 2', JSON.stringify(shown2))
const shown3 = await jsonPost(base, 'chip', { draftId: 'a-card' })
check(shown3.ok && shown3.order === 3 && shown3.pending.length === 0, 'the round number never repeats although the other page claimed 1', JSON.stringify(shown3))

// Editing the same pin sends its number again; the host keeps its place in the round.
const d2b = await jsonPost(base, 'draft', {
  draftId: 'b-price', order: 99, hold: true, page: PAGE_PRICE, pageTitle: '价格', selector: '#plan-pro .cta', tag: 'button',
  text: '开始使用', comment: '主按钮换成品牌色，字再大一点', adjustments: { 文本: '立即开通' }, cssAdjustments: { 'background-color': '#1890ff' },
  session: A,
})
check(d2b.ok && d2b.order === 2 && d2b.shown === true && d2b.batch === d1.batch, 'editing a pin keeps its number and its round', JSON.stringify(d2b))
listed = await getItems(base)
check(listed.items.filter((row) => row.ref === 'draft-b-price').length === 1, 'editing a pin updates it instead of adding a second chip')
check(listed.items.find((row) => row.ref === 'draft-b-price').comment.includes('字再大一点'), 'the edited comment is what the host stores')
check(listed.orders[d1.batch] === 3 && listed.openBatches[A] === d1.batch, 'the list reports the round counter and who is writing it', JSON.stringify({ orders: listed.orders, open: listed.openBatches }))

// 取消一条还没出 chip 的草稿不会烧掉号码：下一条草稿拿到的仍是同一个候选号 4。
const p4a = await jsonPost(base, 'draft', { draftId: 'a-cancel', order: 4, hold: true, page: PAGE_HOME, selector: '#hero', comment: '不想要了', session: A })
check(p4a.ok && p4a.order === 4 && p4a.shown === false, 'a draft waiting for its chip floats the next candidate number', JSON.stringify(p4a))
const p4drop = await jsonPost(base, 'draft', { draftId: 'a-cancel', remove: true, session: A })
check(p4drop.ok, 'a draft that never reached the composer can be withdrawn', JSON.stringify(p4drop))
const p4b = await jsonPost(base, 'draft', { draftId: 'a-retry', order: 4, hold: true, page: PAGE_HOME, selector: '#hero', comment: '再点一次', session: A })
check(p4b.ok && p4b.order === 4 && p4b.batch === d1.batch, 'cancelling an unconfirmed draft frees its candidate number for the next pick', JSON.stringify(p4b))
const p4retryDrop = await jsonPost(base, 'draft', { draftId: 'a-retry', remove: true, session: A })
check(p4retryDrop.ok, 'the retry withdrawn leaves the round as it was', JSON.stringify(p4retryDrop))
listed = await getItems(base)
check(listed.orders[d1.batch] === 3, 'neither candidate ever spent a number', JSON.stringify(listed.orders))

// A whole-page / region pick arriving on the older collect route joins the same sequence.
const collected = await jsonPost(base, 'collect', {
  order: 1, scope: 'page', page: PAGE_HOME, pageTitle: '首页', selector: '', tag: '',
  text: '整个首页', comment: '首屏留白再多一些', session: A,
})
check(collected.ok && collected.order === 4 && collected.batch === d1.batch, 'a whole-page mark joins the round at the next number', JSON.stringify(collected))

// --- what the model reads ----------------------------------------------------------------
const roundRows = JSON.parse((await details.execute({})).text)
check(roundRows.length === 4 && roundRows.map((row) => row.order).join(',') === '1,2,3,4', 'details returns the whole round in chip order', JSON.stringify(roundRows.map((row) => row.order)))
check(roundRows[0].page === PAGE_HOME && roundRows[1].page === PAGE_PRICE && roundRows[2].page === PAGE_HOME, 'each row names the page its chip came from', JSON.stringify(roundRows.map((row) => row.page)))
check(roundRows[1].requirement.includes('字再大一点') && roundRows[1].pageTitle === '价格', 'the model sees the edited ask and the page title', JSON.stringify(roundRows[1]))
const oneRow = JSON.parse((await details.execute({ order: 2 })).text)
check(oneRow.length === 1 && oneRow[0].ref === 'draft-b-price' && oneRow[0].page === PAGE_PRICE, 'details by order on a cross-page round finds the right page', JSON.stringify(oneRow))

// --- live checks travel to the page that owns the chip -----------------------------------
const pollJobs = async (since, wanted) => {
  for (let i = 0; i < 50; i += 1) {
    const data = await (await fetch(`${base}/element-ref/jobs?since=${since}`)).json()
    const found = data.jobs.find(wanted)
    if (found) return found
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  return null
}
let jobSince = 0
const verifyRun = verify.execute({ order: 2 })
const verifyJob = await pollJobs(jobSince, (job) => job.type === 'inspect' && job.page === PAGE_PRICE)
check(!!verifyJob, 'verify by order sends its job to the price page', JSON.stringify(verifyJob && { page: verifyJob.page, selector: verifyJob.selector }))
check(verifyJob && verifyJob.selector === '#plan-pro .cta' && verifyJob.expect.styles['background-color'] === '#1890ff' && verifyJob.expect.text === '立即开通', 'the job checks the picked element and the declared CSS on that page', JSON.stringify(verifyJob && { selector: verifyJob.selector, expect: verifyJob.expect }))
if (verifyJob) {
  jobSince = verifyJob.id
  await jsonPost(base, 'job-result', { id: verifyJob.id, ok: true, page: PAGE_PRICE })
}
const verifyAnswer = JSON.parse((await verifyRun).text)
check(verifyAnswer.ok === true && verifyAnswer.page === PAGE_PRICE && verifyAnswer.id === undefined, 'the answer comes back without leaking the job id', JSON.stringify(verifyAnswer))

const resolveHome = getItems(base).then(() => resolve.execute({ ref: d1.ref }))
const resolveJob = await pollJobs(jobSince, (job) => job.type === 'inspect' && job.page === PAGE_HOME && job.selector === '#hero h1')
check(!!resolveJob, 'resolve by ref opens the home page selector on the home page', JSON.stringify(resolveJob && { page: resolveJob.page, selector: resolveJob.selector }))
if (resolveJob) {
  jobSince = resolveJob.id
  await jsonPost(base, 'job-result', { id: resolveJob.id, ok: true, matches: 1 })
}
const resolveAnswer = JSON.parse((await resolveHome).text)
check(resolveAnswer.ok === true && resolveAnswer.matches === 1, 'resolve returns the page answer', JSON.stringify(resolveAnswer))

const explicitRun = verify.execute({ selector: '.anything', text: 'x' })
const explicitJob = await pollJobs(jobSince, (job) => job.type === 'inspect' && job.selector === '.anything')
check(!!explicitJob && explicitJob.page === '', 'an explicit selector without an order still asks the visible page', JSON.stringify(explicitJob && { page: explicitJob.page }))
if (explicitJob) {
  jobSince = explicitJob.id
  await jsonPost(base, 'job-result', { id: explicitJob.id, ok: true })
}
await explicitRun

// --- another conversation has its own round -------------------------------------------------
const b1 = await jsonPost(base, 'draft', { draftId: 'b-only', order: 1, hold: true, page: PAGE_DOCS, pageTitle: '文档', selector: '#intro', comment: '文档开头改一下', session: B })
check(b1.order === 1 && b1.batch !== d1.batch && b1.shown === false, 'a different conversation starts its own round with candidate number 1', JSON.stringify(b1))
const b1shown = await jsonPost(base, 'chip', { draftId: 'b-only' })
check(b1shown.ok && b1shown.order === 1 && b1shown.batch === b1.batch, 'its first chip takes number 1 of that round', JSON.stringify(b1shown))

// --- sending closes the round only when its last chip is spent -----------------------------
const c1 = await jsonPost(base, 'consume', { refs: [d1.ref, 'draft-b-price'] })
listed = await getItems(base)
check(c1.ok && listed.openBatches[A] === d1.batch && listed.orders[d1.batch] === 4, 'sending some chips keeps the round open for the rest', JSON.stringify({ c1, order: listed.orders[d1.batch], open: listed.openBatches[A] }))
check(listed.items.filter((row) => row.ref === 'draft-a-card' && row.spent !== true).length === 1, 'unsent chips stay available for the composer')
const l2 = listed.items.find((row) => row.ref === 'draft-b-price')
check(l2 && l2.spent === true && l2.order === 2, 'sending turns the draft into a spent row with its number intact', JSON.stringify(l2 && { spent: l2.spent, order: l2.order, round: l2.spentRound }))

const c2 = await jsonPost(base, 'consume', { refs: [d3.ref, collected.ref] })
listed = await getItems(base)
check(c2.ok && !(A in listed.openBatches) && !(d1.batch in listed.orders), 'spending the last chip closes the round', JSON.stringify({ open: listed.openBatches, orders: listed.orders }))
check(listed.openBatches[B] === b1.batch, 'closing one conversation leaves the other conversation open')
const afterSend = JSON.parse((await details.execute({})).text)
check(afterSend.length === 4 && afterSend.every((row) => row.page && row.order >= 1 && row.order <= 4), 'after sending, the model reads the batch the user just sent', JSON.stringify(afterSend.map((row) => row.order)))
await new Promise((resolve) => setTimeout(resolve, 5))
const a2 = await jsonPost(base, 'draft', { draftId: 'a-next', order: 1, hold: true, page: PAGE_HOME, selector: '#footer', comment: '新的改动', session: A })
check(a2.order === 1 && a2.batch !== d1.batch && a2.shown === false, 'the next round starts again at candidate 1 with a fresh batch', JSON.stringify(a2))
const afterNewRound = JSON.parse((await details.execute({})).text)
check(afterNewRound.length === 1 && afterNewRound[0].requirement === '新的改动', 'details now follows the open round, not the sent one', JSON.stringify(afterNewRound.map((row) => row.requirement)))

// --- clearing is scoped to one conversation ------------------------------------------------
await jsonPost(base, 'clear', { session: A })
listed = await getItems(base)
check(!listed.items.some((row) => row.session === A && row.spent !== true), 'clearing one conversation removes only its unsent chips', JSON.stringify(listed.items.map((row) => [row.ref, row.session, row.spent])))
check(listed.items.some((row) => row.ref === 'draft-b-price' && row.spent === true), 'clearing unsent chips keeps what was already sent readable to the model')
check(listed.items.some((row) => row.session === B && row.spent !== true) && listed.openBatches[B] === b1.batch, 'clearing one conversation leaves the other one picking', JSON.stringify({ open: listed.openBatches }))
const clearedCommands = await (await fetch(`${base}/element-ref/commands?since=0`)).json()
const cancelCommands = clearedCommands.commands.filter((entry) => entry.type === 'cancel')
check(cancelCommands.length === 1 && cancelCommands[0].session === A, 'clearing tells only the page of that conversation to put its pins away', JSON.stringify(cancelCommands))

// --- a second send in another conversation with the same millisecond isn't confused --------
await new Promise((resolve) => setTimeout(resolve, 5))
const c3 = await jsonPost(base, 'consume', { refs: [b1.ref] })
listed = await getItems(base)
check(c3.ok && !(B in listed.openBatches), 'sending the only chip of the other conversation closes that round')
const closedB = JSON.parse((await details.execute({})).text)
check(closedB.length === 1 && closedB[0].session === undefined && closedB[0].requirement === '文档开头改一下', 'the latest sent batch is the one the model reads', JSON.stringify(closedB.map((row) => row.requirement)))

// --- remember across a restart: an open round plus the sent rows ---------------------------
const c4 = await jsonPost(base, 'draft', { draftId: 'c-open-1', order: 1, hold: true, page: PAGE_DOCS, pageTitle: '文档', selector: '#guide', comment: '还没发的一条', session: 'session-c' })
check(c4.order === 1 && c4.batch && c4.shown === false, 'a third conversation opens a fresh round before the restart', JSON.stringify(c4))
const beforeRestart = await getItems(base)
check(existsSync(DATA_FILE), 'the ledger is written to disk as picks happen')
const savedRaw = JSON.parse(readFileSync(DATA_FILE, 'utf8'))
check(savedRaw && Array.isArray(savedRaw.items) && Array.isArray(savedRaw.drafts) && savedRaw.openBatches && savedRaw.orders, 'the saved file carries rows, rounds and counters', JSON.stringify(savedRaw && Object.keys(savedRaw)))
m.close()
await new Promise((resolve) => setTimeout(resolve, 20))
delete globalThis[Symbol.for('dsh-element-ref.store.v1')]
const restarted = await import(`../lib/index.js?restart=${Date.now()}`)
const m2 = await mount(restarted)
base = m2.base
const afterRestart = await getItems(base)
check(
  afterRestart.items.length === beforeRestart.items.length
    && beforeRestart.items.every((row) => afterRestart.items.some((again) => again.ref === row.ref && again.order === row.order))
    && afterRestart.items.some((row) => row.ref === 'draft-c-open-1'),
  'after a restart the pending chips are all back',
  JSON.stringify({ before: beforeRestart.items.length, after: afterRestart.items.map((row) => row.ref) }),
)
check(afterRestart.openBatches['session-c'] === c4.batch && !afterRestart.orders[c4.batch], 'after a restart the open round is remembered, its counter still untouched by the unconfirmed draft', JSON.stringify({ open: afterRestart.openBatches, orders: afterRestart.orders }))
check(afterRestart.items.some((row) => row.ref === 'draft-b-price' && row.spent === true && row.spentRound > 0), 'spent rows survive a restart so the model can still read them')
const cFirst = await jsonPost(base, 'chip', { draftId: 'c-open-1' })
check(cFirst.ok && cFirst.order === 1 && cFirst.batch === c4.batch, 'the restored draft still takes number 1 once its chip appears', JSON.stringify(cFirst))
const cNext = await jsonPost(base, 'draft', { draftId: 'c-open-2', order: 1, hold: true, page: PAGE_DOCS, selector: '#guide h2', comment: '接着上一条', session: 'session-c' })
check(cNext.order === 2 && cNext.batch === c4.batch, 'a pick after the restart continues the remembered round at the next number', JSON.stringify(cNext))
const cNextShown = await jsonPost(base, 'chip', { draftId: 'c-open-2' })
check(cNextShown.ok && cNextShown.order === 2 && cNextShown.batch === c4.batch, 'its chip takes the next number and completes the restored round', JSON.stringify(cNextShown))
const restartedDetails = m2.tools.get('element_ref_details')
const restoredRows = JSON.parse((await restartedDetails.execute({})).text)
check(restoredRows.length === 2 && restoredRows.map((row) => row.order).join(',') === '1,2', 'the model reads the restored round in order', JSON.stringify(restoredRows.map((row) => row.order)))
const cAfterConsume = await jsonPost(base, 'consume', { refs: ['draft-c-open-1', 'draft-c-open-2'] })
const finalItems = await getItems(base)
check(cAfterConsume.ok && !('session-c' in finalItems.openBatches), 'the restored round still closes normally when sent')
const closedAfterRestart = JSON.parse((await restartedDetails.execute({})).text)
check(
  closedAfterRestart.length === 2
    && closedAfterRestart.map((row) => row.order).join(',') === '1,2'
    && closedAfterRestart.map((row) => row.requirement).join('|') === '还没发的一条|接着上一条',
  'after the restart, sending still hands the batch to the model',
  JSON.stringify(closedAfterRestart.map((row) => [row.order, row.requirement])),
)
// --- 热更新只换了宿主这一半：没带 hold 的旧页面照老规矩落库即定号 ---------------------------
const legacy = await jsonPost(base, 'draft', {
  draftId: 'legacy-1', order: 1, page: PAGE_DOCS, pageTitle: '文档', selector: '#guide p', tag: 'p',
  text: '旧页面', comment: '旧页面发的标注', session: 'session-legacy',
})
check(legacy.ok && legacy.order === 1 && legacy.shown === true && legacy.batch, 'a draft from a page that never sends hold still gets its number right away', JSON.stringify(legacy))
listed = await getItems(base)
check(listed.orders[legacy.batch] === 1 && listed.openBatches['session-legacy'] === legacy.batch, 'the old page occupies the number as before', JSON.stringify({ orders: listed.orders, open: listed.openBatches }))
const legacyEdit = await jsonPost(base, 'draft', {
  draftId: 'legacy-1', order: 1, page: PAGE_DOCS, pageTitle: '文档', selector: '#guide p', tag: 'p',
  text: '旧页面', comment: '旧页面又改了一句', session: 'session-legacy',
})
check(legacyEdit.order === 1 && legacyEdit.shown === true && legacyEdit.batch === legacy.batch, 'editing on the old page keeps its number', JSON.stringify(legacyEdit))
const mixed = await jsonPost(base, 'draft', {
  draftId: 'new-page-1', order: 2, hold: true, page: PAGE_DOCS, selector: '#guide h2', comment: '新页面接着写', session: 'session-legacy',
})
check(mixed.order === 2 && mixed.shown === false && mixed.batch === legacy.batch, 'a refreshed page continues the old page round at the next number', JSON.stringify(mixed))
const mixedShown = await jsonPost(base, 'chip', { draftId: 'new-page-1' })
const afterMixed = await getItems(base)
check(mixedShown.ok && mixedShown.order === 2 && afterMixed.orders[legacy.batch] === 2, 'its chip takes that number only once it appears', JSON.stringify({ mixedShown, orders: afterMixed.orders }))

m2.close()

try { rmSync(DATA_FILE, { force: true }) } catch { /* best effort */ }

process.stdout.write(failures === 0 ? '\nmulti-page round: all checks passed\n' : `\nmulti-page round: ${failures} check(s) failed\n`)
process.exit(failures === 0 ? 0 : 1)
