/**
 * Interface-half smoke test: run lib/client.js under a stub module loader with a
 * tiny hook runtime, then check the registrations and the insert flow.
 *
 *   node scripts/smoke-client.mjs
 */
import { readFile } from 'node:fs/promises'

// --- a miniature React: createElement + the four hooks the panel uses -----------------
function createElement(type, props, ...children) {
  return { type, props: { ...(props || {}), children: children.length === 0 ? undefined : children.length === 1 ? children[0] : children } }
}

/** The runtime a render pass collects into; hooks delegate here through `active`. */
let active = null

const depsChanged = (a, b) => !a || !b || a.length !== b.length || a.some((value, index) => !Object.is(value, b[index]))

const React = {
  createElement,
  useState(initial) {
    const runtime = active
    const cell = runtime.state(initial)
    return [cell.value, (next) => runtime.set(cell, next)]
  },
  useRef(initial) {
    return active.ref(initial)
  },
  useEffect(fn, deps) {
    active.effect(fn, deps)
  },
  useCallback(fn, deps) {
    return active.callback(fn, deps)
  },
}

/** Render one component with a fresh hook table, settling state updates like React would. */
async function mount(Comp, props) {
  const hooks = []
  let cursor = 0
  let dirty = true
  const effects = []

  const slot = (kind, initial) => {
    const at = cursor
    cursor += 1
    if (!hooks[at] || hooks[at].kind !== kind) hooks[at] = { kind, value: initial }
    return hooks[at]
  }

  const runtime = {
    state(initial) {
      const cell = slot('state', typeof initial === 'function' ? initial() : initial)
      return cell
    },
    set(cell, next) {
      const value = typeof next === 'function' ? next(cell.value) : next
      if (Object.is(value, cell.value)) return
      cell.value = value
      dirty = true
    },
    ref(initial) {
      return slot('ref', { current: initial }).value
    },
    effect(fn, deps) {
      const at = cursor
      cursor += 1
      const previous = hooks[at]
      if (previous && previous.kind === 'effect' && !depsChanged(previous.deps, deps)) return
      // Remember the deps: without this an empty-deps effect subscribes again on every pass.
      hooks[at] = { kind: 'effect', deps, cleanup: previous && previous.cleanup }
      effects.push({ at, fn, deps, cleanup: previous && previous.cleanup })
    },
    callback(fn, deps) {
      const at = cursor
      cursor += 1
      const previous = hooks[at]
      if (previous && previous.kind === 'callback' && !depsChanged(previous.deps, deps)) return previous.value
      hooks[at] = { kind: 'callback', deps, value: fn }
      return fn
    },
  }

  function renderNode(node) {
    if (node === null || node === undefined || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map(renderNode)
    if (typeof node.type === 'function') return renderNode(node.type(node.props))
    return { ...node, props: { ...node.props, children: renderNode(node.props.children) } }
  }

  let tree = null
  let rounds = 0
  const previousRuntime = active
  active = runtime
  try {
    while (dirty) {
      rounds += 1
      if (rounds > 40) throw new Error('render loop did not settle')
      dirty = false
      cursor = 0
      effects.length = 0
      tree = renderNode({ type: Comp, props })
      for (const effect of effects) {
        if (effect.cleanup) effect.cleanup()
        const cleanup = effect.fn()
        const cell = hooks[effect.at]
        if (cell) cell.cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
      await new Promise((resolve) => process.nextTick(resolve))
      await new Promise((resolve) => setImmediate(resolve))
    }
  } finally {
    active = previousRuntime
  }
  return tree
}

function walk(node, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) {
    for (const child of node) walk(child, out)
    return out
  }
  if (typeof node !== 'object') return out
  out.push(node)
  walk(node.props && node.props.children, out)
  return out
}

function textOf(node) {
  const parts = []
  const visit = (value) => {
    if (value === null || value === undefined) return
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (typeof value === 'string' || typeof value === 'number') {
      parts.push(String(value))
      return
    }
    if (typeof value === 'object') visit(value.props && value.props.children)
  }
  visit(node)
  return parts.join(' ')
}

let failures = 0
const check = (ok, label, detail) => {
  if (ok) process.stdout.write(`  ok   ${label}\n`)
  else {
    failures += 1
    process.stdout.write(`  FAIL ${label}${detail === undefined ? '' : ` - ${detail}`}\n`)
  }
}

// --- stub the browser surface the bundle touches at load -------------------------------
const registrations = []
const seatEffects = []
const injectedScopes = []
const items = [{
  ref: 'el-1',
  page: 'http://localhost:5173/pricing',
  pageTitle: 'Pricing',
  selector: '#plan-pro > button.cta',
  tag: 'button',
  id: '',
  classes: 'cta',
  text: 'Go Pro',
  outerHTML: '<button class="cta">Go Pro</button>',
  styles: { color: 'rgb(255, 255, 255)' },
  source: 'src/components/Pricing.tsx:42:9',
  ancestors: 'main#app > section.plans > div#plan-pro',
  pickedAt: '2026-11-07T14:00:00.000Z',
}]

// Rounds the fake host is keeping open, served with every /items read.
const ledger = { orders: {}, openBatches: {} }
globalThis.fetch = async (url, options = {}) => {
  if (String(url).includes('/items')) {
    return {
      ok: true,
      status: 200,
      json: async () => ({ items, seq: 1, endpoint: 'http://127.0.0.1:59276/element-ref', orders: { ...ledger.orders }, openBatches: { ...ledger.openBatches } }),
    }
  }
  if (String(url).includes('/picker.js')) {
    return { ok: true, status: 200, text: async () => '/* picker source */' }
  }
  return { ok: true, status: 200, json: async () => ({ ok: true }) }
}
globalThis.setTimeout = () => 0
globalThis.clearTimeout = () => {}
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true, writable: true })

let loaded = null
globalThis.window = {
  __ModuleLoader__: {
    load(module) {
      loaded = module
    },
  },
}

const source = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8')
const bundleUrl = new URL('../lib/client.js', import.meta.url)
await import(`${bundleUrl.href}?smoke=${Date.now()}`).catch((error) => {
  // The bundle expects browser globals; if evaluation failed, run the same text here.
  process.stdout.write(`  note dynamic import: ${error && error.message}\n`)
})
if (!loaded) {
  const fn = new Function('window', 'navigator', source)
  fn(globalThis.window, globalThis.navigator)
}
check(loaded !== null, 'bundle registers a factory', loaded && loaded.id)
// A hot update deletes the old factory and re-arrives the same script, so registration must run
// again. A plain replay instead meets the loader's duplicate rejection: that is a no-op here, while
// a real failure still has to announce itself.
{
  const replayBoxes = []
  const replayDocument = {
    body: { appendChild(node) { replayBoxes.push(node) } },
    createElement: () => ({ style: {}, setAttribute() {}, textContent: '' }),
  }
  let replayed = 0
  const replayWindow = {
    __ModuleLoader__: {
      load() {
        replayed += 1
        throw new Error('client-modules: duplicate factory registration for "dsh-element-ref" (bundle executed twice without invalidate?)')
      },
    },
  }
  new Function('window', 'document', 'navigator', source)(replayWindow, replayDocument, {})
  check(replayed === 1, 'a re-arrival hands the registration to the loader again')
  check(replayBoxes.length === 0, 'the loader\'s duplicate rejection is a no-op, not a boot error')

  const failedBoxes = []
  const failedDocument = {
    body: { appendChild(node) { failedBoxes.push(node) } },
    createElement: () => ({ style: {}, setAttribute() {}, textContent: '' }),
  }
  new Function('window', 'document', 'navigator', source)(
    { __ModuleLoader__: { load() { throw new Error('boom') } } },
    failedDocument,
    {},
  )
  check(failedBoxes.length === 1, 'a real boot failure still reports itself')
}
check(source.includes("postJson('/clear'"), 'the dock close button clears the round on the host')
check(source.includes('cancelRound'), 'clearing the round is one named step')
check(source.includes('clearAll'), 'the page is asked to drop its pins directly')
check(source.includes('clearPageMarks'), 'the dock close both tells the host and wipes the page')
// The address-row icon is the switch: pressing it must never start a round, so the direction of
// a click comes from our own state and turning off disarms every frame.
check(source.includes('const disarmPicker'), 'turning picking off has one named step')
check(source.includes('if (here && isTabArmed(here)) {'), 'the switch asks the tab in front, not a global flag')
check(source.includes('__DSH_ELEMENT_REF_SHARED__'), 'the picking flag is shared across module reloads')
check(source.includes('const frames = allBrowserFrames()'), 'disarming reaches every sidebar tab')
check(!source.includes('injectPicker(stale'), 'a stale picker is destroyed, never replaced')
// Every sidebar tab keeps its own frame with a live picker; clearing only one left the tab in
// front armed, so the page kept highlighting after a send.
check(source.includes('function allBrowserFrames'), 'clearing looks at every sidebar browser frame')
check(source.includes('frames.push(bridgeFrame)'), 'the bridged frame is cleared even when it is not listed')
check(source.includes('if (cleared) return \'cleared\''), 'one cleared frame is enough to report a wipe')
// Chips are the sentence itself now: one native reference node, no panel, no extra row.
check(!source.includes('function chipHint'), 'the old hover hint went with the chip row')
check(source.includes("'data-element-ref': 'dock-slot'") === false, 'no second chip surface is drawn')
check(!source.includes('dockPanel'), 'the chip panel is gone')
check(!source.includes('setOpen('), 'a chip no longer opens anything')
check(source.includes('seedCursor'), 'a freshly attached page jumps to the head of the command queue')
check(source.includes("since=999999999"), 'seeding asks the host for the current head, not the history')
check(source.includes('function cardMarkup'), 'each chip rides into the draft as a wire marker the transcript paints')
check(source.includes('function ElementRefCard'), 'a user-text node paints the marker as a block, so the sentence falls on its own line')
check(source.includes("ctx.slots.inject('conversation.user.text.node'"), 'the block is registered in the transcript, not in the composer')
check(source.includes('function syncDraft'), 'one step keeps the sentence and the host rows in step')
check(source.includes('const orphanMarkerSeen = new Map()'), 'a chip restored from a saved draft is matched against the ledger')
check(source.includes('if (store.loaded) {') && source.includes('for (const row of draftMarkers(text))'), 'a marker with no row left takes its chip back out')
check(source.includes('orphanMarkerSeen.clear()'), 'switching conversations forgets the orphan count')
check(source.includes('function insertAtCaret(text)'), 'a pick is typed into the sentence where the user is')
check(source.includes("beacon('draft-insert'"), 'a marker that landed is reported')
check(!source.includes('installSendBridge'), 'the send bridge is gone: the app owns its own button')
check(!source.includes('syncSendEnabled'), 'nothing writes to the send button any more')
check(source.includes('function stripMarker'), 'deleting a marker withdraws its row')
check(source.includes('function chipLabelsOnScreen'), 'a chip sitting in the editor counts as present')
check(source.includes('chipLabel(item) === label'), 'deleting a chip retires its row')
check(source.includes("typeof face.snapshot === 'function'"), 'a cold composer still yields an insertion span')
check(!source.includes('installReferenceChip'), 'the chip goes in through the app, not through our own node')
check(source.includes("if (present.size === 0 && text === '')"), 'an emptied editor means the round went out')
check(source.includes('pickedAtOf(item) < composerEmptyAt - 1500'), 'a pick from an earlier round is dropped, not typed again')
check(source.includes('&& present.has(item.ref)) stripMarker(item)'), 'a spent chip is taken back out of the sentence')
check(source.includes("beacon('stale-drop'"), 'a dropped leftover reports itself')
check(source.includes('function scheduleAutoSend(rows)'), 'an instant pick hands the round to the app')
check(source.includes('item.send && !sentRefs.has(item.ref)'), 'only a row that asked to be sent goes out, and only once')
check(source.includes('sentRefs.add(item.ref)'), 'the auto-send is one-shot per row')
check(source.includes("beacon('auto-send'"), 'the auto-send reports what the app did')
check(!source.includes('按这条批注改。'), 'the canned sentence is gone')
check(!source.includes('细节（选择器 / HTML 快照 / 当前样式）'), 'the body never shows the user a URL')
check(source.includes("](dsh-element:'"), 'the marker names the reference the transcript parses back')
check(source.includes('finishRound'), 'a sent round clears its chips and its pins')
check(source.includes('function captureShot'), 'a picked picture is photographed, since markup carries no pixels')
check(source.includes("const wireOrder = wireCut < 0 ? refId : refId.slice(0, wireCut)"), 'a marker carries the row ref beside the number')
check(source.includes("const order = prefix ? prefix[1] : (/^\\d+$/.test(wireOrder) ? wireOrder : '')"), 'a lone card takes its number from the wire')
check(source.includes('capturePage({'), 'the crop comes from the webview itself')
check(source.includes('const fullPage = item.scope'), 'regions and elements are shot as the whole viewport, Codex style')
check(source.includes('overlayHidden(true,') && source.includes("(fullPage ? 'true' : 'false') + ',' + JSON.stringify(ref) + '):true"), 'the shot tells the picker which annotation is being photographed, to keep marks on a full page and hide everything on a crop')
check(source.includes('if (!rect || rect.width < 4 || rect.height < 4)'), 'a zero-size element is not photographed')
// 切标签页 ≠ 用户走开了：每个标签页各记一份开关。切走时图标变灰但脚本与标号留着，
// 切回来恢复；只有「被开着的那一页自己刷新」才作废那一轮。
check(source.includes('const followTabs = () => {'), 'the switch follows the visible browser tab')
check(source.includes('const on = isTabArmed(frame)'), 'each tab keeps its own switch')
check(source.includes("beacon('arm', { path: 'tab-return' })"), 'coming back to an armed tab restores the switch')
check(source.includes('if (isTabArmed(frame)) closeOnPageLoad'), 'only a reload of the armed tab ends its round')
check(source.includes('function keepArmedTabsAlive'), 'a tab left behind keeps its heartbeat')
check(source.includes("closeOnPageLoad('page-gone', frame)"), 'a page that lost its picker ends its own round')
check(source.includes("closeOnPageLoad('did-finish-load', frame)"), 'a reload ends the round before anything else')
check(source.includes("beacon('reload-off', { reason })"), 'the reload path is logged so it can be told apart from a misfire')
check(source.includes('if (version === 0) return'), 'a bare page is never silently upgraded back into picking')
check(source.includes('setTabArmed(frame, false)'), 'a reload switches off only the tab that reloaded')

const renderedPortals = []
const plugin = loaded.factory((id) => {
  if (id === 'react-dom/client') return {
    createRoot: (node) => ({
      render(el) { renderedPortals.push({ node, el }) },
      unmount() {},
    }),
  }
  if (id !== 'react') throw new Error(`unexpected require(${id})`)
  return React
})
check(plugin && Array.isArray(plugin.inject) && typeof plugin.apply === 'function', 'factory returns a cordis plugin', JSON.stringify(plugin && plugin.inject))

const ctx = {
  effect(factory) {
    return factory()
  },
  get(name) {
    if (name !== 'inputTriggers') return undefined
    return {
      registerSource(source) {
        registrations.push({ referenceSource: source })
        return () => {}
      },
    }
  },
  slots: {
    inject(seat, factory) {
      registrations.push({ seat })
      const dispose = factory()
      return () => {
        registrations.push({ seat, disposed: true })
        if (typeof dispose === 'function') dispose()
      }
    },
    register(definition, Body) {
      registrations.push({ definition, Body })
      return () => {}
    },
  },
  sidebarRightTabs: {
    register(definition) {
      registrations.push({ sidebarTab: definition })
      return () => {}
    },
  },
  sidebarRight: {
    openTab(kind) {
      registrations.push({ opened: kind })
    },
  },
  uiConversation: {
    userText: {
      register(rule) {
        registrations.push({ userTextRule: rule })
        return () => {}
      },
    },
  },
}

plugin.apply(ctx)

const seats = registrations.map((row) => row.seat).filter(Boolean)
check(seats.includes('conversation.composer.dock'), 'composer dock seat', seats.join(', '))
check(!seats.some((seat) => seat.indexOf('sidebar.right.pane') === 0), 'no sidebar page seats any more', seats.join(', '))

const bodies = registrations.filter((row) => row.definition)
check(bodies.every((row) => typeof row.Body === 'function'), 'every slot registration has a component')
check(!seats.includes('conversation.session.header.utilities'), 'no conversation header button any more')
const AREA_SLOTS = ['conversation.composer.dock', 'conversation.hero.options', 'conversation.user.text.node', 'sidebar.right.tab.menu.item']
check(
  bodies.every((row) => AREA_SLOTS.includes(row.definition.name)),
  'the plugin only registers the two composer seats, the transcript card and the browser tab menu entry',
  JSON.stringify(bodies.map((row) => row.definition.name)),
)
check(registrations.some((row) => row.userTextRule && row.userTextRule.id === 'element-ref'), 'the transcript learns the wire marker')
check(registrations.every((row) => !row.sidebarTab), 'the plugin registers no tab of its own')
check(JSON.stringify(plugin.inject) === JSON.stringify(['slots', 'sidebarRight', 'uiConversation']), 'declares its services', JSON.stringify(plugin.inject))

// --- 0.3 native surfaces: browser tab menu, chip navigation, honest web build --------------
check(source.includes("'sidebar.right.tab.menu.item'"), 'the legacy tab menu seat is still served for older versions')
check(source.includes("ctx.get('contextMenus')"), 'the 0.3 action channel is preferred when the service is up')
check(source.includes('function installTabMenu'), 'the menu entry goes through a seat or the action channel, not DOM patching')
check(source.includes('function nativeMenuItemClass'), 'the fallback row borrows the native item styling')
check(source.includes('openReference:'), 'a chip click is a navigation request, not a new pick')
check(source.includes('function installChipClick'), 'the chip click is also caught without the app hook')
check(source.includes("closest('[data-composer-chip=\"element\"]')"), 'the click fallback only claims our own chips')
check(source.includes("beacon('chip-click'"), 'the fallback reports that it handled the click')
check(source.includes('data-element-ref-card'), 'the transcript pill can be clicked back to the page')
check(source.includes('const REVEAL_SCRIPT'), 'revealing scrolls the element into view and outlines it')
check(source.includes("beacon('arm', { path: 'no-frame', webFrame: hasBrowserFrame() })"), 'the web build explains why picking cannot start')
check(source.includes('[{ params: { url: address } }'), 'opening the browser tab prefers the 0.3 parameter shape')

const referenceSource = registrations.find((row) => row.referenceSource)
check(!!referenceSource, 'the @element source is registered with the trigger service')

const tabMenuRow = registrations.find((row) => row.definition && row.definition.name === 'sidebar.right.tab.menu.item')
check(!!tabMenuRow, 'the tab menu entry is registered', JSON.stringify(registrations.filter((row) => row.definition).map((row) => row.definition.name)))
check(tabMenuRow && tabMenuRow.definition.id === 'dsh-element-ref:tab-menu', 'the entry has a namespaced id')
const TabMenuPick = tabMenuRow && tabMenuRow.Body
check(typeof TabMenuPick === 'function', 'the tab menu entry has a component')
check(TabMenuPick({ tab: { kind: 'conversation' } }) === null, 'the entry only appears for the browser tab')
let tabDismissed = 0
const tabItem = TabMenuPick({ tab: { kind: 'browser' }, dismiss: () => { tabDismissed += 1 } })
check(tabItem && tabItem.props && tabItem.props.role === 'menuitem' && tabItem.props.type === 'button', 'the entry is a native menu item')
check(tabItem && tabItem.props.children === '拾取元素', 'the entry says what it does')
tabItem.props.onClick({ stopPropagation() {} })
check(tabDismissed === 1, 'choosing the entry closes the menu')

// --- chips belong to the conversation they were picked in --------------------------------
const clientSource = source
check(clientSource.includes('function ownsSession'), 'chips know their owning conversation')
check(clientSource.includes('function visibleItems(sessionId)'), 'the chip list is scoped by conversation')
check(clientSource.includes('visibleItems(visibleSessionId())'), 'the row and the send button read the live conversation')
// The button belongs to React: a `disabled` written from here survives every re-render that
// keeps the prop false, so the composer stays dead until a reload (0.10.1 regression).
check(!/\.disabled\s*=\s*true/.test(clientSource), 'the send gate never disables the app owned button')
check(clientSource.includes('composerEditable(onScreenCard())'), 'the draft is read from the card on screen')
check(clientSource.includes('if (owner && !entry.body.session) entry.body.session = owner'), 'a pick reports the conversation it happened in')
check(clientSource.includes('SHARED_ROOT.inputs'), 'the composer registry survives a hot update')
check(clientSource.includes('inputs.get(sessionId) !== actions) inputs.set(sessionId, actions)'), 'a mounted seat registers its composer on render')
check(clientSource.includes("return legacySession !== '' && me === legacySession"), 'untagged annotations stop at the first conversation')
check(clientSource.includes("const NEW_TASK_KEY = 'new-task'"), 'a task without an id gets its own bucket instead of borrowing the last one')
check(clientSource.includes('if (!sessionId && actions) loose.actions = actions'), 'an unnamed composer still hands the send path its face')
check(clientSource.includes('if (key === \'new-task\' && loose.actions) return loose.actions'), 'the unnamed bucket sends through the loose composer')
check(clientSource.includes("postJson('/reassign', { from: NEW_TASK_KEY, to: sid })"), 'the unnamed bucket is re-homed once the task gets a real id')
check(clientSource.includes('function insertAtCaret(text)'), 'the hero composer is typed into its own editor')
check(clientSource.includes("document.execCommand('insertText', false, text)"), 'the markers are typed like a keystroke, so the editor keeps them')
check(clientSource.includes('function writeDraftText(text)'), 'taking a marker back out is one named step')
check(
  (clientSource.match(/void finishRound\(gone\)/g) || []).length === 1,
  'an emptied editor spends the round exactly once',
)
check(clientSource.includes('function stripAllMarkers'), 'clearing the round clears the sentence too')
// --- the hero composer names its own conversation ----------------------------------------
// The app paints the id on the area that holds the composer and draws no session slot there,
// so the pick has to read the id off the page before it can reach for a chip verb.
check(clientSource.includes('data-conversation-session'), 'the composer area itself says which conversation it is')
check(
  clientSource.indexOf('const areaId = areaSessionId(card)') < clientSource.indexOf('seat = card.querySelector'),
  'the area wins over a seat marker inside the card',
)
check(
  clientSource.includes("lower === 'undefined' || lower === 'null'"),
  'a stringified empty id is not a conversation',
)
check(clientSource.includes("conversation.hero.options"), 'the hero row gets its own seat')
check(
  clientSource.includes("beacon('hero-bridge'"),
  'a build without that slot reports itself instead of failing the plugin',
)
// The id lookup is not the only documented route to a Session scope: a binding carries the very
// ctx the app passes around, and a task opened a moment ago may answer only that one.
check(
  clientSource.includes("via = 'binding'"),
  'a session that the id lookup cannot reach is still reached through its binding',
)
check(
  /try \{ actx = sessions\.scope\(sessionId\) \|\| undefined \} catch \(error\) \{ actx = undefined \}/.test(clientSource),
  'a throwing id lookup still lets the binding route try',
)
// The face asks its own editor for the caret, so a pick lands in a composer that never mounted a
// seat (the hero row). The actions a seat captured stay as the fallback only.
check(clientSource.includes('capture: () => {'), 'the face can note its own insertion point')
check(
  clientSource.indexOf("let captureVia = 'face'") < clientSource.indexOf("captureVia = 'actions'") &&
    clientSource.indexOf('face.capture()') < clientSource.indexOf("captureVia = 'actions'"),
  'the face is asked before the seat-captured actions',
)
check(!clientSource.includes("why: 'no-actions'"), 'a composer without captured actions still gets a chip')
check(clientSource.includes("beacon('chip-span', { ok: true, via: captureVia"), 'the capture route is on the record')
// --- a pick waits for its composer before it degrades to plain text ----------------------
check(clientSource.includes('const CHIP_GRACE_MS = 2000'), 'a named conversation waits for its own chip rail')
check(clientSource.includes("beacon('chip-wait'"), 'the wait is on the record')
check(clientSource.includes("beacon('chip-degrade'"), 'the degrade is on the record too')
check(clientSource.includes("if (placed === 'wait') continue"), 'waiting does not spend one of the three attempts')
check(
  clientSource.includes("if (!key || key === NEW_TASK_KEY) return insertMarker(item) ? 'text' : false"),
  'an unnamed composer degrades at once instead of holding the draft empty',
)
// --- spans are counted in the draft's own units, where a chip is one character -----------
check(clientSource.includes('function draftUnitWalk'), 'the composer is counted in draft units')
check(clientSource.includes('function draftLengthIn'), 'the end of the draft is measured, not assumed')
check(
  clientSource.includes("String(editable.tagName || '').toUpperCase() === 'TEXTAREA'"),
  'a textarea is measured by its value, which is already made of draft units',
)
check(clientSource.includes('for (const ref of refs) chipGrace.delete(ref)'), 'a sent round forgets its waits')
check(clientSource.includes("hasAttribute('data-composer-chip')"), 'a chip counts as one character, never as its label')
check(
  !clientSource.includes('Math.min(at, snapshot.draft.length)'),
  'a rebuilt span no longer measures the clipboard projection',
)
// --- taking one marker out must not take the chips beside it with it ---------------------
check(clientSource.includes('function findMarkerSpan'), 'a marker is located in the composer itself')
check(clientSource.includes('function spliceMarker'), 'and spliced out on its own span')
check(clientSource.includes("beacon('marker-splice'"), 'the splice reports what it did')
check(
  clientSource.indexOf('if (spliceMarker(wanted)) return true') > 0,
  'the splice comes before the whole draft rewrite',
)
check(!clientSource.includes('defaultLead'), 'the auto-written prompt is gone')
check(!clientSource.includes('按这条批注改'), 'the canned sentence is gone')
check(clientSource.includes('async function discardItem'), 'a chip can be dropped on its own')
check(!clientSource.includes('dropAbandonedRound'), 'stopping the picker leaves unsent chips alone')
check(clientSource.includes("beacon('restore-layer'"), 'the read-only pin layer reports what it drew')
check(!clientSource.includes('function DockRow'), 'the old chip row is gone for good')
check(!clientSource.includes('function mountDock'), 'nothing is mounted above the input any more')
check(clientSource.includes('function installSessionSync()'), 'session bookkeeping runs without UI')

// --- the composer seat is a hidden marker; the chip row is the visible surface ---------
const actions = {
  captureInsertion: () => ({ draftRev: 3 }),
  insertText() { return true },
}
const bridge = bodies.find((row) => row.definition.name === 'conversation.composer.dock').Body
const bridgeNode = await mount(bridge, { sessionId: 's1', inputActions: actions })
check(
  bridgeNode !== null && bridgeNode.props && bridgeNode.props['data-element-ref'] === 'seat',
  'the composer seat leaves a hidden marker naming its conversation',
)
check(
  bridgeNode !== null && bridgeNode.props && bridgeNode.props['data-session'] === 's1',
  'the marker carries the session id the send path reads',
)

// --- prompt assembly, the only thing a send can produce -------------------------------
const { buildPrompt, buildFinalPrompt, chipTipText, detectSpanOf, chipOccurrenceOf, orphanMarkersIn } = plugin.__test
check(
  chipTipText({ requirement: '把按钮改成蓝色', comment: 'ignored' }) === '把按钮改成蓝色',
  'a hovering chip reveals the note the user wrote',
)
check(chipTipText({ requirement: '', comment: '  两行\n注释  ' }) === '两行 注释', 'the note is flattened to one readable line')
check(chipTipText({ tag: 'button', order: 2 }) === '', 'a pick without a note stays quiet')
check(
  JSON.stringify(detectSpanOf([{ offset: 0, length: 10 }], { offset: 12, length: 3 })) === JSON.stringify({ start: 3, end: 4 }),
  'a chip behind another chip loses the clipboard length it added',
)
check(
  JSON.stringify(detectSpanOf([{ offset: 0, length: 5 }, { offset: 5, length: 4 }], { offset: 9, length: 3 })) === JSON.stringify({ start: 2, end: 3 }),
  'every chip before the target collapses to one placeholder',
)
check(
  JSON.stringify(detectSpanOf([{ offset: 20, length: 6 }], { offset: 4, length: 2 })) === JSON.stringify({ start: 4, end: 5 }),
  'chips after the target do not shift it',
)
check(
  chipOccurrenceOf([{ source: 'element', ref: '1~draft-a' }, { source: 'element', ref: '2~draft-b' }], 'draft-b').ref === '2~draft-b',
  'an orphaned chip is found by its ledger ref',
)
check(
  chipOccurrenceOf([{ source: 'reference', ref: '1~draft-a' }], 'draft-a') === undefined,
  'another source’s chip is never treated as ours',
)
check(
  chipOccurrenceOf([{ source: 'element', ref: '1~draft-a' }], 'draft-x') === undefined,
  'a ref with no chip on screen deletes nothing',
)
// --- a chip restored by the app's draft, with no ledger row left behind it --------------
const orphanSeen = new Map()
const orphanDraft = '@[<p> 1](dsh-element:1~gone) 和 @[<h1> 2](dsh-element:2~live)'
const liveOnly = (ref) => ref === 'live'
check(
  orphanMarkersIn(orphanDraft, liveOnly, orphanSeen, 4).length === 0,
  'a marker with no row waits a few ticks before its chip is taken out',
)
check(
  orphanMarkersIn(orphanDraft, liveOnly, orphanSeen, 4).length === 0
    && orphanMarkersIn(orphanDraft, liveOnly, orphanSeen, 4).length === 0
    && JSON.stringify(orphanMarkersIn(orphanDraft, liveOnly, orphanSeen, 4)) === '["gone"]',
  'the fourth tick hands the lost chip to the cleanup',
)
check(orphanSeen.size === 0, 'the counter forgets a chip it just dropped')
check(
  orphanMarkersIn(orphanDraft, () => true, orphanSeen, 4).length === 0 && orphanSeen.size === 0,
  'a row that is still in the ledger keeps its chip and resets the count',
)
check(
  orphanMarkersIn('@[<p> 1](dsh-element:1) 和 @[<p> 2](dsh-element:9)', () => false, orphanSeen, 1).length === 0,
  'a marker without a ref is left to the old rail, never guessed',
)
check(
  JSON.stringify(orphanMarkersIn('@[<p> 1](dsh-element:9~dead)', () => false, orphanSeen, 1)) === '["dead"]',
  'a one-tick wait drops the chip at once when no guard is needed',
)
const oneText = buildPrompt(items[0], false)
check(oneText.includes('#plan-pro > button.cta'), 'scoped request names the selector')
check(oneText.includes('只修改下面这一个元素'), 'scoped request limits the blast radius')
check(oneText.includes('<button class="cta">Go Pro</button>'), 'scoped request carries the element snapshot')
check(oneText.includes('src/components/Pricing.tsx:42:9'), 'scoped request carries the source clue')
check(oneText.trimEnd().endsWith('修改要求：'), 'request leaves a place for the user requirement')
const bareText = buildPrompt({ ...items[0], requirement: '', comment: '', adjustments: {} }, false)
check(bareText.includes('我的要求：未填写（仅标记元素）'), 'a bare pick says the ask was left blank', bareText.slice(-120))
check(!buildPrompt({ ...items[0], requirement: '标题再大一点' }, false).includes('未填写（仅标记元素）'), 'a written ask is never marked blank')
const bareRegion = buildPrompt({ ...items[0], scope: 'region', tag: 'region', requirement: '', comment: '', adjustments: {} }, false)
check(bareRegion.includes('我的要求：未填写（仅标记区域）'), 'a bare region is named as a region', bareRegion.slice(-120))
const barePage = buildPrompt({ ...items[0], scope: 'page', tag: 'page', requirement: '', comment: '', adjustments: {} }, false)
check(barePage.includes('我的要求：未填写（仅标记页面）'), 'a bare page is named as a page', barePage.slice(-120))

const styleOnly = buildPrompt(items[0], true)
check(styleOnly.includes('只调整下面这个元素的视觉样式'), 'style-only variant')

// The card headline carries the one source clue that tells the user which file this is, and
// nothing more: the rest of the hint stays in the message block.
const { shortSource, quoteTextFor } = plugin.__test
check(shortSource({ source: 'react /src/components/Hero.tsx:12:5 | react-comp Hero < App' }) === 'Hero.tsx:12', 'react hint shortens to file:line', shortSource({ source: 'react /src/components/Hero.tsx:12:5' }))
check(shortSource({ source: 'vue /src/App.vue (App)' }) === 'App.vue', 'vue hint shortens to the file')
check(shortSource({ source: 'src/components/Pricing.tsx:42:9' }) === 'Pricing.tsx:42', 'a bare path still shortens')
check(shortSource({ source: 'data-testid=hero' }) === '', 'a test id is not a source file')
check(shortSource({}) === '' && shortSource({ source: '' }) === '', 'no hint, no suffix')
check(quoteTextFor(items[0], false, 0).startsWith('<button class="cta"> 文本“Go Pro”（Pricing.tsx:42）'), 'the card headline ends with the source file', quoteTextFor(items[0], false, 0))
const pageRow = quoteTextFor({ scope: 'page', tag: 'page', text: '首页', source: 'react /src/pages/Home.tsx:1:1' }, false, 0)
check(!pageRow.includes('Home.tsx'), 'a page annotation shows no source file', pageRow)

// A named object (data-dsh-annotatable) is called by its name on the card and in the block.
const namedRow = { ...items[0], name: '销量图' }
check(quoteTextFor(namedRow, false, 0).startsWith('「销量图」<button class="cta">'), 'the card names the object first', quoteTextFor(namedRow, false, 0))
check(buildPrompt(namedRow, false).includes('对象名：销量图'), 'the block names the object for the model')

// --- an element inside a same-origin iframe, and a border the preview could not show ---------
{
  const frameRow = {
    ...items[0], frame: { selector: 'iframe#story', page: 'http://127.0.0.1:3210/iframe.html', title: 'Story', src: '/iframe.html' },
    previewLimits: '边框预览在上、左边被页面样式压住，其余 2 条边已生效',
  }
  const frameBlock = buildPrompt(frameRow, false)
  check(frameBlock.includes('所在框架：iframe#story（src=/iframe.html，框架内页面“Story”）→ 上面的选择器要到这个框架里的页面去找'), 'a frame pin tells the model which iframe the selector lives in', frameBlock)
  check(frameBlock.indexOf('所在框架：') > frameBlock.indexOf('元素选择器：') && frameBlock.indexOf('所在框架：') < frameBlock.indexOf('元素：'), 'the frame line sits right under the selector')
  check(frameBlock.includes('预览受限：边框预览在上、左边被页面样式压住，其余 2 条边已生效'), 'a locked border is spelled out for the model', frameBlock)
  check(frameBlock.indexOf('预览受限：') > frameBlock.indexOf('我的要求：'), 'the limit comes after the request')
  const plainBlock = buildPrompt({ ...items[0], frame: null, previewLimits: '' }, false)
  check(!plainBlock.includes('所在框架：') && !plainBlock.includes('预览受限：'), 'top-page rows carry neither line', plainBlock)
}

// --- the model's page reads: a self-contained script the renderer runs in the visible tab -----
{
  const { inspectScript, runJobInFrame } = plugin.__test
  check(typeof inspectScript === 'function' && typeof runJobInFrame === 'function', 'the inspect script and runner are exposed')
  check(source.includes("ctx.effect(() => installJobPoller()"), 'the job poller is installed with the plugin')
  const live = {
    color: 'rgb(162, 87, 87)', 'font-size': '14px', 'font-weight': '600', padding: '12px 16px',
    'background-color': 'rgba(47, 107, 255, 0.5)', 'border-radius': '8px', margin: '0px auto',
  }
  const el = {
    tagName: 'BUTTON', id: 'cta-button', className: 'cta', textContent: 'Go Pro now', innerText: 'Go Pro now',
    outerHTML: '<button class="cta" data-dsh-element-ref="1" data-element-ref-pin="p1">Go Pro now</button>',
    getBoundingClientRect: () => ({ x: 10.4, y: 20.6, width: 100, height: 40 }),
    getAttribute: () => '',
  }
  const others = { ...el, textContent: 'Basic', innerText: 'Basic' }
  const sheet = { textContent: '[data-element-ref-pin="p1"]{color:red !important}' }
  const sheetBefore = sheet.textContent
  const document = {
    title: 'Pricing',
    querySelectorAll: (selector) => {
      if (selector === 'a[') throw new SyntaxError(`'${selector}' is not a valid selector`)
      return { '#plan-pro > button.cta': [el], '.hero h1': [], '.many': [others, el], '#element-ref-rules': sheet ? [sheet] : [] }[selector] || []
    },
    getElementById: (id) => (id === 'element-ref-rules' ? sheet : null),
    createElement: () => ({ style: {}, parentNode: null }),
    body: { appendChild(node) { node.parentNode = { removeChild() {} } } },
  }
  const getComputedStyle = (node) => (node === el
    ? { getPropertyValue: (key) => live[key] || '' }
    : { color: 'rgb(255, 0, 0)', getPropertyValue: (key) => live[key] || '' })
  const read = (job) => JSON.parse(new Function('document', 'getComputedStyle', 'location', 'innerWidth', 'innerHeight', `return ${inspectScript(job)}`)(
    document, getComputedStyle, { href: 'http://localhost:5173/pricing' }, 1280, 800,
  ))

  const resolved = read({ type: 'inspect', selector: '#plan-pro > button.cta', expect: null })
  check(resolved.ok === true && resolved.found === true && resolved.count === 1 && resolved.tag === 'button' && resolved.classes === 'cta', 'resolve reads the matched element', JSON.stringify(resolved).slice(0, 200))
  check(resolved.text === 'Go Pro now' && resolved.page === 'http://localhost:5173/pricing' && resolved.viewport.width === 1280, 'resolve reads the text and the page')
  check(resolved.outerHTML === '<button class="cta">Go Pro now</button>', 'the snapshot drops the picker\'s own attributes', resolved.outerHTML)
  check(JSON.stringify(resolved.rect) === JSON.stringify({ x: 10, y: 21, width: 100, height: 40 }) && resolved.styles['font-size'] === '14px' && resolved.styles.margin === '0px auto', 'resolve rounds the box and keeps every computed value')
  // The element's own DOM id must not be called `id`: the answer is wrapped with the job envelope's
  // id, and a page id like “chat-submit-button” would overwrite it (Number() → NaN, tool times out).
  check(resolved.elementId === 'cta-button' && resolved.id === undefined, 'the page id travels as elementId, not as the envelope id', JSON.stringify({ elementId: resolved.elementId, id: resolved.id }))
  check(source.includes('{ ...answer, id: job.id }'), 'the renderer posts the job id last')
  check(resolved.preview === true && sheet.textContent === sheetBefore, 'the preview sheet is lifted for the read and put back', sheet.textContent)

  const missing = read({ type: 'inspect', selector: '.hero h1', expect: null })
  check(missing.ok === true && missing.found === false && missing.count === 0, 'a resolve that matches nothing is still an answer', JSON.stringify(missing))
  const invalid = read({ type: 'inspect', selector: 'a[', expect: null })
  check(invalid.ok === false && /invalid selector/.test(invalid.error), 'a bad selector is reported, not thrown', JSON.stringify(invalid))

  const good = read({ type: 'inspect', selector: '#plan-pro > button.cta', expect: { styles: { color: '#a25757', 'font-size': '14px', padding: '12px 16px', 'font-weight': '600', 'background-color': '#2f6bff80', 'border-radius': '8px', margin: '0 auto' }, text: 'Pro', count: 1 } })
  check(good.ok === true && good.checks.every((c) => c.ok), 'verify passes the asked values in any spelling', JSON.stringify(good.checks))
  const bad = read({ type: 'inspect', selector: '#plan-pro > button.cta', expect: { styles: { color: '#000' }, text: 'Basic', count: 2 } })
  check(bad.ok === false && bad.checks.length === 3 && bad.checks.every((c) => !c.ok), 'verify fails a wrong colour, copy and count', JSON.stringify(bad.checks))
  check(bad.checks[0].actual === 'rgb(162, 87, 87)', 'a failed check shows what the page computes', bad.checks[0].actual)
  const named = read({ type: 'inspect', selector: '#plan-pro > button.cta', expect: { styles: { color: 'red' } } })
  check(named.ok === false && named.checks[0].actual === 'rgb(162, 87, 87)', 'a named colour is compared as a colour', JSON.stringify(named.checks))
  const absent = read({ type: 'inspect', selector: '.hero h1', expect: { styles: { color: 'red' } } })
  check(absent.ok === false && absent.checks[0].kind === 'count' && absent.checks[0].actual === 0 && /matches nothing/.test(absent.error), 'a verify against nothing fails with the count', JSON.stringify(absent))
  const picked = read({ type: 'inspect', selector: '.many', pickText: 'now', expect: { count: 2 } })
  check(picked.ok === true && picked.count === 2 && picked.text === 'Go Pro now', 'pickText chooses the match carrying the text', JSON.stringify(picked))

  const frame = { executeJavaScript: async (script) => new Function('document', 'getComputedStyle', 'location', 'innerWidth', 'innerHeight', `return ${script}`)(document, getComputedStyle, { href: 'http://localhost:5173/pricing' }, 1280, 800) }
  const realTimeout = globalThis.setTimeout
  globalThis.setTimeout = (fn) => { Promise.resolve().then(fn); return 0 }
  try {
    const retried = await runJobInFrame(frame, { selector: '#plan-pro > button.cta', expect: { styles: { color: 'red' } }, retries: 2, interval: 100 })
    check(retried.ok === false && retried.attempt === 3, 'a failing verify is re-read retries times', JSON.stringify(retried).slice(0, 120))
    const first = await runJobInFrame(frame, { selector: '#plan-pro > button.cta', expect: { styles: { color: '#a25757' } }, retries: 4, interval: 100 })
    check(first.ok === true && first.attempt === 1, 'a passing verify stops at the first read', JSON.stringify(first).slice(0, 120))
    const broken = await runJobInFrame({ executeJavaScript: async () => { throw new Error('webview gone') } }, { selector: 'x' })
    check(broken.ok === false && /did not answer/.test(broken.error), 'a tab that cannot be read is reported', broken.error)
  } finally {
    globalThis.setTimeout = realTimeout
  }
}

// --- several annotations travel as one ordered request --------------------------------
items[0].order = 1
items.push({
  ref: 'el-2',
  order: 2,
  page: 'http://localhost:5173/pricing',
  pageTitle: 'Pricing',
  selector: 'section.plans > h1',
  tag: 'h1',
  text: '价格',
  order: 2,
  requirement: '标题再大一点',
  adjustments: { 字号: '64px', 文本颜色: '#111111' },
  pickedAt: '2026-11-07T14:00:05.000Z',
})
const batchOrdered = items.slice().sort((a, b) => a.order - b.order)
const batch = buildPrompt(batchOrdered, false)
check(batch.includes('只修改下面这几处元素'), 'batch request says several places')
check(batch.indexOf('【第 1 处】') < batch.indexOf('【第 2 处】'), 'sections follow annotation order')
check(batch.includes('要改成：') && batch.includes('字号：64px'), 'style adjustments travel with the request')
check(batch.includes('我的要求：标题再大一点'), 'each annotation keeps its own comment')

// Deleting the copy reads as an instruction, not as an empty row.
const cleared = buildPrompt([{ ...items[0], adjustments: { 文本: '' } }], false)
check(cleared.includes('文本：清空'), 'a cleared copy is spelled out in the request')

const typed = buildFinalPrompt(batchOrdered, '顺便把间距收一收')
check(typed.startsWith(batch), 'typed text rides behind the chips, never inside them')
check(typed.trimEnd().endsWith('顺便把间距收一收'), 'typed text closes the message')

// --- a page draft carries its intent in `comment`, not `requirement` -------------------
const savedItems = items.slice()
items.length = 0
items.push({
  ref: 'draft-d1',
  draftId: 'd1',
  draft: true,
  order: 1,
  page: 'https://kanxue.netlify.app/',
  pageTitle: 'Elia — 个人作品集',
  selector: '#hero-name',
  tag: 'h1',
  text: 'Elia',
  comment: '变大',
  adjustments: {},
})
const draftItem = {
  ref: 'draft-d1',
  draftId: 'd1',
  draft: true,
  order: 1,
  page: 'https://kanxue.netlify.app/',
  pageTitle: 'Elia — 个人作品集',
  selector: '#hero-name',
  tag: 'h1',
  text: 'Elia',
  comment: '变大',
  adjustments: {},
}
const draftText = buildPrompt(draftItem, false)
check(draftText.includes('我的要求：变大'), 'a half-written annotation still reaches the request', draftText.slice(-80))
check(!source.includes("'页面里'"), 'the half-written badge left with the chip panel')
items.length = 0
for (const row of savedItems) items.push(row)

// --- 区域批注（Shift 框选）在提示词里是一片地方，不是某个元素 ------------------------
const regionItem = {
  ref: 'draft-r1',
  draftId: 'r1',
  draft: true,
  order: 1,
  scope: 'region',
  page: 'https://kanxue.netlify.app/',
  pageTitle: 'Elia — 个人作品集',
  selector: '',
  tag: 'region',
  text: '留白太多',
  rect: { left: 100, top: 120, width: 220, height: 140, right: 320, bottom: 260 },
  ancestors: 'main > section',
  comment: '这一块留白太多了',
  adjustments: {},
}
const regionText = buildPrompt(regionItem, false)
check(regionText.includes('<region> 220×140 区域（页面 100,120 - 320,260）'), 'a region row is told as a box, not an element', regionText.slice(0, 120))
check(regionText.includes('区域内容：留白太多'), 'a region row carries the words inside the box')
check(!regionText.includes('元素选择器：'), 'a region row has no selector')

// --- the picker itself offers the annotation UI ---------------------------------------
const pickerSource = await readFile(new URL('../lib/picker.js', import.meta.url), 'utf8')
check(
  pickerSource.includes("'正在批注 · ' + count") && pickerSource.includes('function buildToolbar()')
    && !clientSource.includes('正在批注 · '),
  'the picker builds the floating toolbar and the sidebar only answers its toolbar actions',
)
const clientPinApi = Number((clientSource.match(/const PICKER_API = (\d+)/) || [])[1] || 0)
const servedPinApi = Number(/^\s*version:\s*(\d+)\s*,/m.exec(pickerSource)?.[1] || 0)
check(clientPinApi > 0 && servedPinApi === clientPinApi, 'the served picker and the client speak the same pin API', `${servedPinApi} vs ${clientPinApi}`)
check(!clientSource.includes("source.includes('正在批注')") && clientSource.includes('Number(served[1]) < PICKER_API'),
  'a fresh picker is not mistaken for an outdated cached script')
check(!pickerSource.includes("className = 'bar'"), 'the old bottom pill is gone')
check(!pickerSource.includes('这一处怎么改'), 'picker no longer uses the single-pick card')
for (const label of ['文本', '文本颜色', '背景', 'Opacity', '字体', '字号', '字重', '边框圆角', '边框颜色', '边框宽度', '宽度', '高度', '内边距', '外边距']) {
  check(pickerSource.includes(`'${label}'`), `style field: ${label}`)
}
check(pickerSource.includes('order: mark.order'), 'the picker tags every annotation with its order')
check(pickerSource.includes('function selectRegion'), 'the picker can pin a dragged region')
check(pickerSource.includes("scope: 'region'"), 'a region mark is its own scope')
check(pickerSource.includes('function onRegionMove'), 'the drag draws a live band')
check(source.includes("item.scope === 'region'"), 'the client knows how to describe a region row')
check(pickerSource.includes('adjustments: mark.adjustments'), 'the picker reports the style adjustments')
check(pickerSource.includes('comment: mark.comment'), 'the picker reports the comment')

// A session with no captured composer must not touch anyone else's draft.
check(source.includes('inputs.get(sessionId)'), 'insertion only targets a session the dock has captured')

// --- picking from the sidebar browser's address row -----------------------------------
let injected = null
let injectCount = 0
let destroyed = 0
const page = { armed: false }
const PAGE_URL = 'https://example.test/'
const frames = [{
  getURL: () => PAGE_URL,
  getBoundingClientRect: () => ({ width: 900, height: 700, top: 40, left: 0, right: 1200 }),
  executeJavaScript(source) {
    // Every probe asks whether the page still holds a live picker, in one of two shapes: the
    // one-liner used before, or the ARMED_PROBE function that also understands older pickers.
    // The veto flag is poked before every injection; it is not an install.
    if (source.indexOf('__DSH_ELEMENT_REF_OFF__') !== -1) return Promise.resolve(true)
    if (source === 'String(location.href)') return Promise.resolve(PAGE_URL)
    // The restore pass reads what is installed as JSON. The stand-in page only ever runs the
    // interactive picker, so report it that way.
    if (source.indexOf('JSON.stringify({mode:') !== -1) {
      return Promise.resolve(page.armed ? JSON.stringify({ mode: 'pick', installed: true, version: 155 }) : '')
    }
    if (source.indexOf('!!') === 0) return Promise.resolve(page.armed)
    if (source.indexOf('typeof h.destroy') !== -1) return Promise.resolve(page.armed)
    if (source.indexOf('__DSH_ELEMENT_REF__.destroy') !== -1 || source.indexOf('h&&typeof h.destroy') !== -1) {
      destroyed += 1
      page.armed = false
      return Promise.resolve(source.indexOf('"destroyed"') !== -1 ? 'destroyed' : true)
    }
    injected = source
    injectCount += 1
    page.armed = true
    return Promise.resolve(true)
  },
  addEventListener() {},
}]

function fakeElement(tag) {
  const handlers = {}
  const attrs = {}
  const element = {
    tagName: tag,
    style: {},
    children: [],
    parentNode: null,
    setAttribute(name, value) { attrs[name] = String(value) },
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null },
    appendChild(child) {
      element.children.push(child)
      child.parentNode = element
      return child
    },
    insertBefore(child, ref) {
      const index = ref ? element.children.indexOf(ref) : -1
      if (index === -1) element.children.unshift(child)
      else element.children.splice(index, 0, child)
      child.parentNode = element
      return child
    },
    removeChild(child) {
      element.children = element.children.filter((row) => row !== child)
      child.parentNode = null
    },
    addEventListener(type, handler) { handlers[type] = handler },
    removeEventListener() {},
    click() { if (handlers.click) handlers.click({ preventDefault() {} }) },
    getBoundingClientRect: () => ({ width: 300, height: 300, top: 40, left: 900, right: 1200 }),
  }
  Object.defineProperty(element, 'nextElementSibling', {
    get() {
      const parent = element.parentNode
      if (!parent) return null
      const at = parent.children.indexOf(element)
      if (at === -1) return null
      return parent.children[at + 1] || null
    },
  })
  Object.defineProperty(element, 'previousSibling', {
    get() {
      const parent = element.parentNode
      if (!parent) return null
      const at = parent.children.indexOf(element)
      if (at <= 0) return null
      return parent.children[at - 1] || null
    },
  })
  return element
}

const bodyElement = fakeElement('body')
const composerCard = fakeElement('div')

// The address row the plugin docks into: [back][addressBox > input][external]
const toolbarRow = fakeElement('div')
const addressBox = fakeElement('div')
const addressInput = fakeElement('input')
const externalTool = fakeElement('button')
toolbarRow.appendChild(fakeElement('button'))
toolbarRow.appendChild(addressBox)
addressBox.appendChild(addressInput)
toolbarRow.appendChild(externalTool)
toolbarRow.querySelector = (selector) => {
  const sel = String(selector)
  if (sel.indexOf('addressBox') !== -1) return addressBox
  return sel.indexOf('input') !== -1 ? addressInput : null
}

// 定时任务页那种工具条：同样带 toolbar 类名和一个搜索框，但不是地址行。
const searchRow = fakeElement('form')
const searchInput = fakeElement('input')
searchRow.appendChild(searchInput)
searchRow.querySelector = (selector) => (String(selector).indexOf('input') !== -1 ? searchInput : null)

globalThis.document = {
  body: bodyElement,
  createElement: (tag) => fakeElement(tag),
  createElementNS: (_namespace, tag) => fakeElement(tag),
  querySelectorAll: (selector) => {
    const text = String(selector)
    if (text.indexOf('toolbar') !== -1) return [searchRow, toolbarRow]
    // The chip row asks which composer is on screen; one card is mounted here.
    if (text.indexOf('data-composer-card') !== -1) return [composerCard]
    if (text.indexOf('data-element-ref="seat"') !== -1) return []
    return frames
  },
  querySelector: (selector) => {
    const text = String(selector)
    if (text.indexOf('data-composer-card') !== -1) return composerCard
    if (text.indexOf('data-element-ref="seat"') !== -1) return null
    return null
  },
}
globalThis.setInterval = () => 0
globalThis.clearInterval = () => {}

// --- which conversation a pick belongs to, decided the way the app decides it --------------
// A brand-new task draws no session slot around the hero composer, so the area itself is the
// only honest source. These are the DOM shapes a pick can meet, in the order it must prefer them.
const { visibleOwner, areaSessionId } = plugin.__test
const areaNode = fakeElement('div')
areaNode.setAttribute('data-conversation-session', 'sess-abc')
const seatMarker = fakeElement('span')
seatMarker.setAttribute('data-element-ref', 'seat')
seatMarker.setAttribute('data-session', 'sess-seat')
const originalClosest = composerCard.closest
const originalInCard = composerCard.querySelector
composerCard.closest = (selector) => (selector === '[data-conversation-session]' ? areaNode : null)
composerCard.querySelector = () => seatMarker
const painted = visibleOwner()
check(
  painted.from === 'area' && painted.sessionId === 'sess-abc',
  'the id painted on the composer area is the one a pick uses',
)
check(
  areaSessionId(composerCard) === 'sess-abc',
  'the area answers with the conversation it belongs to',
)
areaNode.setAttribute('data-conversation-session', 'undefined')
check(areaSessionId(composerCard) === '', 'a stringified empty id is not a conversation')
check(
  visibleOwner().from === 'seat' && visibleOwner().sessionId === 'sess-seat',
  'without a usable area id the seat marker still names the conversation',
)
delete areaNode.getAttribute
check(visibleOwner().from === 'seat', 'an area without the attribute falls through to the seat')
composerCard.querySelector = () => null
const unmarked = visibleOwner()
check(
  unmarked.from === 'no-seat' && unmarked.key === 'new-task',
  'a composer with no id anywhere is the unnamed task, never the last conversation',
)
// Seats for other conversations stay mounted behind the visible one; that must not make this
// nameless composer belong to whichever session answered last.
const originalAll = globalThis.document.querySelectorAll
globalThis.document.querySelectorAll = (selector) => (String(selector).includes('data-element-ref="seat"')
  ? [seatMarker, seatMarker, seatMarker]
  : originalAll.call(globalThis.document, selector))
const behindSeats = visibleOwner()
check(
  behindSeats.from === 'no-seat' && behindSeats.key === 'new-task',
  'a seat elsewhere never adopts a nameless composer',
)
globalThis.document.querySelectorAll = originalAll
composerCard.closest = originalClosest
composerCard.querySelector = originalInCard
if (originalClosest === undefined) delete composerCard.closest
if (originalInCard === undefined) delete composerCard.querySelector

// apply() mounts the toolbar icon; a second ctx object drives that path on purpose.
plugin.apply({
  effect(factory) { return factory() },
  slots: ctx.slots,
  sidebarRight: ctx.sidebarRight,
  sidebarRightTabs: ctx.sidebarRightTabs,
})

const pickButton = toolbarRow.children.find(
  (node) => node.tagName === 'button' && node.getAttribute('data-element-ref') === 'toolbar',
)
check(pickButton !== undefined, 'toolbar icon mounts inside the address row')
check(
  searchRow.children.every((node) => node.getAttribute('data-element-ref') !== 'toolbar'),
  'a toolbar without an address box keeps no icon',
)
check(
  [...source.matchAll(/function detachStrayButtons\(\)/g)].length === 1 &&
    source.includes('row.querySelector(\'[class*="addressBox"]\')'),
  'the stray icon gets swept',
)
check(
  pickButton !== undefined && pickButton.parentNode === toolbarRow,
  'toolbar icon is a child of the row, not a body overlay',
)
check(
  pickButton !== undefined && toolbarRow.children.indexOf(pickButton) === toolbarRow.children.indexOf(addressBox) + 1,
  'toolbar icon sits right after the address field',
)
check(
  pickButton !== undefined && bodyElement.children.indexOf(pickButton) === -1,
  'toolbar icon never floats on the body',
)

// The picks live in the sentence itself now: nothing is mounted above the input any more, so
// there is no second surface that could repeat them.
check(renderedPortals.length === 0, 'nothing is mounted above the composer', String(renderedPortals.length))
const toolbarButton = pickButton
check(toolbarButton !== undefined && typeof toolbarButton.click === 'function', 'toolbar icon renders a button')
check(toolbarButton && toolbarButton.style.cursor === 'pointer', 'toolbar icon looks clickable')
check(toolbarButton && toolbarButton.style.flex === 'none', 'toolbar icon never shrinks the row')

toolbarButton.click()
for (let i = 0; i < 6; i += 1) await new Promise((resolve) => setImmediate(resolve))
check(typeof injected === 'string' && injected.includes('/* picker source */'), 'toolbar icon injects the picker', String(injected).slice(0, 40))
check(injectCount === 1 && page.armed, 'toolbar icon arms picking once', `inject=${injectCount} armed=${page.armed}`)
check(toolbarButton.getAttribute('aria-pressed') === 'true', 'armed icon is pressed for assistive tech')
check(toolbarButton.style.background === '#1890ff', 'armed icon turns accent blue', toolbarButton.style.background)

// Pressing it again must leave pick mode rather than stacking a second picker.
toolbarButton.click()
for (let i = 0; i < 6; i += 1) await new Promise((resolve) => setImmediate(resolve))
check(destroyed === 1 && injectCount === 1, 'toolbar icon toggles picking off', `destroyed=${destroyed} inject=${injectCount}`)
check(page.armed === false, 'picking off leaves the page unarmed')
check(toolbarButton.getAttribute('aria-pressed') === 'false', 'disarmed icon drops the pressed state')

// Put a pending chip for this page in the ledger: turning picking off must not let the read-only
// pin layer sneak back onto the page afterwards.
items.push({ ref: 'el-tool-pin', order: 2, page: PAGE_URL, pageTitle: 'Example', selector: '#late', tag: 'p', text: 'late', session: '' })
await plugin.__test.store.refresh()
await plugin.__test.ensureRestoreLayers()
check(
  injectCount === 1 && destroyed === 1,
  'turning picking off never redraws numbers on the page afterwards',
  `inject=${injectCount} destroyed=${destroyed}`,
)

// The page can still be picking while our flag says off (a probe raced a reload). A press on the
// grey icon then means "stop"; injecting is exactly what used to start it again.
page.armed = true
injectCount = 0
destroyed = 0
toolbarButton.click()
for (let i = 0; i < 6; i += 1) await new Promise((resolve) => setImmediate(resolve))
check(
  destroyed === 1 && injectCount === 0 && page.armed === false,
  'a grey icon pressed on a still-armed page stops it instead of starting it',
  `destroyed=${destroyed} inject=${injectCount} armed=${page.armed}`,
)

// Esc ends picking inside the page itself. The switch must notice, and the numbers must stay off
// even though this page still has a pending chip.
injectCount = 0
toolbarButton.click()
for (let i = 0; i < 6; i += 1) await new Promise((resolve) => setImmediate(resolve))
check(injectCount === 1 && page.armed, 'picking opens again after it was left', `inject=${injectCount} armed=${page.armed}`)
page.armed = false
await plugin.__test.ensureRestoreLayers()
check(
  injectCount === 1 && toolbarButton.getAttribute('aria-pressed') === 'false',
  'leaving picking with Esc never brings the read-only numbers back',
  `inject=${injectCount} pressed=${toolbarButton.getAttribute('aria-pressed')} armed=${page.armed}`,
)
items.pop()
await plugin.__test.store.refresh()

// Nothing open yet: pressing the icon brings the browser page up instead of failing.
frames.length = 0
toolbarButton.click()
for (let i = 0; i < 3; i += 1) await new Promise((resolve) => setImmediate(resolve))
check(registrations.some((row) => row.opened === 'browser'), 'toolbar icon opens the sidebar browser when none is open', JSON.stringify(registrations.filter((row) => row.opened)))

// A chip carries a stable ref, and clicking it is handled by the trigger service: the installed
// source must answer "yes, I took it" once the picker seat is up (it was installed by the second
// apply above, together with the page-side reveal helper).
const chipSource = registrations.find((row) => row.referenceSource && row.referenceSource.openReference)
check(!!chipSource, 'the @element source exposes a chip-click hook')
check(
  chipSource && chipSource.referenceSource.openReference({}, { ref: 'el-abc' }) === true,
  'clicking a chip asks the page to reveal that element',
)
check(
  chipSource && chipSource.referenceSource.openReference({}, { ref: '' }) === false,
  'a chip without a ref is left alone',
)

// DSH 0.3 draws context menus from registered actions (keyboard navigation, theme, separators
// are all native). When that service is up the entry must be an action, not a hand-drawn row.
const menuContributions = []
const tabSeatBefore = registrations.filter((row) => row.seat === 'sidebar.right.tab.menu.item').length
plugin.apply({
  effect(factory) { return factory() },
  slots: ctx.slots,
  sidebarRight: ctx.sidebarRight,
  sidebarRightTabs: ctx.sidebarRightTabs,
  get(name) {
    if (name !== 'contextMenus') return undefined
    return {
      registeredKinds: ['tab', 'file'],
      register(contribution) {
        menuContributions.push(contribution)
        return () => {}
      },
    }
  },
})
const tabAction = menuContributions.find((row) => row.target === 'tab')
check(!!tabAction, 'the tab menu is registered as a native action when the service is up')
check(tabAction && tabAction.id === 'dsh-element-ref:tab-pick', 'the action has a namespaced id')
const browserActions = tabAction ? tabAction.resolve({ sessionId: 's1', paneId: 'p1', tab: { id: 't1', kind: 'browser' } }) : []
check(
  browserActions.length === 1 && browserActions[0].label === '拾取元素',
  'the action names the pick',
  JSON.stringify(browserActions),
)
check(browserActions[0] && browserActions[0].separatorBefore === true, 'the action sits behind a native divider')
check(browserActions[0] && typeof browserActions[0].run === 'function', 'the action can start a round')
const otherActions = tabAction ? tabAction.resolve({ tab: { kind: 'conversation' } }) : []
check(otherActions.length === 0, 'other tab kinds get no action')
check(
  registrations.filter((row) => row.seat === 'sidebar.right.tab.menu.item').length === tabSeatBefore,
  'the action route never double-draws a custom row',
)

// --- chips are the record, page pins are only the picture --------------------------------
{
  const {
    store, pageKeyOf, urlOfFrame, pickerRow, restorableRows, nextOrderFor, ensureRestoreLayers,
    restoreLayers, restoreDismissed, visibleSessionId, frameForJob, announceOrder, draftNumberReady,
    renumberCommands, announceRenumber, announceNext, postQueued, reconcileChipNumbers, occurrenceIsFor, cardMarkup,
  } = plugin.__test
  // 热更新期间新旧两半可能各跑各的：新宿主用 shown 区分候选号和定号，旧宿主不带 shown、落库即定号。
  check(
    draftNumberReady({ shown: true }, 3)
      && draftNumberReady({ ref: 'draft-old', order: 2 }, 2)
      && !draftNumberReady({ shown: false }, 2)
      && !draftNumberReady({ shown: true }, 0)
      && !draftNumberReady(null, 2),
    'a draft number is announced only when it is final: candidates stay put, while a host without shown still reports final numbers',
  )
  const PAGE_ONE = 'https://one.test/page'
  const PAGE_TWO = 'https://two.test/path?x=1'
  const R = 'sess-r'
  const restoredRows = [
    {
      ref: 'r-a1', order: 1, batch: 'rb1', scope: 'element', selector: '#a', page: PAGE_ONE, pageTitle: 'One',
      name: '标题', requirement: '改 A', comment: '改 A', text: '原文', outerHTML: '<h1 id="a">原文</h1>',
      screenshot: '/tmp/should-not-travel.png', styles: { color: 'rgb(0, 0, 0)' },
      adjustments: { 文本: '新 A' }, cssAdjustments: { color: '#f00' }, session: R, receivedAt: '2026-12-14T10:00:00.000Z',
    },
    {
      ref: 'r-b2', order: 2, batch: 'rb1', scope: 'element', selector: '#b', page: PAGE_TWO, pageTitle: 'Two',
      requirement: '改 B', comment: '改 B', adjustments: {}, cssAdjustments: {}, session: R, receivedAt: '2026-12-14T10:00:01.000Z',
    },
    {
      ref: 'r-a3', order: 3, batch: 'rb1', scope: 'region', selector: '', page: PAGE_ONE, pageTitle: 'One',
      requirement: '这块留白太多', comment: '这块留白太多', pin: 'right-top',
      regionPage: { left: 10, top: 20, width: 300, height: 120 }, adjustments: {}, cssAdjustments: {}, session: R, receivedAt: '2026-12-14T10:00:02.000Z',
    },
    { ref: 'r-other', order: 4, batch: 'rb9', page: PAGE_ONE, selector: '#x', requirement: '别处', session: 'sess-other' },
    { ref: 'r-sent', order: 1, batch: 'rb0', page: PAGE_ONE, selector: '#old', requirement: '已经发走', session: R, spent: true },
    { ref: 'r-elsewhere', order: 5, batch: 'rb1', page: 'https://one.test/other', selector: '#z', requirement: '另一页', session: R },
  ]
  items.splice(0, items.length, ...restoredRows)
  ledger.orders = { rb1: 3 }
  ledger.openBatches = { [R]: 'rb1' }
  const restoreArea = fakeElement('div')
  restoreArea.setAttribute('data-conversation-session', R)
  composerCard.closest = (selector) => (selector === '[data-conversation-session]' ? restoreArea : null)
  composerCard.querySelector = () => null
  await store.refresh()
  check(visibleSessionId() === R, 'the restore tests have a named conversation on screen', visibleSessionId())

  check(
    pageKeyOf(PAGE_TWO) === pageKeyOf('https://two.test/path/?x=1#section'),
    'a page keeps its identity across a trailing slash and a #fragment',
  )
  check(pageKeyOf('https://one.test/page?tab=2') !== pageKeyOf(PAGE_ONE), 'query strings stay part of the identity')
  check(urlOfFrame({ getURL: () => 'https://three.test/x' }) === 'https://three.test/x', 'a frame url is read from the webview', urlOfFrame({ getURL: () => 'https://three.test/x' }))
  check(restorableRows('', R).length === 0, 'an unknown page draws nothing')
  const oneRows = restorableRows(PAGE_ONE, R)
  check(
    oneRows.map((row) => row.ref).join(',') === 'r-a1,r-a3',
    'only the pending chips of this page and this conversation are drawn',
    JSON.stringify(oneRows.map((row) => row.ref)),
  )
  check(oneRows.map((row) => row.order).join(',') === '1,3', 'restored pins keep the chip numbers even with gaps')
  check(restorableRows('https://one.test/page/', R).length === 2, 'a trailing slash still finds the page')
  const slim = pickerRow(restoredRows[0])
  check(
    slim.ref === 'r-a1' && slim.order === 1 && slim.selector === '#a' && slim.requirement === '改 A'
      && slim.adjustments['文本'] === '新 A' && slim.cssAdjustments.color === '#f00',
    'the pin layer receives what it needs to draw and preview again',
    JSON.stringify(slim),
  )
  check(
    !('outerHTML' in slim) && !('screenshot' in slim) && !('styles' in slim) && !('text' in slim) && !('session' in slim),
    'the pin layer never gets the screenshot, the styles or the full markup',
    JSON.stringify(Object.keys(slim)),
  )
  const regionSlim = pickerRow(restoredRows[2])
  check(
    regionSlim.scope === 'region' && regionSlim.regionPage.width === 300 && regionSlim.pin === 'right-top',
    'a region chip carries its rectangle again',
    JSON.stringify(regionSlim),
  )
  check(nextOrderFor(R) === 4, 'the next pick of an open round continues after the host counter', nextOrderFor(R))
  check(nextOrderFor('sess-x') === 0 && nextOrderFor('') === 0, 'a conversation without an open round starts from its own picker')

  // A stand-in guest page: remembers which picker version is installed and what a boot asked it to draw.
  function makeGuest(url) {
    const state = { url, picker: null, injected: [], destroyed: 0, handlers: {}, calls: [] }
    const frame = {
      getURL: () => state.url,
      getBoundingClientRect: () => ({ width: 900, height: 700, top: 40, left: 0, right: 1200, bottom: 740 }),
      addEventListener(type, handler) { (state.handlers[type] || (state.handlers[type] = [])).push(handler) },
      executeJavaScript(code) {
        state.calls.push(code)
        if (code.indexOf('JSON.stringify({mode:') !== -1) {
      return Promise.resolve(state.picker ? JSON.stringify({ mode: state.picker.mode, installed: true, version: 155 }) : '')
        }
        if (code === 'String(location.href)') return Promise.resolve(state.url)
        if (code.indexOf('__DSH_ELEMENT_REF__.destroy') !== -1) {
          if (state.picker) {
            state.destroyed += 1
            state.lastDestroy = code
            state.picker = null
          }
          return Promise.resolve(true)
        }
        if (code.indexOf('window.__DSH_ELEMENT_REF_GO__=true') === 0) {
          const parsed = code.match(/window\.__DSH_ELEMENT_REF_BOOT__=(\{.*?\});\n/)
          const boot = parsed ? JSON.parse(parsed[1]) : null
      state.picker = { mode: boot && boot.mode === 'restore' ? 'restore' : 'pick', version: 155, boot }
          state.injected.push(state.picker)
          return Promise.resolve(true)
        }
        return Promise.resolve(true)
      },
    }
    return { frame, state }
  }
  const guestOne = makeGuest('https://one.test/page#top')
  const guestTwo = makeGuest('https://two.test/path/?x=1#section')
  const guestThree = makeGuest('https://three.test/unrelated')
  frames.push(guestOne.frame, guestTwo.frame, guestThree.frame)

  await ensureRestoreLayers()
  check(guestOne.state.picker && guestOne.state.picker.mode === 'restore', 'a page with pending chips gets its read-only pin layer', JSON.stringify(guestOne.state.picker && guestOne.state.picker.mode))
  check(guestTwo.state.picker && guestTwo.state.picker.mode === 'restore', 'the other page of the same round gets its own layer')
  check(guestThree.state.injected.length === 0, 'a page with no chips gets no picker')
  const bootOne = guestOne.state.injected[0] && guestOne.state.injected[0].boot
  check(
    bootOne && bootOne.session === R && bootOne.rows.map((row) => row.order).join(',') === '1,3',
    'the first boot draws the chips of this page with their chip numbers',
    JSON.stringify(bootOne && bootOne.rows.map((row) => [row.ref, row.order])),
  )
  check(
    bootOne && bootOne.rows[0].ref === 'r-a1' && !('screenshot' in bootOne.rows[0]) && bootOne.rows[1].scope === 'region',
    'the boot carries only the pin fields, never the screenshot',
    JSON.stringify(bootOne && Object.keys(bootOne.rows[0])),
  )
  check(
    guestTwo.state.injected[0] && guestTwo.state.injected[0].boot.rows.map((row) => row.order).join(',') === '2',
    'the second page is drawn with number 2, not renumbered from 1',
    JSON.stringify(guestTwo.state.injected[0] && guestTwo.state.injected[0].boot.rows.map((row) => row.order)),
  )

  await ensureRestoreLayers()
  check(
    guestOne.state.injected.length === 1 && guestTwo.state.injected.length === 1,
    'a layer that already shows the right pins is not injected again',
    `one=${guestOne.state.injected.length} two=${guestTwo.state.injected.length}`,
  )

  // The user opens picking on page one: that live picker is left alone, even while other pages redraw.
      guestOne.state.picker = { mode: 'pick', version: 155, installed: true }
  items.push({ ref: 'r-a4', order: 4, batch: 'rb1', scope: 'element', selector: '#d', page: PAGE_ONE, requirement: '再加一处', session: R })
  ledger.orders.rb1 = 4
  await store.refresh()
  await ensureRestoreLayers()
  check(guestOne.state.injected.length === 1 && guestOne.state.picker.mode === 'pick', 'an interactive picker is never painted over')

  // Leaving picking (switch off / Esc): the pins go with the picker and nothing is drawn back,
  // even when the ledger changes or the page reloads. The chips stay in the composer.
  guestOne.state.picker = null
  restoreDismissed.add(guestOne.frame)
  await ensureRestoreLayers()
  check(
    guestOne.state.injected.length === 1 && guestOne.state.picker === null,
    'after picking is put down, no numbers stay on the page or come back',
    JSON.stringify({ injected: guestOne.state.injected.length, mode: guestOne.state.picker && guestOne.state.picker.mode }),
  )
  for (const handler of guestOne.state.handlers['did-finish-load'] || []) handler()
  await store.refresh()
  await ensureRestoreLayers()
  check(
    guestOne.state.injected.length === 1 && guestOne.state.picker === null,
    'a page that was left keeps its pins away after a reload too',
    JSON.stringify({ injected: guestOne.state.injected.length, picker: guestOne.state.picker && guestOne.state.picker.mode }),
  )

  // Opening picking again clears that choice. Its new interactive picker holds the chip numbers,
  // including the pick added while picking was on.
  restoreDismissed.delete(guestOne.frame)
  guestOne.state.picker = null
  await ensureRestoreLayers()
  check(
    guestOne.state.injected.length === 2 && guestOne.state.picker && guestOne.state.picker.mode === 'restore',
    'opening picking again draws the pins back from the chips',
    JSON.stringify({ injected: guestOne.state.injected.length, destroyed: guestOne.state.destroyed }),
  )
  check(
    guestOne.state.picker && guestOne.state.picker.boot.rows.map((row) => row.order).join(',') === '1,3,4',
    'the redrawn pins include the pick added while picking was on',
    JSON.stringify(guestOne.state.picker && guestOne.state.picker.boot.rows.map((row) => row.order)),
  )
  check(guestOne.state.destroyed === 0, 'a reload alone never asks the page to withdraw drafts', String(guestOne.state.destroyed))

  // Removing a chip changes the picture: the installed layer is rebuilt with the remaining numbers.
  items.splice(items.findIndex((row) => row.ref === 'r-a4'), 1)
  await store.refresh()
  await ensureRestoreLayers()
  check(
    guestOne.state.injected.length === 3 && guestOne.state.picker.boot.rows.map((row) => row.order).join(',') === '1,3',
    'removing a chip redraws the layer without its number',
    JSON.stringify({ injected: guestOne.state.injected.length, rows: guestOne.state.picker && guestOne.state.picker.boot.rows.map((row) => row.order) }),
  )

  // Switching conversations swaps the pins: only that conversation's chips are shown on each page.
  restoreArea.setAttribute('data-conversation-session', 'sess-other')
  await store.refresh()
  await ensureRestoreLayers()
  check(
    guestOne.state.picker && guestOne.state.picker.mode === 'restore' && guestOne.state.picker.boot.session === 'sess-other'
      && guestOne.state.picker.boot.rows.map((row) => row.order).join(',') === '4',
    'switching to another conversation shows that conversation\'s chip numbers',
    JSON.stringify(guestOne.state.picker && guestOne.state.picker.boot),
  )
  check(guestTwo.state.picker === null && guestTwo.state.destroyed === 1, 'a page with no chips for the new conversation loses its pins')
  check(
    guestTwo.state.destroyed === 1 && /keepDrafts:\s*true/.test(guestTwo.state.lastDestroy || ''),
    'taking pins away never withdraws chips',
    guestTwo.state.lastDestroy,
  )

  restoreArea.setAttribute('data-conversation-session', R)
  items.splice(0, items.length,
    { ref: 'r-sent', order: 1, batch: 'rb0', page: PAGE_ONE, selector: '#old', session: R, spent: true },
    { ref: 'r-elsewhere', order: 5, batch: 'rb1', page: 'https://one.test/other', selector: '#z', session: R },
  )
  await store.refresh()
  await ensureRestoreLayers()
  check(
    guestOne.state.picker === null && guestOne.state.destroyed === 1,
    'when the last pending chip of a page is gone, its layer goes away too',
    JSON.stringify({ destroyed: guestOne.state.destroyed, picker: guestOne.state.picker && guestOne.state.picker.mode }),
  )
  check(guestOne.state.destroyed === 1 && /keepDrafts:\s*true/.test(guestOne.state.lastDestroy || ''), 'clearing pins leaves the host rows alone')

  // Live checks follow the page named on the chip, not whichever tab happens to be last.
  check(await frameForJob({ page: 'https://two.test/path?x=1#again' }) === guestTwo.frame, 'a job for a page goes to the frame showing that page')
  check(await frameForJob({ page: 'https://ONE.test/page/#top' }) === guestOne.frame, 'the page match ignores host case, a trailing slash and the fragment')
  check(await frameForJob({}) === guestThree.frame, 'a job without a page still asks the visible frame')

  // The host's authoritative number is announced to whatever layer is up.
  guestThree.state.calls.length = 0
  announceOrder('d7', 'draft-d7', 7)
  const orderCall = guestThree.state.calls.find((code) => code.indexOf('applyCommands') !== -1)
  let announced = null
  if (orderCall) {
    try { announced = JSON.parse(JSON.parse(orderCall.slice(orderCall.indexOf('applyCommands(') + 'applyCommands('.length, orderCall.lastIndexOf(') : 0'))))[0] } catch { announced = null }
  }
  check(
    announced && announced.type === 'order' && announced.draftId === 'd7' && announced.ref === 'draft-d7' && announced.order === 7,
    'the host-assigned number is pushed to the pickers as an order command',
    JSON.stringify(announced || orderCall),
  )

  // --- deleting one annotation closes the gap in the round ------------------------------
  const readCommands = (state) => {
    const out = []
    for (const code of state.calls) {
      if (code.indexOf('applyCommands(') === -1) continue
      try {
        const inner = JSON.parse(code.slice(code.indexOf('applyCommands(') + 'applyCommands('.length, code.lastIndexOf(') : 0')))
        const list = JSON.parse(inner)
        if (Array.isArray(list)) out.push(...list)
      } catch { /* not a command call */ }
    }
    return out
  }
  const mapped = renumberCommands({
    changed: [
      { draftId: 'r-4', ref: 'draft-r-4', order: 3, nextOrder: 5 },
      { draftId: 'r-5', ref: 'draft-r-5', order: 4, provisional: true, nextOrder: 5 },
      { draftId: 'r-bad', ref: 'draft-r-bad', order: 0 },
    ],
  })
  check(
    mapped.length === 2 && mapped[0].type === 'order' && mapped[0].draftId === 'r-4' && mapped[0].ref === 'draft-r-4'
      && mapped[0].order === 3 && mapped[0].provisional === false && mapped[0].nextOrder === 5
      && mapped[1].provisional === true && mapped[1].order === 4,
    'the host renumber list becomes order commands, keeping provisional rows provisional',
    JSON.stringify(mapped),
  )
  check(renumberCommands({ changed: [], nextOrder: 1 }).length === 0 && renumberCommands(null).length === 0, 'a tail deletion needs no order commands')
  for (const guest of [guestOne, guestTwo, guestThree]) guest.state.calls.length = 0
  const movedCount = announceRenumber({
    changed: [
      { draftId: 'r-2', ref: 'draft-r-2', order: 1, nextOrder: 5 },
      { draftId: 'r-4', ref: 'draft-r-4', order: 3, nextOrder: 5 },
    ],
  })
  const movedAll = [guestOne, guestTwo, guestThree].every((guest) => {
    const list = readCommands(guest.state)
    return list.length === 2 && list[0].type === 'order' && list[0].ref === 'draft-r-2' && list[0].order === 1
      && list[0].nextOrder === 5 && list[1].ref === 'draft-r-4' && list[1].order === 3
  })
  check(movedCount === 2 && movedAll, 'every open page is told the new numbers of the pins that moved', JSON.stringify(guestOne.state.calls))

  guestOne.state.calls.length = 0
  guestTwo.state.calls.length = 0
  announceNext(guestTwo.frame, 3)
  const nextTwo = readCommands(guestTwo.state)
  check(
    nextTwo.length === 1 && nextTwo[0].type === 'next' && nextTwo[0].order === 3 && readCommands(guestOne.state).length === 0,
    'the lowered next candidate reaches only the page that asked for the deletion',
    JSON.stringify({ two: nextTwo, one: readCommands(guestOne.state) }),
  )
  for (const guest of [guestOne, guestTwo, guestThree]) guest.state.calls.length = 0
  announceNext(null, 4)
  check(
    [guestOne, guestTwo, guestThree].every((guest) => {
      const list = readCommands(guest.state)
      return list.length === 1 && list[0].type === 'next' && list[0].order === 4
    }),
    'a retried deletion without a frame resets the candidate on every page',
  )

  // A queued removal sends the receipt's renumber list to every page and the next number to its own.
  {
    const originalFetch = globalThis.fetch
    const posted = []
    globalThis.fetch = async (url, options = {}) => {
      if (String(url).includes('/draft') && options && options.method === 'POST') {
        posted.push(JSON.parse(options.body))
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ok: true, count: 1, nextOrder: 4, session: R,
            changed: [
              { draftId: 'r-2', ref: 'draft-r-2', order: 1, nextOrder: 4 },
              { draftId: 'r-5', ref: 'draft-r-5', order: 3, provisional: true, nextOrder: 4 },
            ],
          }),
        }
      }
      return originalFetch(url, options)
    }
    try {
      for (const guest of [guestOne, guestTwo, guestThree]) guest.state.calls.length = 0
      const accepted = await postQueued({ kind: 'draft', body: { draftId: 'r-1', remove: true, session: R } }, guestTwo.frame)
      for (let i = 0; i < 4; i += 1) await Promise.resolve()
      const onAll = [guestOne, guestTwo, guestThree].every((guest) => {
        const list = readCommands(guest.state).filter((cmd) => cmd.type === 'order')
        return list.length === 2 && list.every((cmd) => cmd.session === R && cmd.nextOrder === 4) && list[1].provisional === true
      })
      const onOwners = [guestOne, guestTwo, guestThree].map((guest) => readCommands(guest.state).filter((cmd) => cmd.type === 'next'))
      check(
        accepted === true && onAll && onOwners.every((list) => list.length === 1 && list[0].order === 4 && list[0].session === R)
          && posted.length === 1 && posted[0].draftId === 'r-1' && posted[0].remove === true,
        'a queued removal tells every page the moved numbers and the new candidate, marked with the conversation that owns them',
        JSON.stringify({ accepted, onOwners, posted, one: readCommands(guestOne.state) }),
      )
    } finally {
      globalThis.fetch = originalFetch
    }
  }

  // Native chips freeze their number at insert time; the client rewrites them to follow the ledger.
  const chipItems = [
    { ref: 'draft-r-2', order: 1, tag: 'a', requirement: '第一处' },
    { ref: 'draft-r-4', order: 3, tag: 'span', requirement: '第四处' },
    { ref: 'draft-r-5', order: 4, tag: 'p', requirement: '第五处' },
  ]
  check(
    occurrenceIsFor({ source: 'element', ref: '4~draft-r-4' }, chipItems[1])
      && occurrenceIsFor({ source: 'element', ref: 'draft-r-4' }, chipItems[1])
      && !occurrenceIsFor({ source: 'element', ref: '4~draft-r-40' }, chipItems[1])
      && !occurrenceIsFor({ source: 'mention', ref: '4~draft-r-4' }, chipItems[1]),
    'a chip is recognised by its ledger ref even while the leading number is stale',
  )
  {
    const inserts = []
    const face = {
      snapshot: () => ({
        draftRev: 42,
        occurrences: [
          { source: 'element', ref: '1~draft-r-2', label: '<a> 1', offset: 0, length: 10 },
          { source: 'file', ref: 'asset', label: 'file', offset: 11, length: 8 },
          { source: 'element', ref: '4~draft-r-4', label: '<span> 4', offset: 20, length: 20 },
          { source: 'element', ref: '5~draft-r-5', label: '<p> 5', offset: 41, length: 10 },
        ],
      }),
      insert(reference, span) { inserts.push({ reference, span }); return true },
    }
    const changed = reconcileChipNumbers(chipItems, face)
    const first = inserts[0]
    check(
      changed === true && inserts.length === 1 && first.reference.source === 'element'
        && first.reference.ref === '3~draft-r-4' && first.reference.label === '<span> 3'
        && first.reference.appearance === 'file' && first.reference.clipboardText === cardMarkup(chipItems[1], false, 0)
        && first.span.start === 4 && first.span.end === 5 && first.span.draftRev === 42,
      'a stale chip is replaced in place with its new number and rendered label',
      JSON.stringify({ changed, inserts }),
    )
  }
  {
    const inserts = []
    const aligned = {
      snapshot: () => ({
        draftRev: 7,
        occurrences: [
          { source: 'element', ref: '1~draft-r-2', label: '<a> 1', offset: 0, length: 10 },
          { source: 'element', ref: '3~draft-r-4', label: '<span> 3', offset: 11, length: 20 },
          { source: 'element', ref: '4~draft-r-5', label: '<p> 4', offset: 32, length: 10 },
        ],
      }),
      insert(reference, span) { inserts.push({ reference, span }); return true },
    }
    check(
      reconcileChipNumbers(chipItems, aligned) === false && inserts.length === 0,
      'chips that already show the ledger number are left untouched',
    )
    check(
      reconcileChipNumbers([chipItems[1]], { snapshot: () => ({
        draftRev: 8,
        occurrences: [{ source: 'element', ref: '4~draft-r-4', label: '<span> 4', offset: 0, length: 20 }],
      }), insert() { return false } }) === false,
      'a refused rewrite reports no change so the next tick tries again',
    )
  }

  // Put the stage back for any later block.
  frames.length = 0
  items.splice(0, items.length)
  ledger.orders = {}
  ledger.openBatches = {}
  delete composerCard.closest
  delete composerCard.querySelector
}

// --- the floating toolbar asks the sidebar for close / clear / send --------------------------
{
  const {
    store, drainOutbox, handleToolbarAction, sendRoundFromToolbar, toolbarState, SHARED_ROOT, inputs,
  } = plugin.__test
  const TOOL = 'sess-tool'
  const toolArea = fakeElement('div')
  toolArea.setAttribute('data-conversation-session', TOOL)
  composerCard.closest = (selector) => (selector === '[data-conversation-session]' ? toolArea : null)
  composerCard.querySelector = () => null
  const toolRows = [
    {
      ref: 't-1', draftId: 't1', order: 1, batch: 'tb1', scope: 'element', selector: '#a', tag: 'a',
      page: 'https://tool.test/page', requirement: '第一处', shown: true, session: TOOL,
    },
    {
      ref: 't-2', draftId: 't2', order: 2, batch: 'tb1', scope: 'element', selector: '#b', tag: 'b',
      page: 'https://tool.test/page', requirement: '第二处', shown: false, session: TOOL,
    },
  ]
  items.splice(0, items.length, ...toolRows)
  ledger.orders = { tb1: 1 }
  ledger.openBatches = { [TOOL]: 'tb1' }
  await store.refresh()
  check(plugin.__test.visibleSessionId() === TOOL, 'the toolbar tests have a named conversation on screen')

  const hadInput = inputs.has(TOOL)
  const oldInput = inputs.get(TOOL)
  let submitted = 0
  const fakeActions = { submit() { submitted += 1 } }
  inputs.set(TOOL, fakeActions)
  const hadDisarm = Object.prototype.hasOwnProperty.call(SHARED_ROOT, 'disarm')
  const oldDisarm = SHARED_ROOT.disarm
  const fakeTimer = globalThis.setTimeout
  const realFetch = globalThis.fetch
  const posted = []
  globalThis.fetch = async (url, options = {}) => {
    posted.push({ url: String(url), body: options.body ? JSON.parse(options.body) : null })
    return realFetch(url, options)
  }
  try {
    // Not final yet: Send must keep waiting, then give up at the deadline without submitting.
    toolbarState.present = new Set(['t-1'])
    let clock = 1000000
    const realNow = Date.now
    Date.now = () => clock
    globalThis.setTimeout = (fn) => { clock += 200; Promise.resolve().then(fn); return 0 }
    let timedOut = null
    try {
      timedOut = await sendRoundFromToolbar({ session: TOOL, draftIds: ['t1', 't2'] })
    } finally {
      Date.now = realNow
      globalThis.setTimeout = fakeTimer
    }
    check(
      timedOut === false && submitted === 0 && toolbarState.sending === false,
      'toolbar Send waits for the final chip and refuses to submit a half-settled round',
      JSON.stringify({ timedOut, submitted, sending: toolbarState.sending }),
    )

    // The host has now confirmed the second draft and the chip is visible: Submit may run.
    items[1].shown = true
    toolbarState.present = new Set(['t-1', 't-2'])
    const sent = await handleToolbarAction({ action: 'send', session: TOOL, draftIds: ['t1', 't2'] })
    for (let i = 0; i < 8; i += 1) await new Promise((resolve) => setImmediate(resolve))
    check(
      sent === true && submitted === 1 && toolbarState.sending === false
        && posted.some((call) => call.url.includes('/consume') && call.body.refs.length === 2),
      'once every draft is final and visible, toolbar Send submits the message and settles the round',
      JSON.stringify({ sent, submitted, posted: posted.map((call) => call.url) }),
    )

    // Closing is a control action: the outbox hands it straight to disarm, never as a draft.
    const disarmCalls = []
    SHARED_ROOT.disarm = async (tell) => { disarmCalls.push(tell); return true }
    const draftsBefore = posted.filter((call) => call.url.endsWith('/draft')).length
    const toolbarFrame = {
      executeJavaScript: async () => JSON.stringify([{ kind: 'toolbar', body: { action: 'close', session: TOOL } }]),
    }
    await drainOutbox(toolbarFrame)
    check(
      disarmCalls.length === 1 && disarmCalls[0] === false
        && posted.filter((call) => call.url.endsWith('/draft')).length === draftsBefore,
      'a toolbar close from the outbox disarms picking instead of being posted as a draft',
      JSON.stringify({ disarmCalls, newDrafts: posted.filter((call) => call.url.endsWith('/draft')).length - draftsBefore }),
    )

    // Clearing goes through the same whole-round cleanup the dock uses, tagged with this chat.
    const cleared = await handleToolbarAction({ action: 'clear', session: TOOL })
    check(
      cleared === true && posted.some((call) => call.url.endsWith('/clear') && call.body.session === TOOL),
      'toolbar Clear asks the host to drop this conversation\'s pending round',
      JSON.stringify({ cleared, posted: posted.map((call) => call.url) }),
    )
  } finally {
    globalThis.fetch = realFetch
    globalThis.setTimeout = fakeTimer
    if (hadDisarm) SHARED_ROOT.disarm = oldDisarm
    else delete SHARED_ROOT.disarm
    if (hadInput) inputs.set(TOOL, oldInput)
    else inputs.delete(TOOL)
    delete composerCard.closest
    delete composerCard.querySelector
    items.splice(0, items.length)
    ledger.orders = {}
    ledger.openBatches = {}
  }
}

process.stdout.write(failures === 0 ? '\ninterface half: all checks passed\n' : `\ninterface half: ${failures} check(s) failed\n`)
process.exitCode = failures === 0 ? 0 : 1
