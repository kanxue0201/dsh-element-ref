/**
 * Annotation picker smoke test.
 *
 * The picker runs inside the page under development, so there is no DOM library here: this file
 * builds the smallest DOM that the script actually touches (elements with style, attributes,
 * children, listeners, one shadow root) and drives a full annotation: pick → comment → style
 * panel → save → send → Esc.
 */
import { readFile } from 'node:fs/promises'

let failures = 0
function check(ok, label, detail) {
  if (ok) {
    process.stdout.write(`  ok   ${label}\n`)
    return
  }
  failures += 1
  process.stdout.write(`  FAIL ${label}${detail === undefined ? '' : ` - ${detail}`}\n`)
}

function makeStyle() {
  const store = {}
  const api = {
    setProperty(name, value) {
      store[name] = String(value)
    },
    removeProperty(name) {
      delete store[name]
    },
    getPropertyValue(name) {
      return store[name] === undefined ? '' : String(store[name])
    },
    _store: store,
  }
  return new Proxy(api, {
    get(target, prop) {
      if (prop in target) return target[prop]
      return store[prop] === undefined ? '' : store[prop]
    },
    set(target, prop, value) {
      store[prop] = value
      return true
    },
  })
}

function makeNode(tagName) {
  const node = {
    nodeType: 1,
    tagName: String(tagName || 'div').toUpperCase(),
    id: '',
    className: '',
    // fake DOM 的 classList 是个数组；openMenu/overlayHidden 会调 add/remove，这里补最小实现。
    classList: Object.assign([], {
      add(name) { if (!this.includes(name)) this.push(name) },
      remove(name) { const index = this.indexOf(name); if (index !== -1) this.splice(index, 1) },
      contains(name) { return this.includes(name) },
    }),
    children: [],
    attributes: {},
    listeners: {},
    style: makeStyle(),
    value: '',
    textContent: '',
    innerText: '',
    title: '',
    placeholder: '',
    disabled: false,
    type: '',
    isConnected: true,
    appendChild(child) {
      child.parentNode = node
      node.children.push(child)
      return child
    },
    removeChild(child) {
      const index = node.children.indexOf(child)
      if (index !== -1) node.children.splice(index, 1)
      child.parentNode = null
      child.isConnected = false
      return child
    },
    setAttribute(name, value) {
      if (name === 'style') {
        // A real element turns the style attribute into its inline CSS: keep the fake in step.
        const store = node.style._store
        for (const key of Object.keys(store)) delete store[key]
        for (const part of String(value).split(';')) {
          const index = part.indexOf(':')
          if (index > 0) store[part.slice(0, index).trim()] = part.slice(index + 1).trim()
        }
        node.attributes.style = String(value)
        return
      }
      node.attributes[name] = String(value)
    },
    getAttribute(name) {
      if (name === 'style') {
        return Object.entries(node.style._store)
          .map(([key, value]) => `${key}: ${value}`)
          .join('; ')
      }
      return Object.prototype.hasOwnProperty.call(node.attributes, name) ? node.attributes[name] : null
    },
    removeAttribute(name) {
      if (name === 'style') {
        const store = node.style._store
        for (const key of Object.keys(store)) delete store[key]
      }
      delete node.attributes[name]
    },
    hasAttribute(name) {
      return Object.prototype.hasOwnProperty.call(node.attributes, name)
    },
    addEventListener(type, handler) {
      node.listeners[type] = node.listeners[type] || []
      node.listeners[type].push(handler)
    },
    dispatchEvent(event) {
      const payload = { type: (event && event.type) || '', target: node, bubbles: true,
        preventDefault() {}, stopPropagation() {} }
      const list = node.listeners[payload.type] || []
      for (const handler of list) handler(payload)
      return true
    },
    removeEventListener(type, handler) {
      const list = node.listeners[type] || []
      const index = list.indexOf(handler)
      if (index !== -1) list.splice(index, 1)
    },
    getBoundingClientRect() {
      return node._rect || { left: 40, top: 60, right: 240, bottom: 100, width: 200, height: 40, x: 40, y: 60 }
    },
    attachShadow() {
      const shadow = makeNode('shadow-root')
      node.shadowRoot = shadow
      return shadow
    },
    querySelectorAll() {
      return []
    },
    querySelector() {
      return null
    },
    focus() {},
    setSelectionRange() {},
    click() {
      const event = { preventDefault() {}, stopPropagation() {} }
      for (const handler of node.listeners.click || []) handler(event)
    },
  }
  Object.defineProperty(node, 'firstChild', { get: () => node.children[0] || null })
  Object.defineProperty(node, 'parentElement', { get: () => node.parentNode || null })
  Object.defineProperty(node, 'outerHTML', {
    get: () => `<${node.tagName.toLowerCase()}>${node.textContent}</${node.tagName.toLowerCase()}>`,
  })
  return node
}
/** A text node: only nodeValue/parentNode matter to the picker. */
function makeText(value) {
  const node = {
    nodeType: 3,
    nodeValue: String(value),
    data: String(value),
    parentNode: null,
    isConnected: true,
  }
  Object.defineProperty(node, 'textContent', { get: () => node.nodeValue })
  Object.defineProperty(node, 'parentElement', { get: () => node.parentNode || null })
  return node
}

const html = makeNode('html')
const body = makeNode('body')
html.appendChild(body)
const documentNode = makeNode('document')
documentNode.documentElement = html
documentNode.body = body
documentNode.title = 'Elia — 个人作品集'
documentNode.createElement = (tag) => makeNode(tag)
documentNode.createElementNS = (namespace, tag) => makeNode(tag)
documentNode.querySelectorAll = () => []
documentNode.querySelector = () => null
documentNode.elementFromPoint = () => null
// Text pins ask the browser which text node sits under the pointer; the test sets it per click.
let caretHit = null
documentNode.caretRangeFromPoint = () => (caretHit ? { startContainer: caretHit.node, startOffset: caretHit.offset } : null)
const fakeRanges = []
documentNode.createRange = () => {
  const range = { startContainer: null, startOffset: 0, endContainer: null, endOffset: 0 }
  range.setStart = (node, offset) => { range.startContainer = node; range.startOffset = offset }
  range.setEnd = (node, offset) => { range.endContainer = node; range.endOffset = offset }
  fakeRanges.push(range)
  return range
}
documentNode.createTreeWalker = (root, whatToShow) => {
  const textNodes = []
  const visit = (node) => {
    for (const child of node.children || []) {
      if (child.nodeType === 3 && (whatToShow & 4)) textNodes.push(child)
      if (child.nodeType === 1) visit(child)
    }
  }
  visit(root)
  let index = -1
  return { nextNode: () => textNodes[index += 1] || null }
}
// The picker keeps its declarations in a runtime <style>; the harness only needs a box
// that remembers textContent so assertions can read the generated rule text.
const ruleNodes = new Map()
documentNode.head = makeNode('head')
html.appendChild(documentNode.head)
documentNode.getElementById = (id) => {
  const node = ruleNodes.get(id)
  return node && node.isConnected !== false ? node : null
}
const createElementBase = documentNode.createElement
documentNode.createElement = (tag) => {
  const node = createElementBase(tag)
  if (String(tag).toLowerCase() === 'style') {
    node.textContent = ''
    node._id = ''
    Object.defineProperty(node, 'id', {
      get() { return node._id },
      set(value) { node._id = value; ruleNodes.set(value, node) },
    })
    const setAttributeBase = node.setAttribute
    node.setAttribute = (name, value) => {
      setAttributeBase(name, value)
      if (name === 'id') { node._id = value; ruleNodes.set(value, node) }
    }
  }
  return node
}

// Everything the panel writes now lands in the runtime stylesheet, so read that.
const cssText = () => String((documentNode.getElementById('element-ref-rules') || {}).textContent || '')

const windowListeners = {}
// CSS Custom Highlight API: the picker paints word pins through it instead of <mark> nodes.
const fakeHighlights = new Map()
class FakeHighlight {
  constructor() { this.ranges = [] }
  add(range) { this.ranges.push(range) }
}
const fakeWindow = {
  innerWidth: 1440,
  innerHeight: 900,
  Highlight: FakeHighlight,
  CSS: { escape: (value) => String(value), highlights: fakeHighlights },
  addEventListener(type, handler) {
    windowListeners[type] = windowListeners[type] || []
    windowListeners[type].push(handler)
  },
  removeEventListener(type, handler) {
    const list = windowListeners[type] || []
    const index = list.indexOf(handler)
    if (index !== -1) list.splice(index, 1)
  },
}
// Text highlights live on the document's own window: the top document's is this one.
documentNode.defaultView = fakeWindow

const COMPUTED = {
  color: 'rgb(17, 24, 39)',
  'background-color': 'rgba(0, 0, 0, 0)',
  opacity: '1',
  'font-family': 'system-ui',
  'font-size': '16px',
  'font-weight': '400',
  'border-radius': '0px',
  'border-top-color': 'rgb(0, 0, 0)',
  'border-top-width': '0px',
  width: '400px',
  height: '60px',
  padding: '0px',
  margin: '0px',
  display: 'block',
}

function dashOf(name) {
  return String(name).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function getComputedStyle() {
  return new Proxy(COMPUTED, {
    get(target, prop) {
      if (prop === 'getPropertyValue') return (name) => target[name] ?? target[dashOf(name)] ?? ''
      if (typeof prop === 'string' && prop in target) return target[prop]
      return target[dashOf(prop)] ?? ''
    },
  })
}

fakeWindow.getComputedStyle = getComputedStyle

const posts = []
const drafts = []
/**
 * 假宿主的账本：和真宿主一样按「确认制」记数——草稿落库只是候选号（同批共用
 * orders[batch] + 1），向 /chip 确认 chip 已经在输入框里出现后才占号，并把同批其他
 * 还没露面的草稿顺延到下一个候选号。
 */
const hostOrders = {}
const hostDrafts = []
const HOST_BATCH = 'rb-local'
// 置真时草稿只落库、不自动确认，用来观察宿主回复之前的本地预排号。
let holdHostConfirm = false

/**
 * Plays the host renderer: drains the page outbox over executeJavaScript and posts for it.
 * That is how the real bundle talks to DSH when the site is on another origin.
 */
function pump() {
  const api = fakeWindow.__DSH_ELEMENT_REF__
  if (!api || typeof api.drain !== 'function') return
  const entries = JSON.parse(api.drain() || '[]')
  for (const entry of entries) {
    if (entry.kind === 'draft') {
      drafts.push(entry.body)
      // 扮演右栏 + 宿主：草稿落库只是候选号；chip 已在输入框出现（在这里由 pump 代替真实输入框），
      // 于是向宿主确认拿正式号，再把 order 指令发回页面——和真实链路一样，页面只在确认后推进。
      const body = entry.body && typeof entry.body === 'object' ? entry.body : {}
      if (body.remove) {
        const index = hostDrafts.findIndex((row) => row.draftId === body.draftId)
        if (index >= 0) hostDrafts.splice(index, 1)
      } else if (body.draftId) {
        const previous = hostDrafts.find((row) => row.draftId === body.draftId)
        const confirmed = previous ? previous.shown !== false : false
        const row = previous || { draftId: body.draftId, ref: 'draft-' + body.draftId }
        row.order = confirmed && previous.order > 0 ? previous.order : (hostOrders[HOST_BATCH] || 0) + 1
        row.shown = confirmed
        if (!previous) hostDrafts.push(row)
        if (!confirmed && !holdHostConfirm) confirmInHost(api, row)
      }
    } else if (entry.kind === 'collect') posts.push(entry.body)
  }
}
/** 假宿主确认一条草稿：领走下一个正式号，同批还没露面的草稿顺延到新的候选号。 */
function confirmInHost(api, row) {
  row.order = (hostOrders[HOST_BATCH] || 0) + 1
  row.shown = true
  hostOrders[HOST_BATCH] = row.order
  const slot = row.order + 1
  const commands = [{ type: 'order', draftId: row.draftId, ref: row.ref, order: row.order }]
  for (const entry of hostDrafts) {
    if (entry === row || entry.shown !== false) continue
    entry.order = slot
    commands.push({ type: 'order', draftId: entry.draftId, ref: entry.ref, order: slot, provisional: true })
  }
  if (api && typeof api.applyCommands === 'function') api.applyCommands(JSON.stringify(commands))
}
async function fakeFetch(url, options = {}) {
  const href = String(url)
  if (href.includes('/draft')) {
    const body = JSON.parse(options.body)
    drafts.push(body)
    if (body.remove) {
      const index = hostDrafts.findIndex((row) => row.draftId === body.draftId)
      if (index >= 0) hostDrafts.splice(index, 1)
      return { ok: true, status: 200, json: async () => ({ ok: true }) }
    }
    const previous = hostDrafts.find((row) => row.draftId === body.draftId)
    const confirmed = previous ? previous.shown !== false : false
    const order = confirmed && previous.order > 0 ? previous.order : (hostOrders[HOST_BATCH] || 0) + 1
    const row = previous || { draftId: body.draftId, ref: 'draft-' + body.draftId }
    row.order = order
    row.shown = confirmed
    if (!previous) hostDrafts.push(row)
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, ref: row.ref, order, batch: HOST_BATCH, session: 's', shown: confirmed }),
    }
  }
  if (href.includes('/chip')) {
    const body = JSON.parse(options.body)
    const row = hostDrafts.find((entry) => entry.draftId === body.draftId)
    if (!row) return { ok: false, status: 404, json: async () => ({ ok: false, error: 'unknown draft' }) }
    if (row.shown === false) {
      row.order = (hostOrders[HOST_BATCH] || 0) + 1
      row.shown = true
      hostOrders[HOST_BATCH] = row.order
      const slot = row.order + 1
      for (const entry of hostDrafts) if (entry !== row && entry.shown === false) entry.order = slot
    }
    const pending = hostDrafts
      .filter((entry) => entry !== row && entry.shown === false)
      .map((entry) => ({ draftId: entry.draftId, ref: entry.ref, order: entry.order }))
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, ref: row.ref, order: row.order, batch: HOST_BATCH, session: 's', shown: true, pending }),
    }
  }
  if (href.includes('/collect')) {
    posts.push(JSON.parse(options.body))
    hostOrders[HOST_BATCH] = (hostOrders[HOST_BATCH] || 0) + 1
    return { ok: true, status: 200, json: async () => ({ ok: true, ref: 'el-' + posts.length, order: hostOrders[HOST_BATCH] }) }
  }
  return { ok: true, status: 200, json: async () => ({ ok: true }) }
}

const timers = []
const intervals = []

const flushTimers = () => {
  while (timers.length > 0) {
    const fn = timers.shift()
    try { fn() } catch (error) { console.log('TIMER-THROW', error && error.stack) }
  }
}
/** Let the fake host's replies land: debounced posts go out, then the promise callbacks run. */
const settle = async () => {
  flushTimers()
  pump()
  for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 0))
  flushTimers()
  pump()
}
const source = await readFile(new URL('../lib/picker.js', import.meta.url), 'utf8')
// The picker only installs when the injector put its one-shot marker in front of the source.
fakeWindow.__DSH_ELEMENT_REF_GO__ = true

const run = new Function(
  'window', 'document', 'fetch', 'getComputedStyle', 'setInterval', 'clearInterval', 'setTimeout', 'location', 'console',
  source,
)
const boot = () => {
  // 每次 boot 都是假宿主的一轮新账：计数器从这次恢复出来的最高号起步（真实的宿主账本本来就是这样）。
  hostDrafts.length = 0
  holdHostConfirm = false
  const bootRows = fakeWindow.__DSH_ELEMENT_REF_BOOT__ && Array.isArray(fakeWindow.__DSH_ELEMENT_REF_BOOT__.rows)
    ? fakeWindow.__DSH_ELEMENT_REF_BOOT__.rows
    : []
  hostOrders[HOST_BATCH] = bootRows.reduce((max, row) => Math.max(max, Number(row && row.order) || 0), 0)
  fakeWindow.__DSH_ELEMENT_REF_GO__ = true
  run(
    fakeWindow,
    documentNode,
    fakeFetch,
    getComputedStyle,
    (fn) => { intervals.push(fn); return intervals.length },
    () => {},
    // Debounced work (the 300ms draft flush) has to wait for flushTimers(): a real timer would
    // race the assertions and post rows after the test already looked at them.
    (fn) => { timers.push(fn); return timers.length },
    { href: 'http://127.0.0.1:3210/' },
    { log() {} },
  )
}

boot()

check(!!fakeWindow.__DSH_ELEMENT_REF__, 'picker installs its handle')
check(typeof fakeWindow.__DSH_ELEMENT_REF__.destroy === 'function', 'handle exposes destroy')

const host = html.children.find((child) => child.getAttribute('data-dsh-element-ref') !== null)
check(!!host && !!host.shadowRoot, 'picker mounts a shadow host')
const shadow = host.shadowRoot
function walk(node, out = []) {
  out.push(node)
  for (const child of node.children || []) walk(child, out)
  if (node.shadowRoot) walk(node.shadowRoot, out)
  return out
}
const nodes = () => walk(shadow)
const byClass = (name) => nodes().filter((node) => String(node.className || '').split(/\s+/).includes(name))
const byText = (text) => nodes().filter((node) => node.textContent === text)
const fire = (node, type, event = {}) => {
  for (const handler of node.listeners[type] || []) {
    handler({ preventDefault() {}, stopPropagation() {}, ...event })
  }
}
const pageClick = (target, point = {}) => {
  const clientX = Number.isFinite(point.x) ? point.x : 240
  const clientY = Number.isFinite(point.y) ? point.y : 160
  for (const handler of windowListeners.click || []) {
    handler({ target, shiftKey: point.shiftKey === true, metaKey: point.metaKey === true, ctrlKey: point.ctrlKey === true, clientX, clientY, detail: point.detail || 0, composedPath: () => [], preventDefault() {}, stopPropagation() {} })
  }
}
const pageDblClick = (target, caret) => {
  caretHit = caret
  for (const handler of windowListeners.dblclick || []) {
    handler({ target, clientX: 240, clientY: 160, composedPath: () => [], preventDefault() {}, stopPropagation() {} })
  }
  caretHit = null
}

// --- pick a first element -----------------------------------------------------------
const root = makeNode('body')
const paragraph = makeNode('p')
paragraph.textContent = '软件工程本科在读。做过一个已经跑在本地的小工具。'
paragraph._rect = { left: 300, top: 200, right: 700, bottom: 260, width: 400, height: 60, x: 300, y: 200 }
root.appendChild(paragraph)
pageClick(paragraph)

const markers = () => byClass('mark')
check(markers().length === 1, 'clicking an element pins it', String(markers().length))
check(markers()[0] && markers()[0].textContent === '1', 'the pin carries its order')
const bubble = () => byClass('pill')[0]
check(bubble() && bubble().style.display === 'flex', 'the comment pill opens under the pin')
check(byText('正在批注 · 1').length === 1, 'the floating bar appears and counts the first annotation')

// --- a pin waits for the ✓: nothing reaches the composer before then ---------------------
flushTimers()
pump()
check(drafts.length === 0, 'a fresh pin waits for the confirm', JSON.stringify(drafts.map((d) => d.draftId)))

// --- an untouched pin follows the next click ----------------------------------------
const heading = makeNode('h1')
heading.textContent = 'Elia'
heading._rect = { left: 300, top: 100, right: 520, bottom: 170, width: 220, height: 70, x: 300, y: 100 }
root.appendChild(heading)
const pinTop = () => Math.round(parseFloat(markers()[0].style.top))
pageClick(heading)
check(markers().length === 1, 'an untouched pin does not stack a second one', String(markers().length))
check(pinTop() === 89, 'the untouched pin moves onto the new element', String(pinTop()))
pageClick(paragraph)
check(pinTop() === 189, 'and follows the click back', String(pinTop()))

const commentInput = byClass('cinput')[0]
check(!!commentInput, 'the pill has a comment field')
commentInput.value = '这几行字再大一点'
fire(commentInput, 'input', { target: commentInput })
flushTimers()
pump()
const lastDraft = drafts[drafts.length - 1]
check(drafts.length === 0, 'typing a comment does not list it before saving', JSON.stringify(drafts.map((d) => d.draftId)))
pageClick(heading)
check(markers().length === 1, 'a written comment waits for the confirm', String(markers().length))
check(bubble().style.display === 'flex', 'the open comment stays open while it waits')
const okButton = byClass('ok')[0]
check(okButton && okButton.className.includes('ready'), 'the confirm button lights up when the comment has text')
fire(okButton, 'click')
check(bubble().style.display === 'none', 'confirming closes the pill')
flushTimers()
pump()
const savedDraft = drafts[drafts.length - 1]
check(
  savedDraft && savedDraft.comment === '这几行字再大一点',
  'saving publishes the annotation to the composer',
  JSON.stringify(drafts.map((d) => d.comment)),
)
check(savedDraft && savedDraft.selector && savedDraft.tag === 'p', 'the draft carries the element', JSON.stringify(savedDraft && savedDraft.selector))
check(savedDraft && savedDraft.hold === true, 'the draft asks a new host to hold its number until the chip is on screen', JSON.stringify(savedDraft && savedDraft.hold))

// 新规则：点选只拿候选号。✓ 之后草稿发给宿主，chip 出现在输入框、宿主确认并下发正式号，下一个号才前进。
await settle()

// --- once confirmed, the next element gets its own pin -------------------------------
pageClick(heading)
check(markers().length === 2, 'a second pick adds a second pin', String(markers().length))
check(markers()[1].textContent === '2', 'the second pin is numbered 2')
const okIdle = byClass('ok')[0]
check(okIdle.className.includes('ready'), 'an untouched pin can still be confirmed (empty comment is fine)')
fire(okIdle, 'click')
check(bubble().style.display === 'none', 'confirming with no comment publishes and closes the pill')
pageClick(heading)
commentInput.value = '标题再大一点'
fire(commentInput, 'input', { target: commentInput })
check(byClass('ok')[0].className.includes('ready'), 'the confirm stays available once this pin is written')
fire(byClass('ok')[0], 'click')
check(bubble().style.display === 'none', 'confirming the second pin clears the way')

// --- style panel: open on the first pin, change a colour, save ----------------------
pageClick(paragraph)
// The page's own opacity can be fractional: the panel must show it and undo must go back to
// it, not to a rounded integer (0.6 used to come back as 1).
COMPUTED.opacity = '0.6'
const tweak = byClass('iconBtn')[0]
check(!!tweak, 'the pill has the adjust button')
fire(tweak, 'click')
const panel = byClass('panel')[0]
check(panel && panel.style.display === 'flex', 'the adjust button opens the style panel')
const panelComment = byClass('pcomment')[0]
check(!!panelComment, 'the panel carries its own comment box')
check(panelComment.value === '这几行字再大一点', 'the panel comment mirrors the pill', String(panelComment.value))
panelComment.value = '这几行字再大一点，顺便换个颜色'
fire(panelComment, 'input', { target: panelComment })
check(commentInput.value === '这几行字再大一点，顺便换个颜色', 'editing in the panel writes back to the pill', String(commentInput.value))
// A textarea's scrollHeight never drops below its own current height, so the fit must reset
// the height before it measures — otherwise pasting a shorter text over a longer one leaves
// the box tall with a blank area underneath.
Object.defineProperty(panelComment, 'scrollHeight', {
  get: () => Math.max(36, parseInt(panelComment.style.height || '0', 10) || 0, Math.ceil(panelComment.value.length / 20) * 20 + 16),
})
panelComment.value = '长'.repeat(400)
const panelMaxBefore = parseInt(panel.style.maxHeight, 10) || 0
fire(panelComment, 'input', { target: panelComment })
check(parseInt(panelComment.style.height, 10) >= 150, 'a long comment grows the box', String(panelComment.style.height))
check((parseInt(panel.style.maxHeight, 10) || 0) > panelMaxBefore, 'the panel grows with the comment so the property rows keep their height', String(panel.style.maxHeight))
panelComment.value = '短'
fire(panelComment, 'input', { target: panelComment })
check(parseInt(panelComment.style.height, 10) === 36, 'a shorter comment shrinks the box back', String(panelComment.style.height))
check((parseInt(panel.style.maxHeight, 10) || 0) <= panelMaxBefore, 'the panel settles back once the comment is short again', String(panel.style.maxHeight))
// The slider glyph beside the panel comment is the way back to the bubble: it folds the panel
// and keeps what was typed.
const foldButton = byClass('pcicon')[0]
check(!!foldButton && foldButton.tagName === 'BUTTON', 'the slider glyph in the panel is a real button')
panelComment.value = '保留这句话'
fire(panelComment, 'input', { target: panelComment })
fire(foldButton, 'click', { bubbles: true })
check(bubble().style.display === 'flex' && panel.style.display === 'none', 'the slider button folds the panel back into the bubble')
check(commentInput.value === '保留这句话', 'folding the panel keeps the comment', String(commentInput.value))
fire(tweak, 'click')
check(panel.style.display === 'flex' && panelComment.value === '保留这句话', 'the panel reopens with the same comment', String(panelComment.value))
panelComment.value = '这几行字再大一点，顺便换个颜色'
fire(panelComment, 'input', { target: panelComment })
const rows = nodes().filter((node) => String(node.className || '').indexOf('row') === 0)
check(rows.length === 12, 'the panel lists every basic control', String(rows.length))
const labels = rows.map((row) => row.children[0].textContent)
for (const label of ['文本', '文本颜色', '背景', 'Opacity', '字体', '字号', '字重', '边框圆角', '边框颜色', '边框宽度', '宽度', '高度']) {
  check(labels.includes(label), `panel row: ${label}`)
}

// 字体一栏可以直接打字（自由写 font-family），箭头只给常用字体；不写「当前（…）」。
const fontRow = rows.find((row) => row.children[0].textContent === '字体')
const fontCtl = fontRow.children[1]
const fontInput = fontCtl.children[0]
const fontCaret = fontCtl.children[1]
check(fontInput.tagName === 'INPUT' && String(fontInput.className).includes('fontInp'), 'the font field is an editable input')
check(String(fontInput.value).indexOf('当前') === -1, 'the font field shows the value itself, without a 当前 label', String(fontInput.value))
check(fontInput.value === 'system-ui', 'the font field starts from the page value', String(fontInput.value))
fontInput.value = 'Georgia, "Times New Roman", serif'
fire(fontInput, 'input', { target: fontInput })
check(cssText().indexOf('font-family:Georgia, "Times New Roman", serif') !== -1, 'typing a font stack applies it to the page', cssText())
const fontUndo = fontCtl.children[fontCtl.children.length - 1]
check(fontUndo.style.display === 'flex', 'the font row grows its undo after a manual font', String(fontUndo.style.display))
fire(fontUndo, 'click')
check(cssText().indexOf('font-family') === -1 && fontInput.value === 'system-ui', 'undo puts the page font back', `${cssText()} / ${fontInput.value}`)
fire(fontCaret, 'click', { preventDefault() {}, stopPropagation() {} })
const fontMenu = byClass('menu')[0]
check(!!fontMenu, 'the caret opens the common-font list')
const fontItems = fontMenu ? fontMenu.children.filter((node) => String(node.className || '').indexOf('menu-item') === 0) : []
check(fontItems.length >= 5, 'the common-font list has entries', String(fontItems.length))
if (fontItems.length) fire(fontItems[2], 'click', { preventDefault() {}, stopPropagation() {} })
check(cssText().indexOf('font-family') !== -1 && fontInput.value.indexOf('PingFang') !== -1, 'picking from the list writes the font too', `${cssText()} / ${fontInput.value}`)
fire(fontCtl.children[fontCtl.children.length - 1], 'click')
check(cssText().indexOf('font-family') === -1 && fontInput.value === 'system-ui', 'undo after the list also returns to the page font', `${cssText()} / ${fontInput.value}`)

const colorRow = rows.find((row) => row.children[0].textContent === '文本颜色')
const colorInput = colorRow.children[1].children[0].children[1]
colorInput.value = '#ff0000'
fire(colorInput, 'input', { target: colorInput })
check(cssText().indexOf('color:#ff0000') !== -1, 'a panel edit previews on the page', cssText())

const radiusRow = rows.find((row) => row.children[0].textContent === '边框圆角')
const radiusInput = radiusRow.children[1].children[0].children[0]
radiusInput.value = '12'
fire(radiusInput, 'input', { target: radiusInput })
check(cssText().indexOf('border-radius:12px') !== -1, 'length edits get px', cssText())
// Undo: the row only grows a revert button after it changes, and pressing it puts the page's
// own value back instead of leaving a zero behind.
const radiusCtl = radiusRow.children[1]
const undoBtn = radiusCtl.children[radiusCtl.children.length - 1]
check(String(undoBtn.className) === 'undoBtn', 'each field ends with an undo button')
check(undoBtn.style.display === 'flex', 'undo shows up once the field changed', String(undoBtn.style.display))
fire(undoBtn, 'click')
check(paragraph.style._store['border-radius'] === undefined, 'undo puts the page value back', String(paragraph.style._store['border-radius']))
check(radiusInput.value === '0', 'undo restores the number too', radiusInput.value)
check(undoBtn.style.display === 'none', 'undo hides again after reverting', String(undoBtn.style.display))
// Opacity and colour used to keep their reset button hanging after a revert (the opacity
// closure threw on an `opts` it never received). The row must go clean, not just the page.
const opacityRow = rows.find((row) => row.children[0].textContent === 'Opacity')
const opacityCtl = opacityRow.children[1]
const opacityInput = opacityCtl.children[0]
const opacityUndo = opacityCtl.children[opacityCtl.children.length - 1]
opacityInput.value = '0.5'
fire(opacityInput, 'input', { target: opacityInput })
check(cssText().indexOf('opacity:0.5') !== -1, 'opacity edits preview on the page', cssText())
check(opacityUndo.style.display === 'flex', 'a changed opacity shows its undo', String(opacityUndo.style.display))
fire(opacityUndo, 'click')
check(cssText().indexOf('opacity') === -1, 'undoing opacity puts the page value back', cssText())
check(opacityInput.value === '0.6', 'undo restores the fractional page opacity, not a rounded integer', opacityInput.value)
check(opacityUndo.style.display === 'none', 'the opacity undo hides again', String(opacityUndo.style.display))
COMPUTED.opacity = '1'
const colorCtl = colorRow.children[1]
const colorUndo = colorCtl.children[colorCtl.children.length - 1]
check(String(colorUndo.className) === 'undoBtn' && colorUndo.style.display === 'flex', 'the colour row shows its undo', String(colorUndo.style.display))
fire(colorUndo, 'click')
check(cssText().indexOf('color:#ff0000') === -1, 'undoing a colour puts the page value back', cssText())
check(colorUndo.style.display === 'none', 'the colour undo hides again', String(colorUndo.style.display))
// Keep the colour adjustment around: a later check reads it back from the report.
colorInput.value = '#ff0000'
fire(colorInput, 'input', { target: colorInput })
// 内边距 / 外边距：四个框各带一个撤销，只在该边被改过时出现。
const padGroup = nodes().filter((node) => String(node.className || '').indexOf('sidesGroup') === 0)[0]
check(!!padGroup, 'the panel carries the padding group')
const padBody = padGroup.children[1]
const firstPair = padBody.children[0]
const padFields = firstPair.children[2]
const padBox = padFields.children[0]
const padUndo = padBox.children[padBox.children.length - 1]
check(String(padUndo.className) === 'undoBtn', 'each side box carries an undo button')
check(padUndo.style.display === 'none', 'an untouched side keeps it hidden', String(padUndo.style.display))
const padInput = padBox.children[0]
padInput.value = '24'
fire(padInput, 'input', { target: padInput })
check(cssText().indexOf('padding:24px 0px 0px 0px') !== -1, 'a side writes the shorthand', cssText())
check(padUndo.style.display === 'flex', 'a changed side shows its undo', String(padUndo.style.display))
fire(padUndo, 'click')
check(cssText().indexOf('padding:') === -1, 'undoing a side clears the shorthand', cssText())
check(padUndo.style.display === 'none', 'the side undo hides again', String(padUndo.style.display))

const steppers = byClass('stepCtl')
check(steppers.length >= 8, 'every number field carries its own arrows', String(steppers.length))
const stepUp = byClass('stepBtn')[0]
check(!!stepUp && String(stepUp.getAttribute('aria-label')).indexOf('增加') === 0, 'the arrows say what they do')
check(steppers.some((ctl) => String(ctl.parentNode.className).indexOf('numBox') !== -1), 'property fields get arrows too')
const sideCell = byClass('sideCell')[0]
const sideCtl = steppers.find((ctl) => ctl.parentNode === sideCell)
const sideInput = sideCell.children[0]
sideInput.value = '3'
fire(sideInput, 'input', { target: sideInput })
fire(sideCtl.children[1], 'click')
check(sideInput.value === '2', 'the down arrow steps the number', String(sideInput.value))
check(cssText().indexOf('padding:') !== -1, 'stepping writes the adjustment', cssText())
check(source.indexOf("'.stepBtn:hover{color:var(--dsh-accent)") !== -1, 'the arrows turn blue on hover')
check(source.indexOf('-webkit-inner-spin-button') !== -1, 'the native spinner stays off')
check(source.indexOf('function restorePreview') !== -1, 'folding the panel rolls the preview back')
check(source.indexOf('restorePreview(badge)') !== -1, 'the badge folds with a rollback')

const psave = byClass('psave')[0]
check(psave && psave.disabled === false, 'the panel ✓ is clickable once the annotation has content')
fire(psave, 'click')
check(panel.style.display === 'none', 'saving closes the panel')
check(bubble().style.display === 'none', 'saving is the confirmation: the pill closes too')
check(markers().length === 2, 'saving keeps both pins', String(markers().length))
check(markers().every((pin) => String(pin.className).indexOf('saved') === -1), 'pins never turn green', markers().map((pin) => pin.className).join(','))
check(String(markers()[0].tagName).toLowerCase() === 'div', 'pins are display-only, not buttons', String(markers()[0].tagName))
fire(markers()[0], 'click')
check(bubble().style.display === 'none', 'clicking a pin does nothing')

// --- every annotation is reported to the sidebar, newest state per pin ---------------
flushTimers()
pump()
const latestDrafts = new Map()
for (const d of drafts) {
  if (d.remove) latestDrafts.delete(d.draftId)
  else latestDrafts.set(d.draftId, d)
}
const reported = Array.from(latestDrafts.values()).sort((a, b) => Number(a.order) - Number(b.order))
check(reported.length === 2, 'both annotations are reported to the sidebar', String(reported.length))
const firstReport = reported[0]
check(firstReport && firstReport.order === 1, 'the first report carries its order', JSON.stringify({ order: firstReport && firstReport.order }))
check(firstReport && firstReport.comment === '这几行字再大一点，顺便换个颜色', 'the report carries the comment', firstReport && firstReport.comment)
check(firstReport && firstReport.adjustments && firstReport.adjustments['文本颜色'] === '#ff0000', 'the report carries the colour edit', JSON.stringify(firstReport && firstReport.adjustments))
check(firstReport && firstReport.selector && firstReport.tag === 'p', 'the report describes the element', JSON.stringify({ selector: firstReport && firstReport.selector }))
check(reported[1] && reported[1].tag === 'h1', 'the second report keeps its place', JSON.stringify({ tag: reported[1] && reported[1].tag }))
check(markers().length === 2, 'the pins stay put: the composer is the only way to send', String(markers().length))

// --- the composer panel's × rolls the whole round back -------------------------------
const scrap = makeNode('h2')
scrap.textContent = '要被撤掉的一处'
scrap.setAttribute('style', 'color: blue;')
scrap._rect = { left: 120, top: 520, right: 520, bottom: 560, width: 400, height: 40, x: 120, y: 520 }
root.appendChild(scrap)
pageClick(scrap)
const scrapComment = byClass('cinput')[0]
scrapComment.value = '这处不要了'
fire(scrapComment, 'input', { target: scrapComment })
check(markers().length === 3, 'the scrap pin joins the two already on the page', String(markers().length))

const handled = fakeWindow.__DSH_ELEMENT_REF__.applyCommands(JSON.stringify([{ id: 99, type: 'cancel' }]))
check(handled === 1, 'the page accepts a cancel command', String(handled))
check(markers().length === 0, 'cancel removes the pins', String(markers().length))
check(String(scrap.getAttribute('style') || '').indexOf('blue') !== -1, 'cancel puts the previewed style back', String(scrap.getAttribute('style')))
check(fakeWindow.__DSH_ELEMENT_REF__.state().marks === 0, 'cancel leaves nothing behind in the picker', JSON.stringify(fakeWindow.__DSH_ELEMENT_REF__.state()))

// --- second click on an untouched pin means "never mind" ----------------------------
const dummy = makeNode('div')
dummy.textContent = '临时元素'
dummy._rect = { left: 300, top: 400, right: 600, bottom: 440, width: 300, height: 40, x: 300, y: 400 }
root.appendChild(dummy)
pageClick(dummy)
check(markers().length === 1, 'a fresh pin waits for input', String(markers().length))
pageClick(dummy)
check(markers().length === 0, 'clicking the same untouched element cancels its pin', String(markers().length))
check(bubble().style.display === 'none', 'cancelling by element also closes the pill')
pageClick(dummy)
check(markers().length === 1, 'the element can be picked again afterwards', String(markers().length))
fire(markers()[0], 'click')
check(markers().length === 1, 'clicking a pin does not add or drop anything', String(markers().length))
pump()
check(drafts.some((entry) => entry.remove === true), 'the cancelled pin is withdrawn from the host')

// --- the panel foot is 取消 / 保存, with no way to delete the element -----------------
const second = makeNode('div')
second.textContent = '第二处'
second._rect = { left: 320, top: 520, right: 620, bottom: 560, width: 300, height: 40, x: 320, y: 520 }
root.appendChild(second)
pageClick(second)
check(markers().length === 1, 'the second element gets its own pin', String(markers().length))
fire(byClass('iconBtn')[0], 'click')
check(byClass('trash').length === 0, 'the panel has no remove button')
// --- the card follows the reference layout: comment, draggable element row, fields, foot ---
const cardNode = byClass('panel')[0]
// The card's own scrollbar hangs off the card too; it is not one of the four stacked sections.
const cardOrder = cardNode.children.filter((child) => child.className.indexOf('xbar') === -1).map((child) => child.className)
check(cardOrder.join('|') === 'pcsection|phead|pscroll|pfoot', 'the card is comment, element row, fields, foot', JSON.stringify(cardOrder))
// --- the scrollbars are real thumbs, not a skin on the browser's scrollbar -------------------
check(source.indexOf('.pscroll::-webkit-scrollbar-button') === -1 && source.indexOf('.pcomment::-webkit-scrollbar-button') === -1
  && source.indexOf('.cinput::-webkit-scrollbar-button') === -1 && source.indexOf('.xbtn') === -1,
  'the comment boxes and the fields bring no arrow buttons')
check(source.includes(`'.xbar.show{display:flex}'`) && source.includes(`'.xthumb:hover,.xthumb.drag{`), 'the scrollbar is drawn from its own elements and reacts to the pointer')
check(source.includes('paintThumb(state)') && source.includes('.xthumb{position:absolute;top:0;') && source.includes('if (scroll - client !== m.range)'), 'a scroll repaints the thumb from cached sizes and only re-measures when the content size changed')
check(byClass('xbar').length === 3, 'the fields, the panel comment and the bubble comment each carry one', String(byClass('xbar').length))
const fieldsBar = byClass('xbar').find((bar) => bar.className === 'xbar')
check(fieldsBar !== undefined && fieldsBar.children.length === 1 && fieldsBar.children[0].className === 'xtrack', 'a scrollbar that has nothing to scroll stays hidden')
const fieldsScroll = byClass('pscroll')[0]
const fieldsTrack = fieldsBar.children[0]
const thumb = fieldsTrack.children[0]
check(thumb.className === 'xthumb', 'the scrollbar is a track with one thumb and no arrows')
fieldsScroll._rect = { left: 40, top: 60, right: 360, bottom: 280, width: 320, height: 220, x: 40, y: 60 }
fieldsScroll.scrollHeight = 300
fieldsScroll.clientHeight = 100
fieldsScroll.scrollTop = 100
fire(fieldsScroll, 'scroll')
check(fieldsBar.className === 'xbar show', 'a scrollable box shows its scrollbar', fieldsBar.className)
check(thumb.style.height === '71px' && thumb.style.transform === 'translate3d(0,71.5px,0)', 'the thumb size and place follow how much of the content is hidden',
  `${thumb.style.height} / ${thumb.style.transform}`)
check(fieldsBar.style.height === '220px' && fieldsBar.style.left === '311px', 'the scrollbar hugs the right edge of the box it scrolls',
  `${fieldsBar.style.left} / ${fieldsBar.style.height}`)
fieldsScroll.scrollTop = 0
fire(fieldsScroll, 'scroll')
check(thumb.style.transform === 'translate3d(0,0px,0)', 'the thumb rests at the top of the track', thumb.style.transform)
fieldsTrack._rect = { top: 0, height: 214 }
fire(fieldsTrack, 'pointerdown', { target: fieldsTrack, clientY: 107 })
check(Math.abs(fieldsScroll.scrollTop - 100) < 1, 'clicking the middle of the track scrolls to the middle of the content', String(fieldsScroll.scrollTop))
fire(fieldsTrack, 'pointerdown', { target: fieldsTrack, clientY: 400 })
fire(fieldsScroll, 'scroll')
check(fieldsScroll.scrollTop === 200, 'clicking below the track never scrolls the box past the end of its content', String(fieldsScroll.scrollTop))
check(thumb.style.transform === 'translate3d(0,143px,0)', 'the thumb rests at the bottom of the track', thumb.style.transform)
fieldsScroll.scrollHeight = 100
fire(fieldsScroll, 'scroll')
check(fieldsBar.className === 'xbar', 'the scrollbar hides again once everything fits', fieldsBar.className)
// --- 滚轮先交给浏览器（原生滚动最丝滑），只有滚动被外层吃掉时才自己接管 ------------------
const wheelPanel = byClass('panel')[0]
fieldsScroll.scrollHeight = 460
fieldsScroll.clientHeight = 100
fieldsScroll.scrollTop = 0
let swallowed = 0
const wheel = (extra) => fire(wheelPanel, 'wheel', Object.assign({
  target: fieldsScroll, deltaY: 120, deltaMode: 0, preventDefault() { swallowed += 1 },
}, extra))
wheel()
check(fieldsScroll.scrollTop === 0 && swallowed === 0, 'the first wheel is left to the browser instead of being jumped by hand',
  `${fieldsScroll.scrollTop} / ${swallowed}`)
wheel()
check(swallowed === 0, 'the second wheel still trusts the browser')
wheel()
check(fieldsScroll.scrollTop === 120 && swallowed === 1, 'three wheels in a row that move nothing make the picker take the wheel over',
  `${fieldsScroll.scrollTop} / ${swallowed}`)
wheel()
check(fieldsScroll.scrollTop === 240, 'once taken over the fields keep scrolling', String(fieldsScroll.scrollTop))
wheel({ deltaY: -500 })
check(fieldsScroll.scrollTop === 0, 'the fields stop at the top instead of bouncing past it', String(fieldsScroll.scrollTop))
wheel({ target: byClass('pcomment')[0] })
check(fieldsScroll.scrollTop === 0, 'a wheel over the comment box leaves the fields alone', String(fieldsScroll.scrollTop))
fieldsScroll.scrollHeight = 100
wheel()
check(fieldsScroll.scrollTop === 0, 'when everything fits the wheel is left to the page', String(fieldsScroll.scrollTop))
fieldsScroll.scrollHeight = 0
fieldsScroll.scrollTop = 0
check(source.includes('wheelWatch.scrolls') && source.includes('wheelWatch.manual'), 'a scroll event from the browser keeps the picker from taking the wheel over')
check(source.indexOf('if (inScrollBar(event.target)) return') !== -1, 'pressing the scrollbar does not start dragging the panel')
// The slider glyph sits left of the text, so the comment box is the section's second child.
check(byClass('pcomment')[0] === cardNode.children[0].children[1], 'the comment box sits on top of the card')
check(byClass('pcicon').length === 1 && byClass('pcicon')[0] === cardNode.children[0].children[0], 'the comment box carries the slider glyph on its left')
check(byClass('pgrip').length === 1, 'the element row carries its drag grip')
check(source.indexOf('prefers-color-scheme: dark') !== -1, 'the card follows the system dark theme')
check(source.indexOf('.phead{cursor:grab}') !== -1, 'the whole element row is the drag handle')
check(source.indexOf('savePanelButton.disabled = false') !== -1, 'an untouched card can still be confirmed')
check(byClass('psave')[0].disabled === false, 'save is armed even while nothing has changed')
const footButtons = byClass('btn').map((node) => node.textContent).filter(Boolean)
check(footButtons.includes('取消') && footButtons.includes('✓'), 'the panel foot is cancel and confirm', JSON.stringify(footButtons))
const cancelRows = nodes().filter((node) => String(node.className || '').indexOf('row') === 0)
const cancelColor = cancelRows.filter((row) => row.children[0].textContent === '文本颜色').pop().children[1].children[0].children[1]
cancelColor.value = '#00ff00'
fire(cancelColor, 'input', { target: cancelColor })
check(byClass('psave')[0].disabled === false, 'save stays armed after a style change')

// Editing the text value is also a change: the save button has to come back without the
// picker having to be re-armed.
const textRows = nodes().filter((node) => String(node.className || '').indexOf('row') === 0)
const textInput = textRows.filter((row) => row.children[0].textContent === '文本').pop().children[1].children[0]
textInput.value = 'Elia 2'
fire(textInput, 'input', { target: textInput })
check(byClass('psave')[0].disabled === false, 'editing the text value also arms save')
// Clearing the copy is an edit of its own: the row keeps its key (with an empty value) so the
// annotation can still be published instead of dissolving into "nothing changed".
textInput.value = ''
fire(textInput, 'input', { target: textInput })
check(byClass('psave')[0].disabled === false, 'clearing the text keeps save armed')
check(source.includes('else mark.adjustments[label] = raw'), 'a cleared copy stays in the adjustments')
textInput.value = 'Elia 2'
fire(textInput, 'input', { target: textInput })
check(cssText().indexOf('color:#00ff00') !== -1, 'the panel previews before cancelling', cssText())
const secondRemove = second.removeChild
let removedByPanel = false
second.removeChild = function patched(node) { removedByPanel = true; return secondRemove.call(this, node) }
fire(byClass('btn').find((node) => node.textContent === '取消'), 'click')
check(second.textContent === '第二处', 'cancel puts the original copy back', JSON.stringify(second.textContent))
check(!removedByPanel && second.parentNode === root, 'cancel never detaches the element')
check(second.style._store.color === undefined, 'cancel restores the page preview', String(second.style._store.color))
check(markers().length === 0, 'cancel drops the whole draft, leaving no empty pin', String(markers().length))
check(bubble().style.display === 'none' && byClass('panel')[0].style.display === 'none', 'cancel closes both the pill and the panel')
pump()
check(drafts.filter((entry) => entry.remove === true).length >= 2, 'the discarded draft is withdrawn from the host')

// --- 整页批注：点空白处说的是「这一页」，不是 body 这个标签 -----------------------
pageClick(body, { x: 180, y: 240 })
check(markers().length === 1, 'clicking the page background pins the document itself', String(markers().length))
check(markers()[0].style.left === '169px' && markers()[0].style.top === '229px', 'a page pin sits where the click landed', markers()[0].style.left + ',' + markers()[0].style.top)
const pageComment = byClass('cinput')[0]
pageComment.value = '整页配色统一一下'
fire(pageComment, 'input', { target: pageComment })
fire(byClass('ok')[0], 'click')
flushTimers()
pump()
const pageDraft = drafts.filter((entry) => entry.scope === 'page').pop()
check(Boolean(pageDraft), 'a page note reaches the host as a page row', JSON.stringify(drafts.map((entry) => entry.scope)))
check(Boolean(pageDraft) && pageDraft.tag === 'page' && pageDraft.selector === '', 'a page row carries no element box', JSON.stringify(pageDraft && pageDraft.selector))
check(Boolean(pageDraft) && pageDraft.pageTitle === 'Elia — 个人作品集', 'a page row still names the page', JSON.stringify(pageDraft && pageDraft.pageTitle))
check(Boolean(pageDraft) && pageDraft.viewport && pageDraft.viewport.width > 0, 'a page row carries the viewport')

// --- 元素行仍然带完整的描述符（HTML 快照 / 样式 / 位置）-----------------------------
pageClick(paragraph)
const elementComment = byClass('cinput')[0]
elementComment.value = '这一段的字号再大一点'
fire(elementComment, 'input', { target: elementComment })
fire(byClass('ok')[0], 'click')
flushTimers()
pump()
const elementDraft = drafts.filter((entry) => entry.scope !== 'page' && entry.tag === 'p').pop()
check(Boolean(elementDraft) && String(elementDraft.outerHTML).indexOf('<p>') === 0, 'an element row carries its HTML snapshot', JSON.stringify(elementDraft && elementDraft.outerHTML))
check(Boolean(elementDraft) && Object.prototype.hasOwnProperty.call(elementDraft, 'styles'), 'an element row carries its computed styles')
check(Boolean(elementDraft) && elementDraft.rect && typeof elementDraft.rect.width === 'number', 'an element row carries where it sits')

// --- Cmd/Ctrl+click sends the annotation on the spot -------------------------------
pageClick(paragraph, { metaKey: true })
flushTimers()
pump()
const instant = drafts.filter((entry) => entry.send === true).pop()
check(Boolean(instant), 'cmd+click posts a row that asks to be sent', JSON.stringify(drafts.map((entry) => entry.send)))
check(Boolean(instant) && instant.tag === 'p', 'the instant row still describes the element', JSON.stringify(instant && instant.tag))
check(bubble().style.display === 'none', 'cmd+click leaves the pill closed', bubble().style.display)
check(markers().length === 2, 'cmd+click reuses the pin instead of stacking one more', String(markers().length))

// --- Shift+拖拽框选区域（Codex 的 area annotation）-----------------------------------
const pageDrag = (from, to) => {
  const base = { shiftKey: true, composedPath: () => [], preventDefault() {}, stopPropagation() {} }
  for (const handler of windowListeners.pointerdown || []) handler({ ...base, target: body, clientX: from.x, clientY: from.y })
  for (const handler of windowListeners.pointermove || []) handler({ ...base, target: body, clientX: to.x, clientY: to.y })
  for (const handler of windowListeners.pointerup || []) handler({ ...base, target: body, clientX: to.x, clientY: to.y })
}
pageDrag({ x: 100, y: 120 }, { x: 320, y: 260 })
check(markers().length === 3, 'a shift drag pins the region as one annotation', String(markers().length))
const band = byClass('band')[0]
check(Boolean(band) && band.style.display === 'none', 'the rubber band is gone once the drag is over', band && band.style.display)
// The click that closes a drag must not pin the page underneath it a second time.
pageClick(body, { x: 320, y: 260 })
check(markers().length === 3, 'the click that ends a drag does not pin twice', String(markers().length))
// 框出来先开气泡：点 ✓ 之前，composer 里不该有这一行。
flushTimers()
pump()
check(drafts.filter((entry) => entry.scope === 'region' && !entry.remove).length === 0, 'a fresh region waits for the confirm', JSON.stringify(drafts.map((entry) => entry.scope)))
// 评论气泡在框的下方（框底 260 + 间距 10 = 270），内容变多时继续向下长，不往上顶。
check(bubble().style.display === 'flex' && bubble().style.top === '270px' && bubble().style.left === '100px', 'the comment pill sits below the region box', bubble().style.top + ',' + bubble().style.left)
const regionBoxes = byClass('regionBox')
check(regionBoxes.length === 1 && regionBoxes[0].style.display === 'block', 'a region keeps a visible box after the drag', JSON.stringify(regionBoxes.map((node) => node.style.display)))
check(regionBoxes[0] && regionBoxes[0].style.left === '100px' && regionBoxes[0].style.top === '120px' && regionBoxes[0].style.width === '220px' && regionBoxes[0].style.height === '140px', 'the box sits exactly on the dragged rectangle', [regionBoxes[0].style.left, regionBoxes[0].style.top, regionBoxes[0].style.width, regionBoxes[0].style.height].join(','))
const regionComment = byClass('cinput')[0]
regionComment.value = '这一块留白太多了'
fire(regionComment, 'input', { target: regionComment })
fire(byClass('ok')[0], 'click')
flushTimers()
pump()
const regionDraft = drafts.filter((entry) => entry.scope === 'region').pop()
check(Boolean(regionDraft), 'a region note reaches the host as a region row', JSON.stringify(drafts.map((entry) => entry.scope)))
check(Boolean(regionDraft) && regionDraft.tag === 'region' && regionDraft.selector === '', 'a region row carries no element box', JSON.stringify(regionDraft && regionDraft.selector))
check(Boolean(regionDraft) && regionDraft.rect && regionDraft.rect.width === 220 && regionDraft.rect.height === 140, 'a region row carries the box that was dragged', JSON.stringify(regionDraft && regionDraft.rect))
check(Boolean(regionDraft) && typeof regionDraft.text === 'string', 'a region row carries the words inside the box')

// --- 站点自定义选取目标（data-dsh-annotation-container / data-dsh-annotatable）-----------
const api = fakeWindow.__DSH_ELEMENT_REF__

// --- 整页截图：悬停框/标签不进图，旧调用仍给每个元素 pin 留一圈虚线框 -----------------------
const shotStyle = shadow.children.find((node) => String(node.tagName).toLowerCase() === 'style')
const shotCss = String(shotStyle && shotStyle.textContent)
check(shotCss.includes(':host(.shot-marks) .outline'), 'the shot hides the hover outline from the picture')
check(shotCss.includes(':host(.shot-marks) .tag'), 'the shot hides the hover tag from the picture')
check(shotCss.includes('.shotFrame'), 'a dashed shot frame is part of the overlay style')
// fake DOM 的 classList 只是个数组；overlayHidden 用 classList.add/remove，这里补个最小实现。
host.classList.add = (name) => {
  const parts = String(host.className || '').split(/\s+/).filter(Boolean)
  if (!parts.includes(name)) parts.push(name)
  host.className = parts.join(' ')
}
host.classList.remove = (name) => {
  host.className = String(host.className || '').split(/\s+/).filter((part) => part && part !== name).join(' ')
}
// overlayHidden 用两帧等合成器画完；测试里把 rAF 收进 timers 队列，手动冲两次。
globalThis.requestAnimationFrame = (fn) => { timers.push(fn); return timers.length }
const shotPending = api.overlayHidden(true, true)
check(host.className.split(/\s+/).includes('shot-marks'), 'taking a shot puts the overlay in shot-marks mode', host.className)
check(markers().length === 3, 'the shot keeps all three pins in the picture', String(markers().length))
const shotFrames = byClass('shotFrame')
check(shotFrames.length === 1, 'a legacy shot call without a target still frames every element pin', String(shotFrames.length))
const shotBoxes = shotFrames.map((node) => [node.style.left, node.style.top, node.style.width, node.style.height].join(','))
check(shotBoxes[0] === '298px,198px,404px,64px', 'an element frame wraps the element with the 2px air the hover outline has', shotBoxes[0])
check(byClass('regionBox')[0].style.display === 'block', 'the drawn region keeps its own box in the shot', byClass('regionBox')[0].style.display)
flushTimers()
flushTimers()
check((await shotPending) === true, 'the picker reports when the compositor has painted the shot')
check((await api.overlayHidden(false)) === true, 'restoring the page acknowledges the shot')
check(byClass('shotFrame').length === 0, 'restoring the page drops the shot frames', String(byClass('shotFrame').length))
check(!host.className.split(/\s+/).includes('shot-marks'), 'the shot-marks mode is gone with the frames', host.className)
delete globalThis.requestAnimationFrame

const card = makeNode('article')
card.setAttribute('data-dsh-annotation-container', '')
const chart = makeNode('svg')
chart.setAttribute('data-dsh-annotatable', '销量图')
const path = makeNode('path')
card.appendChild(chart)
chart.appendChild(path)
const caption = makeNode('p')
card.appendChild(caption)
const lonely = makeNode('span')
lonely.setAttribute('data-dsh-annotatable', '没人管')
check(api.resolveTarget(path, false).el === chart && api.resolveTarget(path, false).name === '销量图', 'a click inside a named object selects the object')
check(api.resolveTarget(chart, false).el === chart, 'a click on the object itself selects it')
check(api.resolveTarget(caption, false).el === caption && api.resolveTarget(caption, false).name === '', 'a sibling without the attribute is still a plain element')
check(api.resolveTarget(lonely, false).el === lonely, 'an annotatable outside any container changes nothing')
check(api.resolveTarget(path, true).el === card, 'Shift on a named object steps up to its parent')
// Codex's attribute names mean the same thing.
const codexCard = makeNode('section')
codexCard.setAttribute('oai-annotation-container', '')
const codexChart = makeNode('canvas')
codexChart.setAttribute('oai-annotatable', 'Chart')
codexCard.appendChild(codexChart)
const codexInner = makeNode('div')
codexChart.appendChild(codexInner)
check(api.resolveTarget(codexInner, false).el === codexChart && api.resolveTarget(codexInner, false).name === 'Chart', 'the oai-* attribute names are understood too')

const before = markers().length
pageClick(path)
check(markers().length === before + 1, 'clicking inside the chart pins one object, not the path', String(markers().length))
const namedComment = byClass('cinput')[0]
namedComment.value = '这个图太高了'
fire(namedComment, 'input', { target: namedComment })
fire(byClass('ok')[0], 'click')
flushTimers()
pump()
const namedDraft = drafts.filter((entry) => entry.scope === 'element').pop()
check(Boolean(namedDraft) && namedDraft.name === '销量图' && namedDraft.tag === 'svg', 'the row carries the object name and the object tag', JSON.stringify(namedDraft && { name: namedDraft.name, tag: namedDraft.tag }))
check(Boolean(namedDraft) && namedDraft.outerHTML.indexOf('<svg') === 0, 'the snapshot is the object, not the path clicked', namedDraft && namedDraft.outerHTML)

// --- 同源 iframe：里面的元素也能选，标号画在顶层坐标上 --------------------------------
const frameEvent = (target, extra = {}) => ({
  target, clientX: 40, clientY: 40, detail: 1, shiftKey: false, metaKey: false, ctrlKey: false,
  composedPath: () => [], preventDefault() {}, stopPropagation() {}, ...extra,
})
let frameDocForCleanup = null
{
  const iframe = makeNode('iframe')
  iframe.id = 'story'
  iframe.setAttribute('src', '/iframe.html')
  iframe.clientLeft = 2
  iframe.clientTop = 2
  iframe._rect = { left: 100, top: 50, right: 900, bottom: 700, width: 800, height: 650, x: 100, y: 50 }
  root.appendChild(iframe)
  const cross = makeNode('iframe')
  cross._rect = { left: 0, top: 0, right: 300, bottom: 150, width: 300, height: 150, x: 0, y: 0 }
  Object.defineProperty(cross, 'contentDocument', { get() { throw new Error('Blocked a frame with origin') } })
  const frameDoc = makeNode('document')
  const frameHtml = makeNode('html')
  const frameBody = makeNode('body')
  const frameHead = makeNode('head')
  frameHtml.ownerDocument = frameDoc
  frameBody.ownerDocument = frameDoc
  frameHead.ownerDocument = frameDoc
  frameHtml.appendChild(frameHead)
  frameHtml.appendChild(frameBody)
  frameDoc.documentElement = frameHtml
  frameDoc.body = frameBody
  frameDoc.head = frameHead
  frameDoc.title = 'Story'
  frameDoc.location = { href: 'http://127.0.0.1:3210/iframe.html' }
  frameDoc.querySelectorAll = () => []
  frameDoc.getElementById = (id) => walk(frameHead).find((node) => node.id === id || node.getAttribute('id') === id) || null
  frameDoc.createElement = (tag) => makeNode(tag)
  frameDoc.elementFromPoint = () => null
  frameDoc.createTreeWalker = documentNode.createTreeWalker
  frameDoc.createRange = documentNode.createRange
  const frameHighlights = new Map()
  frameDoc.defaultView = {
    frameElement: iframe,
    Highlight: FakeHighlight,
    CSS: { highlights: frameHighlights },
    location: frameDoc.location,
  }
  iframe.contentDocument = frameDoc
  const button = makeNode('button')
  button.className = 'cta'
  button.classList.push('cta')
  button.textContent = 'Ship it'
  button.ownerDocument = frameDoc
  button._rect = { left: 20, top: 30, right: 120, bottom: 70, width: 100, height: 40, x: 20, y: 30 }
  frameBody.appendChild(button)
  frameDocForCleanup = frameDoc

  // The frame loaded after the picker armed: its load event is where the listeners go in.
  const queryAll = documentNode.querySelectorAll
  documentNode.querySelectorAll = (selector) => (selector === 'iframe' ? [iframe, cross] : [])
  const loads = windowListeners.load || []
  check(loads.length === 1, 'the picker listens for frames that load later', String(loads.length))
  let loadThrew = null
  try { for (const handler of loads) handler() } catch (error) { loadThrew = error }
  check(loadThrew === null, 'a cross-origin frame (contentDocument throws) is skipped, not fatal', loadThrew && loadThrew.message)
  documentNode.querySelectorAll = queryAll
  check(frameDoc.listeners.click && frameDoc.listeners.click.length === 1, 'the click listener is bound inside the same-origin frame', JSON.stringify(Object.keys(frameDoc.listeners)))
  check(frameDoc.listeners.keydown && frameDoc.listeners.keydown.length === 1, 'Escape works from inside the frame too')
  // Binding again (every 4th layout tick) must not double the listeners.
  for (const handler of windowListeners.load || []) handler()
  check(frameDoc.listeners.click.length === 1, 'binding the frame again does not double its listeners', String(frameDoc.listeners.click.length))

  // The picker is still the one armed at the top: nothing tore it down between blocks.
  check(Boolean(fakeWindow.__DSH_ELEMENT_REF__) && api.state().installed, 'the picker is still armed for the frame checks')

  // A cross-origin frame is hovered as the frame element itself (nothing inside is reachable).
  documentNode.elementFromPoint = () => cross
  for (const handler of windowListeners.mousemove || []) handler(frameEvent(cross, { clientX: 10, clientY: 10 }))
  check(byClass('tag')[0].textContent === 'iframe', 'a cross-origin frame is hovered as the frame element', byClass('tag')[0].textContent)
  documentNode.elementFromPoint = () => null

  // Hover inside the frame paints the outline where the frame shows the element (100+2+20, 50+2+30).
  frameDoc.elementFromPoint = () => button
  for (const handler of frameDoc.listeners.mousemove || []) handler(frameEvent(button))
  const outlineEl = byClass('outline')[0]
  check(outlineEl.style.display === 'block' && outlineEl.style.left === '120px' && outlineEl.style.top === '80px', 'the hover outline is drawn at the element\'s top-page position', `${outlineEl.style.display} ${outlineEl.style.left} ${outlineEl.style.top}`)
  check(byClass('tag')[0].textContent === 'button.cta', 'the hover label names the element inside the frame', byClass('tag')[0].textContent)

  // A click inside the frame pins that element; the row says which frame the selector lives in.
  // (An untouched placeholder pin is re-targeted rather than duplicated: existing behaviour.)
  const marksBeforeFrame = api.state().marks
  for (const handler of frameDoc.listeners.click || []) handler(frameEvent(button))
  check(Math.abs(api.state().marks - marksBeforeFrame) <= 1, 'a click inside a same-origin frame pins the element', `${api.state().marks} vs ${marksBeforeFrame}`)
  check(markers().some((node) => node.style.left === '111px' && node.style.top === '71px'), 'the pin is drawn at the top-page position of the element', markers().map((node) => `${node.style.left},${node.style.top}`).join(' '))
  const frameInput = byClass('cinput')[0]
  frameInput.value = '框架里的按钮太矮'
  fire(frameInput, 'input', { target: frameInput })
  fire(byClass('ok')[0], 'click')
  flushTimers()
  pump()
  const frameDraft = drafts.filter((entry) => entry.scope === 'element').pop()
  check(Boolean(frameDraft) && frameDraft.tag === 'button' && frameDraft.selector === 'body > button.cta', 'the row keeps the selector relative to the frame document', JSON.stringify(frameDraft && frameDraft.selector))
  check(Boolean(frameDraft) && frameDraft.frame && /^(iframe)?#story$/.test(frameDraft.frame.selector) && frameDraft.frame.src === '/iframe.html' && frameDraft.frame.title === 'Story' && frameDraft.frame.page === 'http://127.0.0.1:3210/iframe.html', 'the row names the frame the element lives in', JSON.stringify(frameDraft && frameDraft.frame))
  check(Boolean(frameDraft) && frameDraft.rect.x === 122 && frameDraft.rect.y === 82, 'the rect is in top-page coordinates', JSON.stringify(frameDraft && frameDraft.rect))
  check(Boolean(frameDraft) && frameDraft.page === 'http://127.0.0.1:3210/', 'the page is still the top page')
  check(drafts.filter((entry) => entry.scope === 'page').every((entry) => entry.frame === null), 'page rows say frame: null')

  // Blank space inside the frame means the frame element, never "the whole page".
  const pageRowsBefore = drafts.filter((entry) => entry.scope === 'page').length
  const marksAfterButton = api.state().marks
  for (const handler of frameDoc.listeners.click || []) handler(frameEvent(frameBody, { clientX: 600, clientY: 500 }))
  check(api.state().marks === marksAfterButton + 1, 'a blank click inside the frame adds a pin', `${api.state().marks} vs ${marksAfterButton + 1}`)
  check(markers().some((node) => node.style.left === '89px' && node.style.top === '39px'), 'the frame pin sits at the frame\'s top-left in top-page coordinates', markers().map((node) => `${node.style.left},${node.style.top}`).join(' '))
  for (const handler of windowListeners.keydown || []) handler({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
  check(drafts.filter((entry) => entry.scope === 'page').length === pageRowsBefore, 'the blank click inside the frame is not a page pin')
}

check(Boolean(fakeWindow.__DSH_ELEMENT_REF__) && api.state().installed, 'the frame block leaves the picker armed for the Escape checks')
for (const handler of windowListeners.keydown || []) {
  handler({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
}

// --- the chip's × deletes one pin (source contract) ----------------------------------
check(source.includes("command.type === 'delete'"), 'the page understands a delete command')
check(source.includes('refs: marks.map'), 'the picker reports which row each pin belongs to')

// --- opening the colour popover is read-only (source contract) -----------------------
check(source.includes('paint(false)'), 'opening the colour popover paints without committing')
check(source.includes('if (commit !== false) onPick(picked)'), 'only a real pick rewrites the colour field')
check(!source.includes('onPick(item.value)'), 'menu rows do not share one captured value')
check(source.includes('seedOf(mark, prop, computedValue)'), 'undo goes back to the page value seen on first open')
check(source.includes('mark.seed = null'), 're-targeting an element forgets the old page values')
check(source.includes('})(item.value)'), 'menu rows close over their own value')

// --- Escape leaves the page as it was -----------------------------------------------
const keyEscape = { key: 'Escape' }
for (const handler of windowListeners.keydown || []) {
  handler({ ...keyEscape, preventDefault() {}, stopPropagation() {} })
}
check(host.parentNode === null && !html.children.includes(host), 'Escape removes the overlay')
check(!fakeWindow.__DSH_ELEMENT_REF__, 'Escape clears the handle')
check(paragraph.style._store.color === undefined, 'unsent previews are rolled back', String(paragraph.style._store.color))
check(frameDocForCleanup && Object.keys(frameDocForCleanup.listeners).every((type) => frameDocForCleanup.listeners[type].length === 0), 'leaving the page uninds every listener it bound inside frames')

// --- a picker that loses its bridge leaves its drafts for the next one ----------------
// The sidebar can go away (module reload, pane rebuild, DSH restart) while a round is still in
// the page. The queue used to live only in the document: whatever it held died with the picker.
const storage = new Map()
fakeWindow.sessionStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => { storage.set(key, String(value)) },
  removeItem: (key) => { storage.delete(key) },
}
const STASH = 'dsh-element-ref:outbox:v1'
const stashed = () => {
  try { return JSON.parse(storage.get(STASH) || '[]') } catch { return [] }
}

fakeWindow.__DSH_ELEMENT_REF_GO__ = true
boot()
// The bridge calls useHost(true) on every tick; without it the page posts on its own and never
// touches the stash (that path is for a plain script-tag page).
fakeWindow.__DSH_ELEMENT_REF__.useHost(true)
// A fresh instance owns a fresh shadow host: the helpers above still point at the old one.
const host2 = html.children.find((child) => child.getAttribute('data-dsh-element-ref') !== null)
const byClass2 = (name) => walk(host2 && host2.shadowRoot)
  .filter((node) => String(node.className || '').split(/\s+/).includes(name))
const root2 = makeNode('body')
const paragraph2 = makeNode('p')
paragraph2.textContent = '另一段话'
paragraph2._rect = { left: 320, top: 220, right: 720, bottom: 280, width: 400, height: 60, x: 320, y: 220 }
root2.appendChild(paragraph2)
pageClick(paragraph2)
const comment2 = byClass2('cinput')[0]
comment2.value = '留个备注'
fire(comment2, 'input', { target: comment2 })
fire(byClass2('ok')[0], 'click')
flushTimers()
const queued = stashed().filter((entry) => entry.kind === 'draft' && entry.body && entry.body.draftId)
check(queued.length >= 1, 'a queued draft is stashed for the next page instance', JSON.stringify(stashed()).slice(0, 140))

const stashedId = queued.length ? queued[queued.length - 1].body.draftId : ''
fakeWindow.__DSH_ELEMENT_REF__.destroy({ keepDrafts: true })
const survived = stashed().filter((entry) => entry.kind === 'draft' && entry.body && entry.body.draftId === stashedId)
check(survived.length >= 1 && !survived.some((entry) => entry.body.remove === true), 'a shutdown nobody asked for keeps the draft', JSON.stringify(survived).slice(0, 140))

fakeWindow.__DSH_ELEMENT_REF_GO__ = true
boot()
const restored = JSON.parse(fakeWindow.__DSH_ELEMENT_REF__.drain() || '[]')
check(restored.some((entry) => entry.kind === 'draft' && entry.body && entry.body.draftId === stashedId), 'the next instance hands the stashed draft over')
check(stashed().length === 0, 'draining clears the stash', String(stashed().length))

// --- a heartbeat without a drain must not silence the queue ------------------------------
// The sidebar's keep-alive calls useHost(true) even when its bridge is dead, so the orphan guard
// never fires and the queue just sits there: pins on the page, nothing in the composer. The drain
// watchdog makes the page post that queue itself.
const realNow = Date.now
try {
  const before = drafts.length
  // Make the last drain look old without waiting: the watchdog compares Date.now() against it.
  Date.now = () => realNow() + 10000
  fakeWindow.__DSH_ELEMENT_REF__.useHost(true)
  const host3 = html.children.find((child) => child.getAttribute('data-dsh-element-ref') !== null)
  const byClass3 = (name) => walk(host3 && host3.shadowRoot)
    .filter((node) => String(node.className || '').split(/\s+/).includes(name))
  const root3 = makeNode('body')
  const paragraph3 = makeNode('p')
  paragraph3.textContent = '桥死了也要到'
  paragraph3._rect = { left: 320, top: 220, right: 720, bottom: 280, width: 400, height: 60, x: 320, y: 220 }
  root3.appendChild(paragraph3)
  pageClick(paragraph3)
  const comment3 = byClass3('cinput')[0]
  comment3.value = '自己发'
  fire(comment3, 'input', { target: comment3 })
  fire(byClass3('ok')[0], 'click')
  flushTimers()
  const sent = drafts.slice(before).filter((body) => body && body.draftId)
  check(sent.length >= 1, 'an undrained queue posts itself once the watchdog fires', JSON.stringify(sent).slice(0, 140))
  check(stashed().length === 0, 'a self-posted queue leaves nothing stashed', String(stashed().length))
} finally {
  Date.now = realNow
}

const nowByClass = (name) => {
  const hostNow = html.children.find((child) => child.getAttribute('data-dsh-element-ref') !== null)
  return walk(hostNow && hostNow.shadowRoot).filter((node) => String(node.className || '').split(/\s+/).includes(name))
}

// --- Shift+click frames the element as a region (Codex's gesture) -------------------------
// Shift+drag still draws a free box. A Shift+click used to merely pick the parent element, and
// an unconfirmed, uncommented pick never reached the composer: the exact "框选完没有 chip".
const beforeRegion = drafts.length
const root4 = makeNode('body')
const block4 = makeNode('div')
block4.textContent = '这一整块'
block4._rect = { left: 100, top: 120, right: 420, bottom: 260, width: 320, height: 140, x: 100, y: 120 }
root4.appendChild(block4)
pageClick(block4, { shiftKey: true })
flushTimers()
pump()
check(drafts.slice(beforeRegion).filter((body) => body && body.scope === 'region').length === 0, 'Shift+click opens the bubble before anything is published', JSON.stringify(drafts.slice(beforeRegion).map((d) => d && d.scope)))
check(nowByClass('iconBtn')[0] && nowByClass('iconBtn')[0].style.display === 'none', 'a region bubble hides the adjust button')
fire(nowByClass('ok')[0], 'click')   // 空备注也能确认
flushTimers()
pump()
const regionDrafts = drafts.slice(beforeRegion).filter((body) => body && body.scope === 'region')
check(regionDrafts.length >= 1, 'confirming with no comment publishes the Shift+click region', JSON.stringify(drafts.slice(beforeRegion).map((d) => d && d.scope)))
check(regionDrafts.length > 0 && regionDrafts[0].tag === 'region', 'the Shift+click draft is a region, not a bare element', JSON.stringify(regionDrafts[0] && regionDrafts[0].tag))

// --- panel: Codex layout, system theme, ✓ always clickable ------------------------------------
check(source.indexOf('savePanelButton.disabled = false') !== -1, 'an untouched panel keeps its ✓ clickable')
check(source.indexOf('.phead{cursor:grab}') !== -1 && source.indexOf('panelGrip') !== -1, 'the whole element row drags the panel, grip included')
check(source.indexOf('prefers-color-scheme: dark') !== -1, 'the panel follows the system dark theme')
check(source.indexOf('panel.appendChild(panelCommentWrap)') !== -1, 'the comment box sits above the element row')

// The screenshot must crop the drawn box, never the element behind it (that would be the page).
const shotRect = fakeWindow.__DSH_ELEMENT_REF__.rectOf('draft-' + (regionDrafts[0] && regionDrafts[0].draftId), '')
check(
  Boolean(shotRect) && shotRect.x === 100 && shotRect.y === 120 && shotRect.width === 320 && shotRect.height === 140,
  'a region screenshot crops the drawn box',
  JSON.stringify(shotRect),
)

// --- a region over a container element must not kill the draft ----------------------------
// originalCopy() returns null for elements that have children; regionText() called .replace()
// straight on it, so flushDrafts() threw "Cannot read properties of null (reading 'replace')"
// and no region draft ever left the page. This is the real "Shift 框选完没有 chip".
const container = makeNode('div')
const inner = makeNode('span')
container.appendChild(inner)
container.textContent = '容器里的文字'
const styleNode = makeNode('style')
styleNode.textContent = '.index-logo-srcnew { display: none; } @media (min--moz-device-pixel-ratio: 2) {}'
const realElementsFromPoint = documentNode.elementsFromPoint
documentNode.elementsFromPoint = () => [styleNode, container]
const root5 = makeNode('body')
const block5 = makeNode('div')
block5.textContent = '再框一块'
block5._rect = { left: 40, top: 320, right: 300, bottom: 420, width: 260, height: 100, x: 40, y: 320 }
root5.appendChild(block5)
const beforeContainer = drafts.length
pageClick(block5, { shiftKey: true })
flushTimers()
pump()
fire(nowByClass('ok')[0], 'click')
flushTimers()
pump()
documentNode.elementsFromPoint = realElementsFromPoint
const containerDraft = drafts.slice(beforeContainer).filter((body) => body && body.scope === 'region').pop()
check(Boolean(containerDraft), 'a region over a container element still publishes its draft', JSON.stringify(drafts.slice(beforeContainer).map((d) => d && d.scope)))
check(Boolean(containerDraft) && String(containerDraft.text).indexOf('容器里的文字') !== -1, 'the region text falls back to the container text', JSON.stringify(containerDraft && containerDraft.text))
check(Boolean(containerDraft) && String(containerDraft.text).indexOf('display') === -1, 'the region summary leaves <style> CSS out', JSON.stringify(containerDraft && containerDraft.text))

check(source.indexOf('@keyframes dshIn') !== -1 && source.indexOf('@keyframes dshOut') !== -1, 'the pill and the card animate in and out')
check(source.indexOf('prefers-reduced-motion') !== -1, 'reduced motion turns the entrance off')
check(source.indexOf('@keyframes dshRise') !== -1, 'the card blocks rise in one after another')
check(source.indexOf('.panel.in .pfoot{animation-delay:.06s}') !== -1, 'the foot comes last so the card opens as one motion')
check(source.indexOf('.pgroup.open .gbody{animation:dshRise') !== -1, 'a folded group brings its fields in with the same rise')
check(source.indexOf("root.className = 'cp in'") !== -1, 'the colour popover opens with the same motion')
check(source.indexOf("root.className = 'menu in'") !== -1, 'the font and weight menus open with it too')
check(source.indexOf('function removeWithMotion') !== -1, 'popovers fade away instead of vanishing')
check(source.indexOf('.cp.out,.menu.out,.toast.out') !== -1, 'the fade-out shares the card exit curve')
check(source.indexOf('showSurface(bubble)') !== -1 && source.indexOf('hideSurface(panel)') !== -1, 'both surfaces go through the motion helpers')
check(source.indexOf('SURFACE_MS = 150') !== -1, 'the exit waits for the 150ms animation before hiding')

// --- a confirmed pin with no ask stays put, and the next pick is the next pin ------------
// "This spot" is a legitimate annotation: ✓ publishes it even with an empty comment. Only the
// unconfirmed placeholder may follow the next click; a confirmed pin must not be retargeted.
const blankPinsBefore = nowByClass('mark').length
const rootBlank = makeNode('body')
const firstBlank = makeNode('div')
firstBlank.textContent = '第一个空白批注'
firstBlank._rect = { left: 80, top: 500, right: 280, bottom: 560, width: 200, height: 60, x: 80, y: 500 }
const secondBlank = makeNode('div')
secondBlank.textContent = '第二个空白批注'
secondBlank._rect = { left: 320, top: 600, right: 520, bottom: 660, width: 200, height: 60, x: 320, y: 600 }
const thirdBlank = makeNode('div')
thirdBlank.textContent = '第三个空白批注'
thirdBlank._rect = { left: 560, top: 700, right: 760, bottom: 760, width: 200, height: 60, x: 560, y: 700 }
rootBlank.appendChild(firstBlank)
rootBlank.appendChild(secondBlank)
rootBlank.appendChild(thirdBlank)
const blankPinTop = (index) => {
  const node = nowByClass('mark')[index]
  return node ? Math.round(parseFloat(node.style.top)) : NaN
}
pageClick(firstBlank)
check(nowByClass('mark').length === blankPinsBefore + 1, 'a new empty pick is still one pin', String(nowByClass('mark').length))
fire(nowByClass('ok')[0], 'click')
flushTimers()
pump()
check(nowByClass('mark').length === blankPinsBefore + 1, 'confirming an empty pin keeps it', String(nowByClass('mark').length))
pageClick(secondBlank)
check(
  nowByClass('mark').length === blankPinsBefore + 2,
  'a confirmed empty pin no longer swallows the next pick',
  String(nowByClass('mark').length),
)
check(blankPinTop(blankPinsBefore) === 489, 'the confirmed pin stays on its own element', String(blankPinTop(blankPinsBefore)))
check(blankPinTop(blankPinsBefore + 1) === 589, 'the next pick becomes pin 2', String(blankPinTop(blankPinsBefore + 1)))
check(
  nowByClass('mark')[blankPinsBefore + 1].textContent === String(blankPinsBefore + 2),
  'the second empty pin carries the next number',
  nowByClass('mark')[blankPinsBefore + 1].textContent,
)
fire(nowByClass('ok')[0], 'click')
flushTimers()
pump()
// Reopening a confirmed empty pin (bubble open, nothing typed) and clicking elsewhere must
// start the next pin instead of rewriting the confirmed one.
pageClick(firstBlank)
check(nowByClass('mark').length === blankPinsBefore + 2, 'reopening a confirmed pin adds nothing', String(nowByClass('mark').length))
pageClick(thirdBlank)
check(
  nowByClass('mark').length === blankPinsBefore + 3,
  'a reopened confirmed pin does not follow the next click',
  String(nowByClass('mark').length),
)
check(blankPinTop(blankPinsBefore) === 489, 'the reopened pin keeps its element', String(blankPinTop(blankPinsBefore)))
check(blankPinTop(blankPinsBefore + 2) === 689, 'the following pick is a new pin', String(blankPinTop(blankPinsBefore + 2)))

// --- the panel's own ✓ publishes a bare pick, with no comment and no restyle -----------------
// "Look at this element" is a legitimate message: the chip still names what was picked, so the
// panel ✓ must not be gated on the user editing something first.
const beforePanelConfirm = drafts.length
const rootPanelConfirm = makeNode('body')
const panelConfirmTarget = makeNode('strong')
panelConfirmTarget.textContent = '只看不改'
panelConfirmTarget._rect = { left: 80, top: 800, right: 280, bottom: 840, width: 200, height: 40, x: 80, y: 800 }
rootPanelConfirm.appendChild(panelConfirmTarget)
pageClick(panelConfirmTarget)
fire(nowByClass('iconBtn')[0], 'click')
// --- 元素贴着视口底部时，面板改挂到元素上方，而不是被视口底边压扁 ---------------------
const lowTop = Number.parseFloat(byClass('panel')[0].style.top)
check(lowTop < 800 && lowTop <= 900 - 8 - 244,
  'a panel for an element near the bottom opens above it with usable room', String(lowTop))
check(nowByClass('psave')[0].disabled === false, 'opening an untouched panel keeps its ✓ armed', String(nowByClass('psave')[0].disabled))
fire(nowByClass('psave')[0], 'click')
flushTimers()
pump()
const bareDrafts = drafts.slice(beforePanelConfirm).filter((body) => body && body.scope === 'element')
const bareDraft = bareDrafts.filter((body) => body.tag === 'strong').pop()
check(Boolean(bareDraft), 'the untouched panel ✓ publishes the bare pick', JSON.stringify(drafts.slice(beforePanelConfirm).map((d) => d && d.tag)))
check(Boolean(bareDraft) && !String(bareDraft.comment || '').trim(), 'the bare annotation carries no comment', JSON.stringify(bareDraft && bareDraft.comment))

// --- reopening a page: read-only pins come back from chips with the chips' own numbers --------
// First leave the interactive picker the way the sidebar does when picking is switched off.
fakeWindow.__DSH_ELEMENT_REF__.destroy()
flushTimers()
pump()

const rsHero = makeNode('h1')
rsHero.textContent = '原来的标题'
rsHero._rect = { left: 100, top: 80, right: 500, bottom: 140, width: 400, height: 60, x: 100, y: 80 }
const rsPrice = makeNode('strong')
rsPrice.textContent = '¥128'
rsPrice._rect = { left: 320, top: 420, right: 520, bottom: 460, width: 200, height: 40, x: 320, y: 420 }
const rsFresh = makeNode('p')
rsFresh.textContent = '新发现的一段'
rsFresh._rect = { left: 120, top: 620, right: 520, bottom: 660, width: 400, height: 40, x: 120, y: 620 }
const rsLast = makeNode('span')
rsLast.textContent = '再挑一个'
rsLast._rect = { left: 120, top: 700, right: 320, bottom: 730, width: 200, height: 30, x: 120, y: 700 }
html.appendChild(rsHero)
html.appendChild(rsPrice)
html.appendChild(rsFresh)
html.appendChild(rsLast)
const rsLookup = { '#hero-title': rsHero, '#price-tag': rsPrice }
documentNode.querySelector = (selector) => rsLookup[selector] || null

const rsHosts = () => html.children.filter((child) => child.getAttribute('data-dsh-element-ref') !== null)
const rsWalk = (node, out = []) => {
  out.push(node)
  for (const child of node.children || []) rsWalk(child, out)
  return out
}
const rsClass = (hostNode, name) => rsWalk(hostNode.shadowRoot).filter((node) => String(node.className || '').split(/\s+/).includes(name))

const rsDraftsBefore = drafts.length
const rsPostsBefore = posts.length
const rsIntervalsBefore = intervals.length
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'restore',
  rows: [
    {
      ref: 'draft-price-1', draftId: 'price-1', order: 3, scope: 'element', selector: '#price-tag',
      name: '价格', requirement: '这个价格要更醒目', adjustments: { 文本: '¥99' },
      cssAdjustments: { color: '#ff0000' },
    },
    {
      ref: 'draft-hero-1', draftId: 'hero-1', order: 1, scope: 'element', selector: '#hero-title',
      requirement: '标题再大一点', cssAdjustments: { fontSize: '32px' },
    },
    { ref: 'draft-gone-1', draftId: 'gone-1', order: 4, scope: 'element', selector: '#gone', requirement: '已经不在的元素' },
    {
      ref: 'draft-area-1', draftId: 'area-1', order: 2, scope: 'region',
      requirement: '这块太挤了', regionPage: { left: 100, top: 120, width: 220, height: 140 },
    },
    {
      ref: 'draft-note-1', draftId: 'note-1', order: 5, scope: 'page',
      requirement: '整页看一下', anchor: { x: 300, y: 40 },
    },
  ],
}
boot()
const rsApi = fakeWindow.__DSH_ELEMENT_REF__
const rsHost = rsHosts().pop()
const rsState = rsApi && rsApi.state()
const rsPins = rsClass(rsHost, 'mark')
const rsNumbers = rsPins.map((pin) => pin.textContent).sort((a, b) => Number(a) - Number(b))
check(rsState && rsState.mode === 'restore', 'restore boot installs a read-only pin layer', JSON.stringify(rsState && { mode: rsState.mode }))
check(rsState && rsState.restored === 4, 'every chip whose element is still there gets its pin back', JSON.stringify(rsState && { restored: rsState.restored }))
check(rsNumbers.join('|') === '1|2|3|5', 'the pins carry the chips\' own numbers, not a fresh local count', rsNumbers.join('|'))
check(rsState && rsState.missing && rsState.missing.length === 1 && rsState.missing[0].order === 4 && rsState.missing[0].selector === '#gone',
  'a chip whose element disappeared is reported missing and its number is not reused', JSON.stringify(rsState && rsState.missing))
check(rsPins.every((pin) => pin.style.pointerEvents === 'none'), 'restored pins do not catch the pointer')
const rsRegion = rsClass(rsHost, 'regionBox').filter((node) => node.style.display === 'block')
check(rsRegion.length === 1 && rsRegion[0].style.left === '100px' && rsRegion[0].style.top === '120px' && rsRegion[0].style.width === '220px' && rsRegion[0].style.height === '140px',
  'a restored region comes back on its saved rectangle', rsRegion.map((node) => `${node.style.left},${node.style.top},${node.style.width},${node.style.height}`).join(' '))
check(rsPrice.textContent === '¥99', 'the saved wording preview is shown again on the element', String(rsPrice.textContent))
check(cssText().includes('color:#ff0000') || cssText().includes('color: #ff0000'), 'the saved colour preview is applied again', cssText())
check(rsState && rsState.nextOrder === 6, 'the next pick continues after the highest restored number', JSON.stringify(rsState && { nextOrder: rsState.nextOrder }))
check((windowListeners.click || []).length === 0, 'the read-only layer adds no page click handlers', String((windowListeners.click || []).length))
check(rsClass(rsHost, 'refbar').length === 0, 'the read-only pin layer has no floating annotation bar')

const rsRunIntervals = () => {
  for (const fn of intervals.slice(rsIntervalsBefore)) {
    try { fn() } catch (error) { /* unrelated layout helpers may need real layout */ }
  }
}
rsRunIntervals()
rsRunIntervals()
flushTimers()
pump()
check(!!fakeWindow.__DSH_ELEMENT_REF__ && fakeWindow.__DSH_ELEMENT_REF__.state().marks === 4,
  'the read-only layer survives the orphan sweep and keeps its pins', JSON.stringify(fakeWindow.__DSH_ELEMENT_REF__ && fakeWindow.__DSH_ELEMENT_REF__.state().marks))
check(drafts.length === rsDraftsBefore && posts.length === rsPostsBefore,
  'restoring pins never posts or withdraws a chip', JSON.stringify({ drafts: drafts.length - rsDraftsBefore, posts: posts.length - rsPostsBefore }))
pageClick(rsHero)
const rsPills = rsClass(rsHost, 'pill')
const rsPillClosed = rsPills.every((pill) => pill.style.display !== 'flex')
check(rsClass(rsHost, 'mark').length === 4 && rsPillClosed,
  'a click on a restored page does not open a comment or add a pin',
  JSON.stringify({ marks: rsClass(rsHost, 'mark').length, pills: rsPills.map((pill) => pill.style.display) }))
rsApi.destroy({ keepDrafts: true })
check(drafts.length === rsDraftsBefore && posts.length === rsPostsBefore, 'taking the read-only layer down withdraws no chip')

// --- switching picking back on adopts the same chips: continue numbering, never renumber ------
// The client passes the ledger rows, not picker-internal state.
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'pick',
  rows: [
    { ref: 'draft-hero-1', draftId: 'hero-1', order: 1, scope: 'element', selector: '#hero-title', requirement: '标题再大一点' },
    { ref: 'draft-note-1', draftId: 'note-1', order: 5, scope: 'page', requirement: '整页看一下', anchor: { x: 300, y: 40 } },
  ],
}
const rsPickDraftsBefore = drafts.length
boot()
const rsPickApi = fakeWindow.__DSH_ELEMENT_REF__
const rsPickHost = rsHosts().pop()
const rsPickMarks = () => rsClass(rsPickHost, 'mark')
const rsPickState = rsPickApi && rsPickApi.state()
check(rsPickState && rsPickState.mode === 'pick' && rsPickState.restored === 2, 'turning picking on adopts the pending chips as editable pins', JSON.stringify(rsPickState && { mode: rsPickState.mode, restored: rsPickState.restored }))
check(rsPickMarks().length === 2 && rsPickMarks().map((pin) => pin.textContent).join('|') === '1|5', 'adopted pins keep their chip numbers', rsPickMarks().map((pin) => pin.textContent).join('|'))
pageClick(rsFresh)
check(rsPickMarks().length === 3 && rsPickMarks().some((pin) => pin.textContent === '6'), 'a new pick after reopening continues at the next number', rsPickMarks().map((pin) => pin.textContent).join('|'))
rsPickApi.applyCommands(JSON.stringify([{ id: 1, type: 'delete', ref: 'draft-hero-1' }]))
check(rsPickMarks().map((pin) => pin.textContent).join('|') === '5|6', 'removing one chip leaves the other numbers alone', rsPickMarks().map((pin) => pin.textContent).join('|'))
fire(rsClass(rsPickHost, 'ok')[0], 'click')
// 确认并等宿主收到这条草稿、确认它的 chip 已经是 6 之后，下一次点选才该是 7。
await settle()
pageClick(rsLast)
check(rsPickMarks().some((pin) => pin.textContent === '7'), 'a pick after a removal still takes a fresh number, never a freed one', rsPickMarks().map((pin) => pin.textContent).join('|'))
flushTimers()
pump()
check(drafts.length > rsPickDraftsBefore, 'a new pick after reopening is still sent to the host', JSON.stringify({ newDrafts: drafts.length - rsPickDraftsBefore }))

// --- the host is the single numbering authority -------------------------------------------------
// The picker may guess the next number from the ledger it was booted with; when another tab has
// moved the counter since then, the host's order reply must move this pin too, and the next pick
// must continue after the corrected number instead of colliding with it.
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'pick',
  rows: [{ ref: 'draft-hero-1', draftId: 'hero-1', order: 1, scope: 'element', selector: '#hero-title', requirement: '标题再大一点' }],
}
boot()
const ordApi = fakeWindow.__DSH_ELEMENT_REF__
const ordHost = rsHosts().pop()
const ordPins = () => rsClass(ordHost, 'mark').map((pin) => pin.textContent)
const ordNumbers = () => ordPins().map(Number).sort((a, b) => a - b).join('|')
pageClick(rsFresh)
check(ordNumbers() === '1|2', 'a restored pin plus a new pick start from the passed ledger', ordPins().join('|'))
const ordChanged = ordApi.applyCommands(JSON.stringify([{ type: 'order', draftId: 'hero-1', ref: 'draft-hero-1', order: 9 }]))
check(ordChanged === 1 && ordNumbers() === '9|10', 'a host-assigned number settles that pin and moves pending pins past it', ordPins().join('|'))
fire(rsClass(ordHost, 'ok')[0], 'click')
pageClick(rsLast)
check(ordPins().includes('10'), 'the pick after a host correction continues past the highest number', ordPins().join('|'))

// --- deleting a pin closes ranks: pins follow the host's shifted numbers ---------------------
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'pick',
  rows: [
    { ref: 'draft-r-1', draftId: 'r-1', order: 1, scope: 'element', selector: '#hero-title', requirement: '一' },
    { ref: 'draft-r-2', draftId: 'r-2', order: 2, scope: 'element', selector: '#price-tag', requirement: '二' },
    { ref: 'draft-r-3', draftId: 'r-3', order: 3, scope: 'page', requirement: '三', anchor: { x: 300, y: 40 } },
    { ref: 'draft-r-4', draftId: 'r-4', order: 4, scope: 'page', requirement: '四', anchor: { x: 340, y: 40 } },
    { ref: 'draft-r-5', draftId: 'r-5', order: 5, scope: 'page', requirement: '五', anchor: { x: 380, y: 40 } },
  ],
}
boot()
const shiftApi = fakeWindow.__DSH_ELEMENT_REF__
const shiftHost = rsHosts().pop()
const shiftPins = () => rsClass(shiftHost, 'mark').map((pin) => pin.textContent)
check(shiftPins().join('|') === '1|2|3|4|5' && shiftApi.state().nextOrder === 6, 'five adopted pins start numbered 1 to 5 with the next pick at 6', JSON.stringify({ pins: shiftPins(), next: shiftApi.state().nextOrder }))
// 截图只描当前这条标注对应的元素：两枚元素针同时在页面上，也不能把另一枚再框一遍。
globalThis.requestAnimationFrame = (fn) => { timers.push(fn); return timers.length }
const shiftShot = shiftApi.overlayHidden(true, true, 'draft-r-2')
const shiftFrames = rsClass(shiftHost, 'shotFrame')
const shiftBoxes = shiftFrames.map((node) => [node.style.left, node.style.top, node.style.width, node.style.height].join(','))
check(
  shiftBoxes.length === 1 && shiftBoxes[0] === '318px,418px,204px,44px',
  'a shot with a target frames only the element being photographed',
  JSON.stringify({ boxes: shiftBoxes, pins: shiftPins() }),
)
check(
  shiftPins().join('|') === '1|2|3|4|5' && rsClass(shiftHost, 'mark').length === 5,
  'the other picked elements keep their pins but lose the dashed frame',
  JSON.stringify({ pins: shiftPins(), boxes: shiftBoxes }),
)
flushTimers()
flushTimers()
check((await shiftShot) === true, 'the targeted shot still reports when the compositor has painted')
check((await shiftApi.overlayHidden(false)) === true, 'the targeted shot clears its single frame')
check(
  rsClass(shiftHost, 'shotFrame').length === 0 && !shiftHost.classList.contains('shot-marks'),
  'after confirming and shooting, no dashed frame is left on the page',
  JSON.stringify(rsClass(shiftHost, 'shotFrame').length),
)
const missingShot = shiftApi.overlayHidden(true, true, 'draft-not-on-this-page')
check(
  rsClass(shiftHost, 'shotFrame').length === 0,
  'a shot whose annotation is not on this page frames nothing at all',
  String(rsClass(shiftHost, 'shotFrame').length),
)
flushTimers()
flushTimers()
check((await missingShot) === true, 'the empty targeted shot still settles after a repaint')
await shiftApi.overlayHidden(false)
delete globalThis.requestAnimationFrame
const shiftGone = shiftApi.applyCommands(JSON.stringify([
  { type: 'delete', ref: 'draft-r-3' },
  { type: 'order', draftId: 'r-4', ref: 'draft-r-4', order: 3, nextOrder: 5 },
  { type: 'order', draftId: 'r-5', ref: 'draft-r-5', order: 4, nextOrder: 5 },
]))
check(shiftGone > 0 && shiftPins().join('|') === '1|2|3|4', 'after the host shifts later pins forward the page shows 1 to 4', shiftPins().join('|'))
check(shiftApi.state().nextOrder === 5, 'a shifted-down round moves the next candidate to 5 rather than leaving it at 6', JSON.stringify({ next: shiftApi.state().nextOrder }))
const tailGone = shiftApi.applyCommands(JSON.stringify([
  { type: 'delete', ref: 'draft-r-5' },
  { type: 'next', order: 4 },
]))
check(tailGone > 0 && shiftPins().join('|') === '1|2|3' && shiftApi.state().nextOrder === 4, 'deleting the tail pin lowers the candidate even when no other pin had to move', JSON.stringify({ pins: shiftPins(), next: shiftApi.state().nextOrder }))
pageClick(rsFresh)
check(shiftPins().join('|') === '1|2|3|4' && shiftApi.state().nextOrder === 4, 'the next pick after the shift takes the lowered candidate number 4', JSON.stringify({ pins: shiftPins(), next: shiftApi.state().nextOrder }))

// --- a renumber broadcast only moves the pickers of the conversation it belongs to ------------
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'pick',
  session: 'sess-shift-a',
  rows: [
    { ref: 'draft-s-1', draftId: 's-1', order: 1, scope: 'element', selector: '#hero-title', requirement: '一' },
    { ref: 'draft-s-2', draftId: 's-2', order: 2, scope: 'element', selector: '#price-tag', requirement: '二' },
    { ref: 'draft-s-3', draftId: 's-3', order: 3, scope: 'page', requirement: '三', anchor: { x: 300, y: 40 } },
  ],
}
boot()
const scopeApi = fakeWindow.__DSH_ELEMENT_REF__
const scopeHost = rsHosts().pop()
const scopePins = () => rsClass(scopeHost, 'mark').map((pin) => pin.textContent).join('|')
scopeApi.applyCommands(JSON.stringify([
  { type: 'order', draftId: 's-3', ref: 'draft-s-3', order: 9, nextOrder: 10, session: 'sess-shift-b' },
  { type: 'next', order: 10, session: 'sess-shift-b' },
]))
check(
  scopePins() === '1|2|3' && scopeApi.state().nextOrder === 4,
  'another conversation\'s renumber commands leave this picker\'s pins and next number alone',
  JSON.stringify({ pins: scopePins(), next: scopeApi.state().nextOrder }),
)
scopeApi.applyCommands(JSON.stringify([
  { type: 'delete', ref: 'draft-s-2', session: 'sess-shift-a' },
  { type: 'order', draftId: 's-3', ref: 'draft-s-3', order: 2, nextOrder: 3, session: 'sess-shift-a' },
  { type: 'next', order: 3, session: 'sess-shift-a' },
]))
check(
  scopePins() === '1|2' && scopeApi.state().nextOrder === 3,
  'this conversation\'s delete and renumber commands close the gap on its own picker',
  JSON.stringify({ pins: scopePins(), next: scopeApi.state().nextOrder }),
)

// --- rapid consecutive picks: distinct numbers from the first paint, before any host reply ----
flushTimers()
pump()
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = { mode: 'pick', session: 'sess-opt', rows: [] }
boot()
const optApi = fakeWindow.__DSH_ELEMENT_REF__
optApi.useHost(true)
const optHost = rsHosts().pop()
const optMarks = () => rsClass(optHost, 'mark')
const optPins = () => optMarks().map((pin) => pin.textContent).join('|')
const optA = makeNode('div')
optA.textContent = '快速第一处'
optA._rect = { left: 300, top: 600, right: 600, bottom: 640, width: 300, height: 40, x: 300, y: 600 }
const optB = makeNode('div')
optB.textContent = '快速第二处'
optB._rect = { left: 300, top: 660, right: 600, bottom: 700, width: 300, height: 40, x: 300, y: 660 }
root.appendChild(optA)
root.appendChild(optB)
const optBase = drafts.length
pageClick(optA)
check(
  optPins() === '1' && optApi.state().nextOrder === 1 && optApi.state().settled.join('') === '0',
  'a fresh pin shows a local number before the host has confirmed anything',
  JSON.stringify({ pins: optPins(), state: optApi.state() }),
)
fire(rsClass(optHost, 'ok')[0], 'click')
pageClick(optB)
check(
  optPins() === '1|2' && optApi.state().nextOrder === 1 && optApi.state().settled.join('') === '00' && optApi.state().committed.join('') === '10',
  'two quick picks show different numbers before the host confirms either',
  JSON.stringify({ pins: optPins(), state: optApi.state() }),
)
fire(rsClass(optHost, 'ok')[0], 'click')
flushTimers()
pump()
const optSent = drafts.slice(optBase)
check(
  optPins() === '1|2' && optApi.state().nextOrder === 3 && optApi.state().settled.join('') === '11',
  'host confirmations settle the same numbers without a temporary duplicate',
  JSON.stringify({ pins: optPins(), state: optApi.state() }),
)
check(
  optSent.length === 2 && new Set(optSent.map((entry) => entry.draftId)).size === 2,
  'each quick pick is published once with its own draft id',
  JSON.stringify(optSent.map((entry) => ({ draftId: entry.draftId, order: entry.order }))),
)
check(
  JSON.parse(optApi.drain() || '[]').length === 0,
  'settling host numbers does not send the drafts again',
  optApi.drain(),
)
const optFirstId = optSent[0] && optSent[0].draftId
const optEditBase = drafts.length
pageClick(optA)
check(rsClass(optHost, 'pill')[0].style.display === 'flex', 'clicking a settled element reopens its annotation')
const optComment = rsClass(optHost, 'cinput')[0]
optComment.value = '只改第一条'
fire(optComment, 'input', { target: optComment })
fire(rsClass(optHost, 'ok')[0], 'click')
flushTimers()
pump()
const optEdited = drafts.slice(optEditBase)
check(
  optEdited.length === 1 && optEdited[0].draftId === optFirstId && optEdited[0].comment === '只改第一条',
  'editing one annotation sends only that annotation again',
  JSON.stringify(optEdited.map((entry) => ({ draftId: entry.draftId, comment: entry.comment }))),
)

// --- while the host has not confirmed yet: unique provisional numbers, cancel closes ranks ---
flushTimers()
pump()
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = { mode: 'pick', session: 'sess-hold', rows: [] }
boot()
const holdApi = fakeWindow.__DSH_ELEMENT_REF__
holdApi.useHost(true)
const holdHost = rsHosts().pop()
holdHostConfirm = true
const holdPins = () => rsClass(holdHost, 'mark').map((pin) => pin.textContent).join('|')
const holdA = makeNode('div')
holdA.textContent = '等待确认一'
holdA._rect = { left: 300, top: 720, right: 600, bottom: 760, width: 300, height: 40, x: 300, y: 720 }
const holdB = makeNode('div')
holdB.textContent = '等待确认二'
holdB._rect = { left: 300, top: 780, right: 600, bottom: 820, width: 300, height: 40, x: 300, y: 780 }
const holdC = makeNode('div')
holdC.textContent = '等待确认三'
holdC._rect = { left: 300, top: 840, right: 600, bottom: 880, width: 300, height: 40, x: 300, y: 840 }
root.appendChild(holdA)
root.appendChild(holdB)
root.appendChild(holdC)
for (const node of [holdA, holdB, holdC]) {
  pageClick(node)
  fire(rsClass(holdHost, 'ok')[0], 'click')
  flushTimers()
  pump()
}
check(
  holdPins() === '1|2|3' && holdApi.state().settled.join('') === '000' && holdApi.state().nextOrder === 1,
  'three unconfirmed pins are numbered 1 2 3 locally while the host counter stays at 1',
  JSON.stringify({ pins: holdPins(), state: holdApi.state(), host: hostDrafts }),
)
const holdMiddleId = hostDrafts[1] && hostDrafts[1].draftId
holdApi.applyCommands(JSON.stringify([{ type: 'delete', ref: 'draft-' + holdMiddleId }]))
pump()
check(
  holdPins() === '1|2' && holdApi.state().settled.join('') === '00' && holdApi.state().nextOrder === 1,
  'removing a middle unconfirmed pin moves the following provisional pin forward',
  JSON.stringify({ pins: holdPins(), state: holdApi.state() }),
)
confirmInHost(holdApi, hostDrafts[0])
check(
  holdPins() === '1|2' && holdApi.state().settled.join('') === '10' && holdApi.state().nextOrder === 2,
  'confirming the first pin leaves the later provisional pin at 2',
  JSON.stringify({ pins: holdPins(), state: holdApi.state() }),
)
check(
  JSON.parse(holdApi.drain() || '[]').length === 0,
  'confirming a pin sends no replacement draft over the outbox',
  holdApi.drain(),
)
confirmInHost(holdApi, hostDrafts[1])
check(
  holdPins() === '1|2' && holdApi.state().settled.join('') === '11' && holdApi.state().nextOrder === 3,
  'confirming the second pin settles it and advances the next candidate to 3',
  JSON.stringify({ pins: holdPins(), state: holdApi.state() }),
)
const holdD = makeNode('div')
holdD.textContent = '等待确认四'
holdD._rect = { left: 300, top: 900, right: 600, bottom: 940, width: 300, height: 40, x: 300, y: 900 }
root.appendChild(holdD)
pageClick(holdD)
check(
  holdPins() === '1|2|3' && holdApi.state().settled.join('') === '110' && holdApi.state().nextOrder === 3,
  'the next quick pick continues at 3 without waiting for its host number',
  JSON.stringify({ pins: holdPins(), state: holdApi.state() }),
)

// --- floating toolbar: count, hide, peek, drag, send, clear and leave -------------------------
flushTimers()
pump()
const barCopy = makeNode('p')
barCopy.textContent = '原始文案'
barCopy._rect = { left: 320, top: 520, right: 720, bottom: 560, width: 400, height: 40, x: 320, y: 520 }
rsLookup['#bar-copy'] = barCopy
root.appendChild(barCopy)
fakeWindow.__DSH_ELEMENT_REF_BOOT__ = {
  mode: 'pick',
  session: 'sess-bar',
  rows: [
    { ref: 'draft-b-1', draftId: 'b-1', order: 1, scope: 'element', selector: '#hero-title', requirement: '一' },
    {
      ref: 'draft-b-2', draftId: 'b-2', order: 2, scope: 'element', selector: '#bar-copy', requirement: '改文案',
      adjustments: { 文本: '预览文案' }, cssAdjustments: { fontSize: '28px' },
    },
  ],
}
fakeWindow.__DSH_ELEMENT_REF_SESSION__ = 'sess-bar'
boot()
const barApi = fakeWindow.__DSH_ELEMENT_REF__
barApi.useHost(true)
const barHost = rsHosts().pop()
const barPick = (name) => rsClass(barHost, name)[0]
const barStatus = () => barPick('barStatus')
check(
  rsClass(barHost, 'refbar').length === 1 && barPick('refbar').getAttribute('role') === 'toolbar'
    && barStatus().textContent === '正在批注 · 2',
  'the floating bar appears once with the live annotation count',
  JSON.stringify({ bars: rsClass(barHost, 'refbar').length, status: barStatus() && barStatus().textContent }),
)
check(
  barCopy.textContent === '预览文案' && cssText().includes('28px'),
  'the restored preview text and styles are in place before peeking',
  JSON.stringify({ text: barCopy.textContent, css: cssText() }),
)

const barEye = barPick('barEye')
fire(barEye, 'click')
const barHiddenOk = barHost.classList.contains('tb-marks-hidden')
  && barStatus().textContent === '正在批注 · 2'
  && barEye.getAttribute('aria-pressed') === 'true'
  && barEye.getAttribute('aria-label') === '显示标注'
fire(barEye, 'click')
check(
  barHiddenOk && !barHost.classList.contains('tb-marks-hidden')
    && barEye.getAttribute('aria-pressed') === 'false' && barEye.getAttribute('aria-label') === '隐藏标注',
  'the eye hides every page mark but keeps the bar and its count, then brings them back',
  JSON.stringify({ hidden: barHiddenOk, classes: barHost.classList, label: barEye.getAttribute('aria-label') }),
)
fire(barEye, 'click')
pageClick(rsHero)
check(
  !barHost.classList.contains('tb-marks-hidden') && barStatus().textContent === '正在批注 · 2',
  'opening an annotation while marks are hidden brings the marks back',
  JSON.stringify({ classes: barHost.classList, status: barStatus().textContent }),
)

const barPeek = barPick('barPeek')
fire(barPeek, 'pointerenter')
const tipShown = barPick('barTip').style.display === 'block'
fire(barPeek, 'pointerdown', { button: 0, pointerId: 7 })
const peekOn = barHost.classList.contains('tb-peek')
const peekOriginal = barCopy.textContent === '原始文案' && cssText() === ''
fire(barPeek, 'pointerup', { button: 0, pointerId: 7 })
const peekBack = barCopy.textContent === '预览文案' && cssText().includes('28px')
check(
  tipShown && peekOn && peekOriginal,
  'holding the peek button shows the original page with preview text and rules set aside',
  JSON.stringify({ tipShown, peekOn, peekOriginal, text: barCopy.textContent, css: cssText() }),
)
check(
  peekBack && !barHost.classList.contains('tb-peek'),
  'releasing the peek button restores the preview text and rules',
  JSON.stringify({ peekBack, classes: barHost.classList, text: barCopy.textContent }),
)
fire(barPeek, 'pointerleave')

const refbar = barPick('refbar')
const barGrip = barPick('barGrip')
fire(barGrip, 'pointerdown', { button: 0, pointerId: 9, clientX: 100, clientY: 880 })
const draggingOn = refbar.classList.contains('dragging')
for (const handler of windowListeners.pointermove || []) {
  handler({ clientX: 300, clientY: 500, pointerId: 9, preventDefault() {}, stopPropagation() {} })
}
const dragPlaced = refbar.style.left === '240px' && refbar.style.top === '8px' && refbar.style.transform === 'none'
for (const handler of windowListeners.pointerup || []) {
  handler({ pointerId: 9, preventDefault() {}, stopPropagation() {} })
}
check(
  draggingOn && dragPlaced && !refbar.classList.contains('dragging') && barApi.state().barPos
    && barApi.state().barPos.left === 240 && barApi.state().barPos.top === 8,
  'dragging the grip moves the bar and keeps it inside the viewport',
  JSON.stringify({ draggingOn, dragPlaced, left: refbar.style.left, top: refbar.style.top }),
)

const barSend = barPick('barSend')
const barTrash = barPick('barTrash')
const barClose = barPick('barClose')
fire(barSend, 'click')
const sendQueued = JSON.parse(barApi.drain() || '[]')
const sendAction = sendQueued.find((entry) => entry.kind === 'toolbar')
check(
  sendQueued.length === 1 && sendAction && sendAction.body.action === 'send'
    && sendAction.body.session === 'sess-bar' && sendAction.body.count === 2
    && sendAction.body.draftIds.includes('b-1') && sendAction.body.draftIds.includes('b-2'),
  'the send button hands every annotation id of this round to the sidebar',
  JSON.stringify(sendQueued),
)
fire(barTrash, 'click')
const clearQueued = JSON.parse(barApi.drain() || '[]')
check(
  clearQueued.length === 1 && clearQueued[0].kind === 'toolbar'
    && clearQueued[0].body.action === 'clear' && clearQueued[0].body.session === 'sess-bar',
  'the bin asks the sidebar to clear this round',
  JSON.stringify(clearQueued),
)
fire(barClose, 'click')
const closeQueued = JSON.parse(barApi.drain() || '[]')
check(
  closeQueued.length === 1 && closeQueued[0].kind === 'toolbar' && closeQueued[0].body.action === 'close',
  'the close button asks the sidebar to leave annotation mode',
  JSON.stringify(closeQueued),
)

barApi.applyCommands(JSON.stringify([{ type: 'delete', ref: 'draft-b-2', session: 'sess-bar' }]))
check(
  barStatus().textContent === '正在批注 · 1' && !barSend.disabled && !barTrash.disabled,
  'removing one annotation updates the toolbar count',
  JSON.stringify({ status: barStatus().textContent, sendDisabled: barSend.disabled }),
)
barApi.applyCommands(JSON.stringify([{ type: 'delete', ref: 'draft-b-1', session: 'sess-bar' }]))
check(
  barStatus().textContent === '正在批注 · 0' && barSend.disabled && barTrash.disabled && barEye.disabled
    && barEye.getAttribute('aria-pressed') === 'false',
  'an empty round disables send, clear and hide while the bar stays available to leave',
  JSON.stringify({ status: barStatus().textContent, send: barSend.disabled, trash: barTrash.disabled, eye: barEye.disabled }),
)

// --- layering: numbers never sit on top of the editing surfaces -------------------------------
// Pins are clickable, so being on top is not just cosmetic: a badge over the bubble or the style
// panel would swallow the click aimed at the field underneath. Parse the injected stylesheet and
// keep the tiers ordered from decorations up to transient hints.
const zIndexOf = (rule) => {
  const match = source.match(new RegExp(rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{[^}]*?z-index:(\\d+)'))
  return match ? Number(match[1]) : NaN
}
const zShot = zIndexOf('.shotFrame')
const zRegion = zIndexOf('.regionBox')
const zBand = zIndexOf('.band')
const zMark = zIndexOf('.mark')
const zEdit = (source.match(/\.pill,\.panel\{z-index:(\d+)\}/) || [])[1]
const zColor = zIndexOf('.cp')
const zMenu = zIndexOf('.menu')
const zToast = zIndexOf('.toasts')
check([zShot, zRegion, zBand, zMark, Number(zEdit), zColor, zMenu, zToast].every((value) => Number.isFinite(value) && value > 0),
  'every picker layer declares its own stacking tier', JSON.stringify({ zShot, zRegion, zBand, zMark, zEdit, zColor, zMenu, zToast }))
check(zShot < zRegion && zRegion < zBand && zBand < zMark,
  'pick badges sit above the outlines and dashed frames', JSON.stringify({ zShot, zRegion, zBand, zMark }))
check(zMark < Number(zEdit) && zEdit < zColor && zColor < zMenu && zMenu < zToast,
  'numbers stay below the story bubble, style panel, colour picker, menus and hints', JSON.stringify({ zMark, zEdit, zColor, zMenu, zToast }))

process.stdout.write(failures === 0 ? '\nannotation picker: all checks passed\n' : `\nannotation picker: ${failures} check(s) failed\n`)
if (failures > 0) process.exitCode = 1
