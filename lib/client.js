/**
 * A boot failure must be visible where the user can see it: the console is closed in the app, and
 * a plugin that silently does nothing looks like a missing feature. One small red strip, first line
 * of the error only.
 */
function showBootError(message) {
  try {
    if (typeof document === 'undefined' || !document.body) return
    const box = document.createElement('div')
    box.setAttribute('data-element-ref', 'boot-error')
    box.textContent = 'dsh-element-ref 启动失败：' + message
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483647;'
      + 'max-width:min(560px,90vw);padding:8px 12px;border-radius:8px;background:#7f1d1d;'
      + 'color:#fff;font:12px/18px ui-monospace,SFMono-Regular,Menlo,monospace;'
      + 'white-space:pre-wrap;box-shadow:0 8px 24px rgba(0,0,0,.4)'
    document.body.appendChild(box)
  } catch (error) {
    /* nothing left to report with */
  }
}

/**
 * Element-reference plugin — interface half.
 *
 * Adds one right-sidebar page type ("元素引用") plus a small header button that opens it.
 * The page lists every element picked in the browser, and inserts a scoped edit request into
 * the composer of the conversation it belongs to.
 */
try {
  // Always hand the registration over: DSH 0.3 deletes our old factory before re-arriving a package
  // (invalidate + reloadTargets), so a hot update needs a fresh `load` call. A plain replay of the
  // same startup list makes the loader reject the duplicate instead — that one is expected and is
  // swallowed below; anything else is still shown.
  window.__ModuleLoader__.load({
  id: 'dsh-element-ref',
  factory(require) {
    try {
    const React = require('react')
    const h = React.createElement
    const { useEffect } = React

    const ID = 'dsh-element-ref'
    const API = '/element-ref'

    /**
     * Composers are owned by the conversation package and hand their action face to seat
     * components as a prop. The sidebar page lives in another tree, so a silent seat captures
     * the face here, keyed by session.
     *
     * The map lives on the shared object, not in this module: a hot update swaps the module while
     * the mounted seat components keep running the previous copy, and a module-private map would
     * look empty forever — the chip row still renders (it repaints from the store) but sending has
     * no composer face to talk to, which reads as "the send button does nothing".
     */
    const SHARED_ROOT = (() => {
      const scope = typeof window !== 'undefined' ? window : globalThis
      const key = '__DSH_ELEMENT_REF_SHARED__'
      if (!scope[key]) scope[key] = { pickWanted: false }
      return scope[key]
    })()
    if (!(SHARED_ROOT.inputs instanceof Map)) SHARED_ROOT.inputs = new Map()
    const inputs = SHARED_ROOT.inputs

    /**
     * A brand-new task has no conversation id until its first message is sent, so its seat marker
     * carries an empty `data-session`. That made the dock fall back to the previous conversation:
     * chips were filed under the old task and never showed up in the new one. The actions of such
     * a composer live here, and the seat gets a local key (`seat-1`, `seat-2`, …) that stands in
     * for the id until the real one exists.
     */
    if (!(SHARED_ROOT.loose instanceof Object)) SHARED_ROOT.loose = { actions: null }
    const loose = SHARED_ROOT.loose

    const COLORS = {
      border: 'rgba(127, 127, 127, 0.28)',
      soft: 'rgba(127, 127, 127, 0.10)',
      softer: 'rgba(127, 127, 127, 0.06)',
      muted: 'rgba(127, 127, 127, 0.85)',
      accent: '#2f6bff',
      accentSoft: 'rgba(47, 107, 255, 0.10)',
      danger: '#c0392b',
    }

    const S = {
      button: { border: `1px solid ${COLORS.border}`, background: 'transparent', color: 'inherit', borderRadius: 6, padding: '3px 8px', fontSize: 12, cursor: 'pointer', lineHeight: '18px' },
      ghost: { border: 'none', background: 'transparent', color: COLORS.muted, cursor: 'pointer', padding: '2px 4px', fontSize: 14, lineHeight: '16px' },
      card: { border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 8, display: 'flex', flexDirection: 'column', gap: 6, background: COLORS.softer },
      cardHead: { display: 'flex', alignItems: 'center', gap: 6 },
      tag: { font: '600 11px/16px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', padding: '0 5px', borderRadius: 4, background: COLORS.accentSoft, color: COLORS.accent },
      selector: { font: '11px/16px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, color: COLORS.muted },
      text: { fontSize: 12, lineHeight: '18px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', wordBreak: 'break-word' },
      row: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
      meta: { fontSize: 11, color: COLORS.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      badge: { flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 18, height: 18, padding: '0 5px', borderRadius: 999, background: COLORS.accent, color: '#fff', font: '600 11px/1 system-ui, sans-serif' },
      adjust: { display: 'flex', flexDirection: 'column', gap: 2, border: `1px dashed ${COLORS.border}`, borderRadius: 6, padding: '4px 6px' },
      adjustRow: { display: 'flex', gap: 6, fontSize: 12, lineHeight: '17px' },
      adjustKey: { color: COLORS.muted, flex: 'none' },
      adjustVal: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: '12px/17px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
      iconBtn: { border: 'none', background: 'transparent', color: COLORS.muted, cursor: 'pointer', padding: 3, borderRadius: 6, display: 'inline-flex', alignItems: 'center' },
      draftChip: { border: `1px solid ${COLORS.border}`, borderRadius: 999, padding: '0 6px', fontSize: 11, lineHeight: '16px', color: COLORS.muted },
      comment: { width: '100%', boxSizing: 'border-box', resize: 'vertical', minHeight: 28, maxHeight: 88, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: '4px 6px', font: '12px/18px inherit', color: 'inherit', background: 'transparent', outline: 'none' },
    }

    /**
     * One shared copy of the annotations for this window: the sidebar page and the composer dock
     * both read it, and a single poller keeps it fresh.
     */
    const store = {
      items: [],
      loaded: false,
      endpoint: API,
      /** Highest number handed out per batch by the host, and which batch each task is writing. */
      orders: {},
      openBatches: {},
      subs: new Set(),
      timer: null,
      notify() {
        for (const sub of Array.from(this.subs)) {
          try { sub() } catch (error) { /* one broken subscriber must not stop the rest */ }
        }
      },
      async refresh() {
        try {
          const response = await fetch(API + '/items', { cache: 'no-store' })
          if (!response.ok) return
          const data = await response.json()
          if (typeof data.endpoint === 'string' && data.endpoint) this.endpoint = data.endpoint
          if (Array.isArray(data.items)) {
            this.items = data.items
            this.loaded = true
          }
          if (data.orders && typeof data.orders === 'object') this.orders = data.orders
          if (data.openBatches && typeof data.openBatches === 'object') this.openBatches = data.openBatches
          this.notify()
          capturePending()
          scheduleRestore()
        } catch (error) { /* the interface may still be starting */ }
      },
      subscribe(fn) {
        this.subs.add(fn)
        if (!this.timer) {
          this.refresh()
          this.timer = setInterval(() => { this.refresh() }, 1200)
          // Node (the smoke harness) must not be kept alive by the poller.
          if (this.timer && typeof this.timer.unref === 'function') this.timer.unref()
        }
        return () => {
          this.subs.delete(fn)
          if (this.subs.size === 0 && this.timer) {
            clearInterval(this.timer)
            this.timer = null
          }
        }
      },
    }

    /**
     * Chips already spent in a sent message: they leave the composer row at once, and the host
     * marks those rows spent as well, so a reload cannot bring them back. The rows themselves
     * stay readable for the model (element_ref_details).
     */
    let spentRefs = new Set()

    /**
     * 一条标注属于哪个对话。拾取发生在某个对话里，就把那个会话 id 一起上报；于是 A 对话里点
     * 的元素只出现在 A 的输入框上方，切到 B 看不见。
     *
     * 老数据（加字段之前落的库）没有 session，按「无主」处理：在每个对话里都显示，直到被发出去
     * 或取消，免得升级一下就把用户手上没发完的批注藏没了。
     */
    /**
     * Which conversation an annotation belongs to. Records from before the tag existed carry no
     * session at all; they are pinned to the first conversation that displayed them instead of
     * every conversation, which used to make a chip from task A follow the window into task B.
     */
    let legacySession = ''

    function ownsSession(item, sessionId) {
      const owner = item && typeof item.session === 'string' ? item.session : ''
      const me = sessionId || ''
      if (owner === '') {
        // Untagged records belong to the conversation we first drew them in. If we never worked
        // out which one that was, they stay hidden rather than showing up in every task.
        return legacySession !== '' && me === legacySession
      }
      return owner === me
    }

    function visibleItems(sessionId) {
      return store.items.filter(
        (item) => !item.spent && !spentRefs.has(item.ref) && ownsSession(item, sessionId),
      )
    }

    const postJson = (path, body) => fetch(API + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).then((response) => response.json()).catch(() => ({}))

    /**
     * The renderer has no console we can read from the host, so the interesting
     * failures of the dock report themselves to /element-ref/debug.
     */
const VERSION = '0.18.0'
    /** Diagnostics the sidebar page shows, so its state is visible without a devtools console. */
    const diag = { dock: 'no', seat: 'no', spot: 'no', script: '?', error: '' }
    const beacons = new Set()
    function beacon(stage, payload) {
      try {
        const body = { stage, version: VERSION, ...payload }
        const key = stage + ':' + JSON.stringify(payload)
        // Repeating the same state every poll is noise; report each change once.
        if (stage !== 'apply' && beacons.has(key)) return
        beacons.add(key)
        fetch(API + '/debug', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }).catch(() => {})
      } catch (error) { /* diagnostics must never break the interface */ }
    }

    const byOrderly = (a, b) => Number(a.order || 1e9) - Number(b.order || 1e9)

    /** Pencil: open that annotation's style panel inside the page. */
    const openAdjust = (item) => postJson('/command', { type: 'focus', ref: item.ref, selector: item.selector })

    /**
     * 面板右上角的 ×：这一轮整体作废。
     * 先让宿主清空条目（chip 立刻消失），宿主再把 cancel 命令推给页面，
     * 由页面撤掉标号、还原预览过的样式——两边都回到「没动过」的状态。
     */
    async function cancelRound(sessionId) {
      const owner = typeof sessionId === 'string' && sessionId ? sessionId : visibleSessionId()
      // Remember what the round held before the ledger goes away: native chips live in the
      // composer, not in the ledger, so they have to be taken out by their refs explicitly.
      const doomed = visibleItems(owner).map((item) => item.ref)
      // Track even chips restored from a saved draft, so an editor that is briefly rebuilding
      // gets another chance on a later tick instead of leaving one behind.
      for (const ref of doomed) writtenRefs.add(ref)
      let ok = true
      try { await postJson('/clear', { session: owner }) } catch (error) { ok = false }
      // Nothing is sent, so the markers leave the sentence with the rows.
      stripAllMarkers()
      await store.refresh()
      for (const ref of doomed) {
        if (removeOrphanChip(ref, owner)) {
          writtenRefs.delete(ref)
          writeAttempts.delete(ref)
        }
      }
      // Belt and braces: the command queue only covers pages whose bridge is
      // ticking. Clearing straight in the frame makes the ✕ work even when the
      // push is late or the page still runs a script without the cancel branch.
      const page = await clearPageMarks()
      scheduleRestore()
      beacon('cancel', { ok, page })
      return ok
    }

    /**
     * 单条 chip 上的 ×：只丢掉这一处修改。三件事一起做——宿主删行、页面撤标号、内存里藏掉，
     * 于是 chip 立刻消失、页面上的编号重新排。其余批注一动不动。
     */
    async function discardItem(item) {
      if (!item || !item.ref) return false
      const ref = item.ref
      spentRefs.add(ref)
      store.notify()
      // The sentence is the message now: taking the row back also takes its marker out.
      withdrawnRefs.add(ref)
      stripMarker(item)
      let ok = false
      let data = null
      try {
        const response = await fetch(API + '/delete', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ref }),
        })
        ok = response.ok
        if (ok) {
          try { data = await response.json() } catch { data = null }
        }
      } catch (error) {
        beacon('discard', { ok: false, why: String(error), ref })
      }
      // 宿主把同轮后面的号往前顺延了：立刻通知页面上的针跟着改，并把下一个号对齐。
      const nextOrder = Number(data && data.nextOrder) || 0
      const session = String((data && data.session) || visibleSessionId() || '')
      announceRenumber(data)
      // The pin lives in the page: ask it to drop that one mark (it restores the preview styles).
      await postJson('/command', { type: 'delete', ref, selector: item.selector || '', text: '', nextOrder, session }).catch(() => {})
      await store.refresh()
      beacon('discard', { ok, ref })
      return ok
    }

    /**
     * 一轮发出去以后，这条消息把 chip 用掉了：输入框上方那排 chip 立刻消失，页面上的标号也撤掉。
     * 但宿主上的条目要留一会儿——模型收到消息后会去 /items 读选择器和 HTML 快照，
     * 立刻清空会让它读到空数组。所以这里只「藏」chip，真正的清空延后。
     */
    async function finishRound(items) {
      const refs = (items || []).map((item) => item.ref)
      spentRefs = new Set(refs)
      // A row that just went out must not be typed back in if the page re-posts it while the
      // host is still consuming: it is spent, not a fresh pick.
      for (const ref of refs) withdrawnRefs.add(ref)
      for (const ref of refs) chipGrace.delete(ref)
      store.notify()
      const page = await clearPageMarks()
      // The host remembers which rows were sent. Keeping that only in memory meant every hot
      // reload resurrected the chips, as if a fresh pick had just landed.
      await postJson('/consume', { refs }).catch(() => {})
      await store.refresh()
      scheduleRestore()
      beacon('round-done', { page, kept: refs.length })
      return true
    }

    /**
     * Wipe the pins inside the sidebar browser immediately.
     * "cleared" = at least one page had a picker and let go of it (pins and previews dropped);
     * "absent"  = no picker anywhere, so nothing to do;
     * "stale"   = a picker older than clearAll: it is destroyed instead of replaced.
     */
    /**
     * Set while we are the ones tearing the page's picker down. The bridge's liveness probe reads
     * "no picker here" as a reload; our own cleanup must not be read that way, or a send would
     * close the round a second time and drop whatever the user framed next.
     */
    let clearingRound = false

    async function clearPageMarks() {
      clearingRound = true
      // Clearing ends the round, so picking is switched off before the page is touched: an
      // armed picker (or one that has to be re-injected below) would otherwise keep
      // highlighting elements after a send, which reads as "picking turned itself back on".
      disarmAddressButton()
      stopBridge()
      try {
      // Every sidebar tab keeps its own <webview>/<iframe>, and the hidden ones still run a
      // live picker. Wiping only the frame the bridge happens to hold left the tab in front
      // armed — the page kept highlighting after a send. Clear them all.
      const frames = allBrowserFrames()
      if (bridgeFrame && frames.indexOf(bridgeFrame) < 0) frames.push(bridgeFrame)
      if (!frames.length) return 'no-frame'
      let cleared = 0
      let stale = null
      for (const frame of frames) {
        // The pins are going away, so the switch has to go with them. Leaving the flag set made
        // the next press of the address-row button read as "stop", which threw away the round the
        // user had just framed instead of starting a fresh one.
        setTabArmed(frame, false)
        let answer = null
        try {
          answer = await frame.executeJavaScript(
            'window.__DSH_ELEMENT_REF__'
            + ' ? (typeof window.__DSH_ELEMENT_REF__.clearAll === "function"'
            + ' ? window.__DSH_ELEMENT_REF__.clearAll() : "stale")'
            + ' : "absent"',
          )
        } catch (error) {
          /* the guest may be navigating */
          continue
        }
        if (Number(answer) >= 0) {
          // Older pickers only clear their pins; ask the page to leave picking as well.
          await frame.executeJavaScript('window.__DSH_ELEMENT_REF__.destroy(); true').catch(() => {})
          cleared += 1
        } else if (answer === 'stale' && !stale) {
          stale = frame
        }
      }
      if (cleared) return 'cleared'
      // No picker anywhere means nothing to clear — injecting one here would silently arm
      // picking on a page the user just left.
      if (!stale) return 'absent'
      // A picker too old to know clearAll: destroying it is enough. Injecting a new one just to
      // destroy it flashed a live picker on the page, which read as "picking started itself".
      try {
        await stale.executeJavaScript(
          'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy ? '
          + '(window.__DSH_ELEMENT_REF__.destroy(), "destroyed") : "absent"',
        )
        return 'cleared'
      } catch (error) {
        return 'failed'
      }
      } finally {
        clearingRound = false
      }
    }

    async function editComment(item, text) {
      if ((item.requirement || '') === text) return
      await postJson('/update', { ref: item.ref, requirement: text })
      await store.refresh()
    }

    /** Both surfaces insert through the same captured composer face. */
    function actionsFor(key) {
      if (key && inputs.has(key)) return inputs.get(key)
      // An unnamed task ("new-task") has no entry in the map: its composer's actions were
      // captured without an id and kept aside.
      if (key === 'new-task' && loose.actions) return loose.actions
      // The floating dock has no session prop of its own: it talks to the newest composer.
      const known = Array.from(inputs.values())
      if (known.length) return known[known.length - 1]
      return loose.actions || undefined
    }

    /**
     * The dock's buttons live outside the editor, so the composer's own selection may be stale or
     * gone by the time we ask for a caret span — a span that no longer maps makes insertText report
     * false and the prompt silently lands on the clipboard instead of in the draft. Focusing the
     * editable first restores a live caret inside it.
     */
    function composerEditable(card) {
      if (typeof document === 'undefined') return null
      const scope = card || composerCard() || document
      return scope.querySelector('[contenteditable="true"]') || scope.querySelector('textarea')
    }

    function focusComposer() {
      try {
        const el = composerEditable()
        if (el) el.focus({ preventScroll: true })
        return !!el
      } catch (error) {
        return false
      }
    }

    function applyInsert(actions, text) {
      try {
        const span = typeof actions.captureInsertion === 'function' ? actions.captureInsertion() : undefined
        return actions.insertText(text, span) !== false
      } catch (error) {
        return false
      }
    }

    let sendSeq = 0

    function insertPrompt(sessionId, text) {
      // A named session that has no seat must not fall back to somebody else's draft.
      const actions = sessionId ? inputs.get(sessionId) : actionsFor(undefined)
      if (!actions) { beacon('insert', { ok: false, why: 'no-face', seq: ++sendSeq }); copyText(text); return false }
      focusComposer()
      if (applyInsert(actions, text)) { beacon('insert', { ok: true, seq: ++sendSeq }); return true }
      // Focus and selection settle asynchronously in the composer; one frame later the span maps.
      requestAnimationFrame(() => {
        if (applyInsert(actions, text)) { beacon('insert', { ok: true, why: 'retry', seq: ++sendSeq }); return }
        beacon('insert', { ok: false, why: 'span-missed', seq: ++sendSeq })
        copyText(text)
      })
      return false
    }

    /**
     * What the user typed into the composer — it rides along as the trailing general instruction.
     *
     * Always the card that is actually on screen. `composerEditable()` with no argument falls back
     * to `composerCard()` (the first card in the DOM), and a second conversation kept alive behind
     * this one would answer with its own — empty — draft.
     */
    function readDraftText() {
      const el = composerEditable(onScreenCard())
      if (!el) return ''
      const raw = el.tagName === 'TEXTAREA' ? String(el.value || '') : String(el.innerText || el.textContent || '')
      return raw.replace(/\u200b/g, '').replace(/\u00a0/g, ' ').trim()
    }

    /**
     * The plain-text form of one round — every chip, then whatever the user typed. The composer
     * path no longer needs it (the markers ARE the message), but the smoke test drives prompt
     * assembly straight from here, where a regression is readable without any UI.
     */
    function buildFinalPrompt(items, typed) {
      const list = Array.isArray(items) ? items : [items]
      if (list.length === 0) return ''
      const base = buildPrompt(list, false)
      const extra = String(typed || '').trim()
      return extra ? base + '\n' + extra + '\n' : base
    }

    /**
     * A style tweak in the words a reader uses: `文本颜色` is just `颜色`, and the shared prefix
     * `要改成 · ` is dropped — the label already says what the line is.
     */
    function shortAdjustLabel(label) {
      const text = String(label || '').trim()
      if (text === '文本颜色') return '颜色'
      // 文本 itself must keep its name: stripping the prefix would leave a bare "：" and the card
      // would read `<h1> → ：清空`, which says nothing about what is being changed.
      if (text === '文本') return text
      return text.replace(/^文本/, '')
    }

    function adjustSummary(item) {
      const rows = []
      for (const [label, value] of Object.entries(item.adjustments || {})) {
        // An empty value is not "nothing to say": clearing the copy is a change the model has to
        // carry out, so it reads as `文本：清空` instead of silently vanishing.
        if (value === undefined || value === null) continue
        rows.push(shortAdjustLabel(label) + '：' + (value === '' ? '清空' : value))
      }
      return rows
    }

    /**
     * One annotation as a composer card: the element line, then the ask. Style tweaks read as
     * `颜色：#a25757`, a written note as `标注：这是什么`. The label is deliberately neutral — the
     * same box carries "make it blue" and "what is this", and calling the second one a requirement
     * read like an edit order. The selector, HTML snapshot and current styles are not in the
     * message — the model reads them from the host tool.
     */
    /**
     * The one piece of the source hint worth showing on the card: the component file and line,
     * e.g. `Hero.tsx:12`. The full hint (several `key=value` pairs and framework paths) stays in
     * the message block; the headline only gets what tells the user which file this is.
     */
    function shortSource(item) {
      const hint = String(item.source || '')
      if (!hint) return ''
      // `react /src/Hero.tsx:12:5`, `vue /src/App.vue (App)`, `svelte App.svelte:12` …
      let found = hint.match(/\b(?:react|vue|svelte)\s+(\S+)/)
      // … or a bare path an older picker posted, `src/components/Pricing.tsx:42:9`.
      if (!found) found = hint.match(/(?:^|[\s|])(\S+\.(?:[cm]?[jt]sx?|vue|svelte))(?::(\d+))?/)
      if (found) {
        const raw = found[1]
        const path = raw.split(/[\\/]/).pop().split(':')[0]
        const line = raw.match(/:(\d+)/) || (found[2] ? [null, found[2]] : null)
        return path + (line ? ':' + line[1] : '')
      }
      const pair = hint.match(/data-(?:file|source|component)=([^\s|]+)/)
      return pair ? pair[1].split(/[\\/]/).pop() : ''
    }

    function quoteTextFor(item, many, index) {
      const block = promptBlock(item, many, index)
      const headLine = block.find((line) => line.startsWith('元素：')) || ''
      const asks = adjustSummary(item)
      const typed = String(item.requirement || item.comment || '').replace(/\s+/g, ' ').trim()
      if (typed) asks.push('标注：' + typed)
      const from = shortSource(item)
      const named = item.scope !== 'page' && item.scope !== 'region' && item.name ? '「' + item.name + '」' : ''
      const headText = headLine.replace(/^元素：/, '')
      const first = (many ? '【第 ' + (item.order || index + 1) + ' 处】' : '')
        + named + headText
        + (from && item.scope !== 'page' && item.scope !== 'region' ? '（' + from + '）' : '')
      return asks.length ? first + '\n' + asks.join(' · ') : first
    }

    /** Separates the element line from the ask inside one card label. */
    const CARD_SPLIT = ' → '

    /** Ends the pill row so the sentence below starts its own paragraph (see `ElementRefCard`). */
    const CARD_BREAK = '@[](dsh-element:br)'

    /**
     * Wire form of one card inside the sentence: `@[<h1> 文本“Elia”](dsh-element:2~el-9f3c)`.
     * The transcript swaps the marker for `ElementRefCard`; the model still reads the marker text,
     * and the ref inside it resolves straight back to the host row (element_ref_details).
     */
    function cardMarkup(item, many, index) {
      const order = item.order || index + 1
      // `[` and `]` would break the marker's own grammar: inside the label they are folded to
      // their full-width twins, so the wire stays parseable and the text stays readable.
      const label = quoteTextFor(item, many, index)
        .split('\n').join(CARD_SPLIT)
        .split(']').join('］')
        .split('[').join('［')
      const ref = item.ref ? '~' + String(item.ref) : ''
      return '@[' + label + '](dsh-element:' + order + ref + ')'
    }

    const CARD_STYLE = {
      box: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        boxSizing: 'border-box',
        // Pills share a row and hug their content; a zero-height block after the last one ends the
        // line so the sentence the user typed still starts a paragraph of its own.
        margin: '1px 6px 1px 0',
        padding: '4px 9px 4px 4px',
        borderRadius: '999px',
        border: '1px solid rgba(47,107,255,.14)',
        background: 'rgba(47,107,255,.07)',
        maxWidth: '100%',
        verticalAlign: 'middle',
      },
      badge: {
        flex: '0 0 auto',
        minWidth: '18px',
        height: '18px',
        padding: '0 5px',
        borderRadius: '999px',
        background: '#2f6bff',
        color: '#fff',
        fontSize: '11px',
        fontWeight: 600,
        lineHeight: '18px',
        textAlign: 'center',
      },
      tag: {
        flex: '0 0 auto',
        fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
        fontSize: '11.5px',
        lineHeight: '1.4',
        color: 'var(--dsw-alias-accent-strong, #2f5bd0)',
      },
      text: {
        flex: '0 1 auto',
        minWidth: 0,
        fontSize: '13px',
        lineHeight: '1.4',
        color: 'var(--dsw-alias-label-primary, #111827)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
    }

    /**
     * One annotation, painted as a block inside the user's message. Being a block is the whole
     * point: the sentence the user typed follows it as an ordinary paragraph, on its own line,
     * in the same message.
     */
    function ElementRefCard(props) {
      const data = (props && props.node && props.node.data) || {}
      // The break marker only ends the pill line; it carries nothing else.
      if (data.br) return h('div', { style: { display: 'block', height: 0, margin: 0, padding: 0, fontSize: 0, lineHeight: 0 } })
      const label = typeof data.label === 'string' ? data.label : ''
      const parts = label.split(CARD_SPLIT)
      const head = parts.shift() || ''
      const ask = parts.join(CARD_SPLIT)
      // "【第 2 处】<span> 文本“…”" → order, tag; the ask is the second half. A single card has no
      // such prefix, so its number comes from the marker's own ref (`dsh-element:1`).
      const prefix = head.match(/^【第 (\d+) 处】/)
      const refId = typeof data.ref === 'string' ? data.ref : ''
      // New markers carry the row's stable ref after the number (`2~el-9f3c`), so a
      // renumbered row still paints the right badge.
      const wireCut = refId.indexOf('~')
      const wireOrder = wireCut < 0 ? refId : refId.slice(0, wireCut)
      const order = prefix ? prefix[1] : (/^\d+$/.test(wireOrder) ? wireOrder : '')
      const rest = prefix ? head.slice(prefix[0].length) : head
      const tag = (rest.match(/<[^>\s]+>/) || [''])[0]
      // The wire text stays explicit for the model; the pill only shows which element it is.
      const shortAsk = (ask || head).replace(/标注：|我的要求：/g, '')
      // Clicking the pill is the shortest way back to the element it names. The wire ref after
      // `~` is the row's stable ref; transcripts written before that marker stay static.
      const wireRef = wireCut < 0 ? '' : refId.slice(wireCut + 1)
      const boxProps = {
        style: wireRef ? { ...CARD_STYLE.box, cursor: 'pointer' } : CARD_STYLE.box,
        title: wireRef ? shortAsk + '\n点击在页面中定位' : shortAsk,
        'data-element-ref-card': wireRef || undefined,
      }
      if (wireRef) {
        boxProps.onClick = (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
          if (typeof SHARED.reveal === 'function') SHARED.reveal(wireRef)
        }
      }
      return h('div', boxProps,
        h('span', { style: CARD_STYLE.badge }, order || '·'),
        tag ? h('span', { style: CARD_STYLE.tag }, tag) : null)
    }

    /** Recognizes the wire marker above; `from` is where the renderer resumed scanning. */
    const CARD_RULE = {
      id: 'element-ref',
      order: 30,
      match(text, from) {
        const re = /@\[([^\]\n]*)\]\(dsh-element:([^)\s]+)\)/gu
        for (const found of text.matchAll(re)) {
          if (found.index < from) continue
          return {
            id: 'element-ref',
            start: found.index,
            end: found.index + found[0].length,
            data: found[2] === 'br' ? { br: true } : { label: found[1], ref: found[2] },
          }
        }
        return undefined
      },
    }

    /** The composer face the dock speaks through: the newest captured seat. */
    function primarySessionId() {
      const ids = Array.from(inputs.keys())
      return ids.length ? ids[ids.length - 1] : undefined
    }

    /* ---------------------------------------------------------------------------------------
     * The draft IS the message (the Codex shape).
     *
     * Picking an element types its wire marker into the composer straight away, so there is no
     * assembly step at send time and nothing here ever touches the app's send button: the app
     * reads an ordinary non-empty draft and sends it on its own. The transcript rule turns the
     * marker back into a card, and deleting the marker from the sentence withdraws that row.
     * ------------------------------------------------------------------------------------- */

    /** Wire form on the way back in: `@[<h1> 文本](dsh-element:2~el-9f3c)`. */
    const WIRE_RE = /@\[([^\]\n]*)\]\(dsh-element:([^)\s]+)\)/gu

    /**
     * `2~el-9f3c` → `{ order: '2', ref: 'el-9f3c' }`.
     * Markers written before the ref travelled with them carry the number only, and are matched
     * by order instead — an upgraded draft must not be written a second time.
     */
    function wireParts(raw) {
      const value = String(raw || '')
      if (!value || value === 'br') return null
      const cut = value.indexOf('~')
      if (cut < 0) return { order: value, ref: '' }
      return { order: value.slice(0, cut), ref: value.slice(cut + 1) }
    }

    function draftMarkers(text) {
      const rows = []
      const source = String(text || '')
      for (const found of source.matchAll(WIRE_RE)) {
        const parts = wireParts(found[2])
        if (!parts) continue
        rows.push({ ref: parts.ref, order: parts.order, index: found.index, length: found[0].length })
      }
      return rows
    }

    /** Which annotations the sentence on screen currently carries. */
    function draftRefs(items) {
      const byOrder = new Map()
      for (const item of items) byOrder.set(String(item.order || ''), item.ref)
      const found = new Set()
      for (const row of draftMarkers(readDraftText())) {
        if (row.ref) { found.add(row.ref); continue }
        const hit = byOrder.get(String(row.order))
        if (hit) found.add(hit)
      }
      return found
    }

    /**
     * Which chips have to leave the sentence: the draft still carries their marker, the ledger has
     * no row for them and never spent or withdrew one, and the draft has said so for `limit` ticks
     * in a row — a ledger that is still loading must never cost a live pick. Kept pure so the
     * smoke harness can call it without a window or an editor.
     */
    function orphanMarkersIn(text, isKnown, seen, limit) {
      const drop = []
      for (const row of draftMarkers(text)) {
        if (!row.ref) continue
        if (isKnown(row.ref)) { seen.delete(row.ref); continue }
        const ticks = (seen.get(row.ref) || 0) + 1
        if (ticks < limit) { seen.set(row.ref, ticks); continue }
        seen.delete(row.ref)
        drop.push(row.ref)
      }
      return drop
    }

    /** The editor on screen, with the caret restored to the end of what it already holds. */
    function editableWithCaret() {
      const el = composerEditable(onScreenCard())
      if (!el || typeof document === 'undefined') return null
      try { if (typeof el.focus === 'function') el.focus({ preventScroll: true }) } catch { /* best effort */ }
      try {
        if (document.activeElement !== el) {
          // Not focused: land the pill after the sentence the user wrote, never inside it.
          const selection = typeof window !== 'undefined' ? window.getSelection() : null
          if (selection && typeof document.createRange === 'function') {
            const range = document.createRange()
            range.selectNodeContents(el)
            range.collapse(false)
            selection.removeAllRanges()
            selection.addRange(range)
          }
        }
      } catch { /* selection is best effort */ }
      return el
    }

    /** Types a marker at the caret: through the app's own input face, or the editable itself. */
    function insertAtCaret(text) {
      const actions = actionsFor(visibleSessionId())
      if (actions) {
        focusComposer()
        if (applyInsert(actions, text)) return true
      }
      const el = editableWithCaret()
      if (!el) return false
      let filled = false
      try { filled = document.execCommand('insertText', false, text) === true } catch { filled = false }
      if (!filled && el.tagName === 'TEXTAREA') {
        try {
          el.value = String(el.value || '') + text
          el.dispatchEvent(new Event('input', { bubbles: true }))
          filled = true
        } catch { filled = false }
      }
      return filled
    }

    /** Replaces the whole visible draft — only ever used to take one marker back out. */
    function writeDraftText(text) {
      const actions = actionsFor(visibleSessionId())
      if (actions && typeof actions.setDraft === 'function') {
        try { actions.setDraft(text); return true } catch { /* fall through to the DOM */ }
      }
      const el = editableWithCaret()
      if (!el) return false
      try {
        const selection = typeof window !== 'undefined' ? window.getSelection() : null
        if (selection && typeof document.createRange === 'function') {
          const range = document.createRange()
          range.selectNodeContents(el)
          selection.removeAllRanges()
          selection.addRange(range)
        }
      } catch { /* selection is best effort */ }
      let filled = false
      try { filled = document.execCommand('insertText', false, text) === true } catch { filled = false }
      if (!filled && el.tagName === 'TEXTAREA') {
        try {
          el.value = text
          el.dispatchEvent(new Event('input', { bubbles: true }))
          filled = true
        } catch { filled = false }
      }
      return filled
    }

    function withoutMarkers(text, rows) {
      let next = String(text || '')
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        next = next.slice(0, rows[i].index) + next.slice(rows[i].index + rows[i].length)
      }
      return next.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    }

    /**
     * Locates one marker inside the composer and gives back its span in the draft's own units.
     * A typed marker sits in a text node; a reference chip is its own node and never matches, which
     * is what keeps "take these words out" from touching the chips beside them.
     */
    function findMarkerSpan(editable, wanted) {
      const nodes = []
      const walk = (node) => {
        if (!node) return
        if (node.nodeType === 3) { nodes.push(node); return }
        if (node.nodeType !== 1) return
        if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-composer-chip')) return
        const kids = node.childNodes || []
        for (let i = 0; i < kids.length; i += 1) walk(kids[i])
      }
      walk(editable)
      for (const node of nodes) {
        const value = node.nodeValue || ''
        if (value.indexOf('dsh-element:') < 0) continue
        for (const found of value.matchAll(WIRE_RE)) {
          const parts = wireParts(found[2])
          if (!parts || !wanted(parts, found[0])) continue
          const start = draftUnitWalk(editable, { node, offset: found.index })
          const end = draftUnitWalk(editable, { node, offset: found.index + found[0].length })
          if (start >= 0 && end > start) return { start, end }
        }
      }
      return null
    }

    /**
     * Takes one marker out by splicing its own span, so the chips in the same draft survive.
     * `setDraft` replaces the draft with plain text and removes the inline reference chips on the
     * way, so it is only the fallback for a composer that has no input face to splice through.
     */
    function spliceMarker(wanted) {
      const face = chipFaceFor(visibleSessionId())
      if (!face || typeof face.replace !== 'function') return false
      const editable = composerEditable(onScreenCard())
      if (!editable) return false
      const span = findMarkerSpan(editable, wanted)
      if (!span) return false
      const snapshot = typeof face.snapshot === 'function' ? face.snapshot() : undefined
      if (!snapshot || typeof snapshot.draftRev !== 'number') return false
      let ok = false
      try {
        ok = face.replace({ start: span.start, end: span.end, draftRev: snapshot.draftRev }) === true
      } catch { ok = false }
      beacon('marker-splice', { ok, start: span.start, end: span.end })
      return ok
    }

    /** The chip's ×: drop that row's marker out of the sentence as well. */
    function stripMarker(item) {
      if (!item || !item.ref) return false
      const text = readDraftText()
      if (!text) return false
      const wanted = (row) => row.ref === item.ref
        || (!row.ref && String(row.order) === String(item.order || ''))
      const hits = draftMarkers(text).filter(wanted)
      if (!hits.length) return false
      if (spliceMarker(wanted)) return true
      return writeDraftText(withoutMarkers(text, hits))
    }

    /** Clearing the whole round: every marker leaves the sentence too. */
    function stripAllMarkers() {
      const text = readDraftText()
      if (!text) return false
      const rows = draftMarkers(text)
      if (!rows.length) return false
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        const row = rows[i]
        spliceMarker((parts) => parts.ref === row.ref && String(parts.order) === String(row.order))
      }
      const left = readDraftText() || ''
      const rest = draftMarkers(left)
      if (!rest.length) return true
      // Whatever a splice could not reach still has to leave; the rewrite covers it, chips or not.
      beacon('marker-splice', { ok: false, why: 'fallback', left: rest.length })
      return writeDraftText(withoutMarkers(left, rest))
    }

    /** Rows already typed into a draft, rows the user took back out, and how often we tried. */
    const writtenRefs = new Set()
    const withdrawnRefs = new Set()
    const sentRefs = new Set()
    const writeAttempts = new Map()
    /**
     * Markers restored from the app's saved draft that no ledger row claims. This renderer never
     * typed those chips, so the sweep above cannot see them; they are counted over a few ticks
     * before the chip is taken out, so a ledger that is still loading never costs a live pick.
     */
    const orphanMarkerSeen = new Map()
    /**
     * Chips the app accepted but that were not on screen yet: the insert call can report success
     * while the editor rebuilds its draft around the span, and a chip that never shows up looked
     * exactly like "the pick did nothing". Each entry is checked on the following ticks.
     */
    const pendingChipChecks = []
    /**
     * Drafts whose chip was seen in the composer and whose confirmation POST is still in flight.
     * A draft only takes a number once that POST succeeds; until then later drafts wait, so two
     * chips never claim the same slot.
     */
    const confirmingShots = new Set()
    // Refs whose chip was actually seen in the composer on this tick. The floating toolbar's Send
    // waits for every draft of the round to appear here before submitting the message.
    const toolbarState = { present: new Set(), sending: false }
    let lastPresent = new Set()
    let lastSessionKey = ''
    /**
     * The sentence as it was on the previous tick, and when the last round left the editor.
     *
     * Both exist for one reason: a pick belongs to the message you are writing right now. Once
     * that message is gone from the editor the pick is spent — and a row that shows up afterwards
     * (a page re-posting its draft, a reload, a late poll) must not be typed in front of the next
     * message as if it had just been picked.
     */
    let lastText = ''
    // 0 until this interface has actually seen the editor go from text to empty. Starting at
    // "now" dropped every chip picked before a reload as stale before the restored draft arrived.
    let composerEmptyAt = 0

    /* ---- Native chips (the Codex shape, on the app's own rail) ------------------------------
     * DSH exposes `conversation.input.for(actx).insertReference(reference, span)` for the editor
     * and `inputTriggers.registerSource({ codec })` for the submit side. Inserting through them
     * puts a real reference chip in the composer instead of literal marker text; the chip's
     * clipboard projection is the very same wire marker, so the draft text, the transcript rule
     * and every `draftMarkers()` reader below keep working untouched.
     * --------------------------------------------------------------------------------------- */

    /** Chip identity: `2~el-9f3c` — the number travels inside the ref, so it never renumbers. */
    function chipRef(item) {
      return String(item.order || '') + '~' + String(item.ref || '')
    }

    /** What the composer shows inside the chip: `<textarea> 1`. */
    function chipLabel(item) {
      return '<' + String(item.tag || 'div') + '> ' + String(item.order || '')
    }

    /** What a hovering chip should reveal: the note the user wrote for this pick, if any. */
    function chipTipText(item) {
      return String(item.requirement || item.comment || '').replace(/\s+/g, ' ').trim()
    }

    /** The wire marker of one ref; the row rebuilds it verbatim when it is still around. */
    function wireForRef(ref) {
      const parts = wireParts(ref)
      const row = parts && parts.ref
        ? store.items.find((item) => String(item.ref) === String(parts.ref))
        : undefined
      if (row) return cardMarkup(row, false, 0)
      return '@[' + '元素' + '](dsh-element:' + String(ref) + ')'
    }

    /** Session-scope chip faces handed in by the composer seat (one per conversation). */
    const chipFaces = new Map()
    let looseChipFace = null

    /**
     * Resolves the chip face for one session exactly like the app's own queue dock does:
     * the slot receives a session id, the chip verb lives on that session's scope context.
     *
     * `ctx.get` reads a service without the inject requirement, so the plugin does not have to
     * depend on `sessions` / `conversation` for this one call (they are not always there when
     * the composer dock is first injected).
     */
    function resolveChipFace(ctx, sessionId) {
      try {
        const root = ctx || applied
        const sessions = root && typeof root.get === 'function' ? root.get('sessions') : undefined
        // Two documented ways to the same Session scope: the id lookup, and the binding the app
        // itself hands around (a binding carries the session's own ctx). A task that has just been
        // opened may answer only the second, which is exactly the case that used to fall to text.
        let actx
        let via = 'none'
        if (sessions && sessionId) {
          if (typeof sessions.scope === 'function') {
            try { actx = sessions.scope(sessionId) || undefined } catch (error) { actx = undefined }
            if (actx) via = 'scope'
          }
          if (!actx && typeof sessions.binding === 'function') {
            try {
              const binding = sessions.binding(sessionId)
              actx = (binding && binding.ctx) || undefined
            } catch (error) {
              actx = undefined
            }
            if (actx) via = 'binding'
          }
        }
        const conversation = actx && typeof actx.get === 'function' ? actx.get('conversation') : undefined
        const input = conversation && conversation.input && typeof conversation.input.for === 'function'
          ? conversation.input.for(actx)
          : undefined
        if (!input || typeof input.insertReference !== 'function') {
          beacon('chip-face', { ok: false, why: 'unavailable', scoped: !!actx, hasInput: !!input, via })
          return null
        }
        beacon('chip-face', { ok: true, via })
        return {
          insert: (reference, span) => {
            try {
              return input.insertReference(reference, span) === true
            } catch {
              // A shell disposed between capture and insert reports false, like a refused span.
              return false
            }
          },
          /**
           * Note the insertion point through the same facade the chip goes in through. The seat's
           * captured actions can be missing — the hero row never mounts one — while the shell
           * always keeps an InputActions face beside the editor that captures its own caret.
           */
          capture: () => {
            try {
              const face = input.actions
              return face && typeof face.captureInsertion === 'function' ? face.captureInsertion() : undefined
            } catch {
              return undefined
            }
          },
          /**
           * Take one chip back out through the app's own editor. `insertText('', span)` is the
           * frozen plain-text splice; `consumeToken` is the same splice with a span CAS, kept as a
           * fallback for shells whose frozen face predates it.
           */
          replace: (span) => {
            try {
              if (typeof input.insertText === 'function' && input.insertText('', span) === true) return true
              if (typeof input.consumeToken === 'function' && input.consumeToken({ kind: 'span', span }) === true) return true
              return false
            } catch {
              return false
            }
          },
          focus: () => {
            try { input.focus() } catch {
              /* a composer that cannot take focus keeps the text fallback */
            }
          },
          snapshot: () => {
            try {
              const store = input.state
              return store && typeof store.getSnapshot === 'function' ? store.getSnapshot() : undefined
            } catch {
              return undefined
            }
          },
        }
      } catch (error) {
        beacon('chip-face', { ok: false, why: String((error && error.message) || error) })
        return null
      }
    }

    /** The chip face for the conversation on screen, resolving it on demand when the seat has not. */
    function chipFaceFor(sessionId) {
      const key = sessionId || visibleSessionId()
      const cached = (key && chipFaces.get(key)) || (key === 'new-task' && looseChipFace) || (!key && looseChipFace)
      if (cached) return cached
      // The seat only hands us its face when the app renders it for that session; a pick made in
      // the sidebar can arrive before that. Resolve the face here instead of degrading to text.
      const fresh = resolveChipFace(applied, key && key !== 'new-task' ? key : undefined)
      if (fresh) {
        if (key && key !== 'new-task') chipFaces.set(key, fresh)
        else looseChipFace = fresh
        beacon('chip-face', { ok: true, why: 'resolved', late: true })
      }
      return fresh
    }

    /**
     * Walks a composer in the draft's own units. A reference chip reads as its whole label on
     * screen, but the editor's own text keeps a single placeholder character for it, so chips are
     * counted as one and their labels are skipped. Every span handed back to the app must be in
     * these units (`snapshot.draft` is the clipboard projection, where a chip expands again).
     * @param editable - the composer's contenteditable
     * @param stop - optional `{ node, offset }`; counting ends there and `-1` means "not reached"
     */
    function draftUnitWalk(editable, stop) {
      // A plain textarea keeps its text in `value`, not in child nodes, and can never hold a chip:
      // its characters are already draft units.
      if (editable && String(editable.tagName || '').toUpperCase() === 'TEXTAREA') {
        const value = String(editable.value || '')
        if (!stop) return value.length
        return stop.node === editable ? Math.min(stop.offset, value.length) : -1
      }
      let count = 0
      let hit = false
      const walk = (node) => {
        if (hit || !node) return
        if (node.nodeType === 3) {
          const value = node.nodeValue || ''
          if (stop && node === stop.node) { count += Math.min(stop.offset, value.length); hit = true; return }
          count += value.length
          return
        }
        if (node.nodeType !== 1) return
        if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-composer-chip')) {
          if (stop && node === stop.node) { hit = true; return }
          count += 1
          return
        }
        const kids = node.childNodes || []
        const limit = stop && node === stop.node ? Math.min(stop.offset, kids.length) : kids.length
        for (let i = 0; i < limit && !hit; i += 1) walk(kids[i])
        if (stop && node === stop.node) hit = true
      }
      walk(editable)
      return stop && !hit ? -1 : count
    }

    /** Caret offset inside one contenteditable, in the draft's own units (a chip counts as one). */
    function caretOffsetIn(editable) {
      try {
        const doc = editable.ownerDocument || document
        const selection = doc && typeof doc.getSelection === 'function' ? doc.getSelection() : null
        if (!selection || !selection.rangeCount) return -1
        const range = selection.getRangeAt(0)
        if (!editable.contains(range.startContainer)) return -1
        return draftUnitWalk(editable, { node: range.startContainer, offset: range.startOffset })
      } catch {
        return -1
      }
    }

    /** How long that composer's draft is, in the same units. */
    function draftLengthIn(editable) {
      try {
        return draftUnitWalk(editable, null)
      } catch {
        return -1
      }
    }

    /** Labels of the chip nodes currently sitting in the composer, as the app renders them. */
    function chipLabelsOnScreen() {
      const labels = []
      try {
        const card = onScreenCard()
        const nodes = card && typeof card.querySelectorAll === 'function'
          ? card.querySelectorAll('[data-composer-chip="element"]')
          : []
        for (let i = 0; i < nodes.length; i += 1) {
          const text = String(nodes[i].textContent || '').replace(/\s+/g, ' ').trim()
          if (text) labels.push(text)
        }
      } catch {
        /* a card that cannot be searched keeps the plain marker path */
      }
      return labels
    }

    /** Inserts one native reference chip at the caret; false means "use the text fallback". */
    function insertChip(item) {
      const key = visibleSessionId()
      const face = chipFaceFor(key)
      const actions = actionsFor(key)
      if (!face) { beacon('chip-insert', { ok: false, why: 'no-face', key: String(key || '(none)') }); return false }
      const ref = chipRef(item)
      const wire = cardMarkup(item, false, 0)
      const reference = {
        source: 'element',
        ref,
        label: chipLabel(item),
        appearance: 'file',
        clipboardText: wire,
      }
      // The click came from the sidebar, so the composer is usually cold: take it, then ask the
      // app for the insertion span. The face asks its own editor, which works even where no seat
      // ever captured that editor's actions (the hero row); the captured actions are the fallback.
      // A cold editor reports no selection, so rebuild the span from the draft's own revision as
      // the last resort instead of degrading to plain text.
      try { face.focus() } catch { /* handled below */ }
      let span
      let captureVia = 'face'
      try { span = typeof face.capture === 'function' ? face.capture() : undefined } catch {
        span = undefined
      }
      if (!span || typeof span.draftRev !== 'number') {
        captureVia = 'actions'
        try { span = actions && typeof actions.captureInsertion === 'function' ? actions.captureInsertion() : undefined } catch {
          span = undefined
        }
      }
      if (span && typeof span.draftRev === 'number') {
        beacon('chip-span', { ok: true, via: captureVia, hasActions: !!actions })
      }
      if (!span || typeof span.draftRev !== 'number') {
        const snapshot = typeof face.snapshot === 'function' ? face.snapshot() : undefined
        if (snapshot && typeof snapshot.draftRev === 'number') {
          // The span is in the draft's own units, where a chip is a single character. `snapshot.draft`
          // is the clipboard projection, in which the same chip expands to its whole line, so its
          // length is not the end of the text: count the composer itself, and keep the snapshot only
          // as the fallback for a page without one.
          const editable = composerEditable(onScreenCard())
          const at = editable ? caretOffsetIn(editable) : -1
          const length = editable
            ? draftLengthIn(editable)
            : typeof snapshot.draft === 'string' ? snapshot.draft.length : -1
          if (length >= 0) {
            const start = at >= 0 && at <= length ? at : length
            span = { start, end: start, draftRev: snapshot.draftRev }
            beacon('chip-span', { ok: true, why: 'rebuilt', start, length })
          }
        }
      }
      if (!span || typeof span.draftRev !== 'number') {
        beacon('chip-insert', { ok: false, why: 'no-span' })
        return false
      }
      try {
        if (face.insert(reference, span) !== true) {
          beacon('chip-insert', { ok: false, why: 'rejected', start: span.start, rev: span.draftRev })
          return false
        }
      } catch (error) {
        beacon('chip-insert', { ok: false, why: String((error && error.message) || error) })
        return false
      }
      // The app accepted the insertion, but "accepted" only means the span and revision matched:
      // the chip still has to appear. Check it on the next tick instead of trusting the return.
      pendingChipChecks.push({ ref, label: reference.label, until: Date.now() + 1200 })
      beacon('chip-insert', { ok: true, ref })
      return true
    }

    function insertMarker(item) {
      // Always the single-card shape: the number lives in the wire (`2~el-9f3c`), so a chip added
      // later never has to renumber the pills already sitting in the sentence.
      if (!insertAtCaret(cardMarkup(item, false, 0))) return false
      beacon('draft-insert', { ok: true, ref: item.ref, order: item.order })
      return true
    }

    /**
     * How long a pick waits for the composer's chip rail before it degrades to plain text. Only a
     * conversation that already has an id can be outrun by its own seat (the seat renders a moment
     * after the sidebar pick arrives). An unnamed composer has no session to scope at all, so it
     * degrades at once: waiting there would only leave the draft empty for the user.
     */
    const CHIP_GRACE_MS = 2000
    const chipGrace = new Map()

    /**
     * Prefers the app's own chip; types the marker when that rail is missing.
     * @returns {'chip'|'text'|'wait'|false} `wait` means "retry next tick, nothing was written"
     */
    function insertAnnotation(item) {
      if (insertChip(item)) return 'chip'
      const key = visibleSessionId()
      if (!key || key === NEW_TASK_KEY) return insertMarker(item) ? 'text' : false
      const ref = String(item.ref || '')
      const now = Date.now()
      const until = chipGrace.get(ref) || 0
      if (!until) {
        chipGrace.set(ref, now + CHIP_GRACE_MS)
        beacon('chip-wait', { ref, session: key, ms: CHIP_GRACE_MS })
        return 'wait'
      }
      if (now < until) return 'wait'
      chipGrace.delete(ref)
      beacon('chip-degrade', { ref, session: key })
      return insertMarker(item) ? 'text' : false
    }

    /**
     * Keeps the sentence and the host rows in step, once per tick:
     *  - a row with no marker gets one (a fresh pick),
     *  - a marker the user deleted takes its row down with it,
     *  - a marker that vanished because the app emptied the editor means the round went out.
     */
    /** When the user actually made this pick (ms), 0 when the row does not say. */
    function pickedAtOf(item) {
      if (!item || typeof item !== 'object') return 0
      for (const field of [item.pickedAt, item.receivedAt, item.at]) {
        const at = typeof field === 'string' ? Date.parse(field) : 0
        if (Number.isFinite(at) && at > 0) return at
      }
      return 0
    }

    /**
     * The draft's chip is visible in the composer. Tell the host, which turns its candidate number
     * into a real one and pushes the remaining unconfirmed drafts to the next candidate slot.
     * @returns {Promise<boolean>} true when the host accepted this draft as shown
     */
    async function confirmDraftShown(item) {
      const draftId = String((item && item.draftId) || '')
      const ref = String((item && item.ref) || '')
      if (!draftId || !ref || confirmingShots.has(ref)) return false
      confirmingShots.add(ref)
      try {
        const data = await postJson('/chip', { draftId, ref })
        const assigned = Number(data && data.order) || 0
        if (data && data.ok && assigned > 0) {
        announceOrder(draftId, data.ref || ref, assigned, data.session)
          if (Array.isArray(data.pending)) {
            for (const row of data.pending) {
              if (row && row.draftId && Number(row.order) > 0) {
          announceProvisional(row.draftId, row.ref || '', Number(row.order), data.session)
              }
            }
          }
          beacon('chip-shown', { ok: true, ref, order: assigned })
          await store.refresh()
          return true
        }
        beacon('chip-shown', { ok: false, ref })
        return false
      } finally {
        confirmingShots.delete(ref)
      }
    }

    function syncDraft() {
      try {
        if (typeof document === 'undefined') { toolbarState.present = new Set(); return }
        const card = onScreenCard()
        if (!composerEditable(card)) {
          toolbarState.present = new Set()
          beacon('sync-skip', { why: 'no-composer', card: !!card })
          return
        }
        // A chip that was "inserted" last tick has to be visible now. If it never shows up, forget
        // the success so the row is retried with a fresh span instead of silently staying missing.
        if (pendingChipChecks.length) {
          const labels = chipLabelsOnScreen()
          const waiting = pendingChipChecks.splice(0)
          for (const check of waiting) {
            if (labels.indexOf(check.label) >= 0) continue
            if (Date.now() < check.until) { pendingChipChecks.push(check); continue }
            writtenRefs.delete(check.ref)
            beacon('chip-verify', { ok: false, label: check.label })
          }
        }
        const key = visibleSessionId()
        if (key !== lastSessionKey) { lastSessionKey = key; lastPresent = new Set(); toolbarState.present = new Set(); orphanMarkerSeen.clear() }
        const items = visibleItems(key).slice().sort(byOrderly)
        const present = draftRefs(items)
        // A native chip is its own row in the draft. Its ref still names the ledger row after the
        // host renumbers a round; the visible label may lag behind until reconcileChipNumbers has
        // rewritten the chip. Older shells that cannot list occurrences fall back to labels.
        const labels = chipLabelsOnScreen()
        let occurrences = chipOccurrencesOnScreen(key)
        if (occurrences && occurrences.length === 0 && labels.length > 0) occurrences = null
        if (occurrences && occurrences.length) {
          for (const occ of occurrences) {
            for (const item of items) if (occurrenceIsFor(occ, item)) { present.add(item.ref); break }
          }
          reconcileChipNumbers(items)
        } else {
          // A native chip's label is what survives in the draft. Without this, deleting a chip with
          // the keyboard would leave the item behind in the row above.
          for (const label of labels) {
            for (const item of items) if (chipLabel(item) === label) present.add(item.ref)
          }
        }
        // Snapshot before any cleanup below: this is exactly what the composer shows right now.
        toolbarState.present = new Set(present)
        const text = readDraftText()
        const byRef = new Map(items.map((item) => [item.ref, item]))
        // A draft only becomes a numbered annotation once its chip is really on screen. The host
        // is told now; its reply gives this pin its final number and moves the pending drafts on.
        for (const item of items) {
          if (item.shown !== false || !present.has(item.ref) || !item.draftId) continue
          void confirmDraftShown(item)
        }
        // Leaving annotation mode clears the ledger (/clear on disarm or page reload, the picker's
        // own draft removals). A native chip is the app's node, so nothing else takes it out of the
        // sentence — without this the chip of a cancelled pick rides the next message. Sent rounds
        // are skipped: their chips left with the message (or must survive a failed submit).
        for (const ref of [...writtenRefs]) {
          if (byRef.has(ref)) continue
          if (spentRefs.has(ref) || withdrawnRefs.has(ref)) { writtenRefs.delete(ref); continue }
          removeOrphanChip(ref)
        }
        // A reload restores the sentence from the app's saved draft, markers and all, but this
        // renderer never typed those chips — so the sweep above cannot find them. Trust the draft
        // instead: a marker no row claims belongs to a round that was cleared or cancelled, and its
        // chip must leave the sentence too. Counted over a few ticks so a ledger that is still
        // loading never takes a live pick with it.
        if (store.loaded) {
          const known = (ref) => byRef.has(ref) || spentRefs.has(ref) || withdrawnRefs.has(ref)
          for (const ref of orphanMarkersIn(text, known, orphanMarkerSeen, 4)) removeOrphanChip(ref)
        }
        const gone = []
        for (const ref of lastPresent) if (!present.has(ref) && byRef.has(ref)) gone.push(byRef.get(ref))
        if (gone.length) {
          if (present.size === 0 && text === '') {
            lastPresent = present
            lastText = text
            composerEmptyAt = Date.now()
            void finishRound(gone)
            return
          }
          for (const item of gone) { withdrawnRefs.add(item.ref); void discardItem(item) }
        }
        // A row picked before the editor last went empty belongs to the message that already left,
        // not this one. Pages re-post their draft on load and reloads replay the ledger; without
        // this the same chip gets typed in front of every message the user writes afterwards.
        const stale = items.filter((item) => (
          !present.has(item.ref)
          && pickedAtOf(item) > 0
          && pickedAtOf(item) < composerEmptyAt - 1500
        ))
        if (stale.length) {
          const refs = stale.map((item) => item.ref)
          for (const ref of refs) { withdrawnRefs.add(ref); spentRefs.add(ref) }
          void postJson('/consume', { refs }).catch(() => {})
          beacon('stale-drop', { count: refs.length })
        }
        const live = stale.length ? items.filter((item) => !spentRefs.has(item.ref)) : items
        // A pick that is already spent must not stay in the sentence: the app sometimes restores the
        // draft with its chip still in front, and that chip would ride the next message.
        for (const item of items) {
          if ((spentRefs.has(item.ref) || withdrawnRefs.has(item.ref)) && present.has(item.ref)) stripMarker(item)
        }
        // 还没在输入框露面的草稿共用本轮的下一个候选号。同一时刻只往输入框送一条：等这条真的
        // 出现并被宿主确认（下一条的候选号随之 +1）之后，再送下一条，chip 的号码才不会撞车。
        const openBatch = store.openBatches && store.openBatches[key]
        const slot = (openBatch ? Number(store.orders && store.orders[openBatch]) || 0 : 0) + 1
        const provisionalBusy = confirmingShots.size > 0
          || pendingChipChecks.some((check) => {
            const waiting = byRef.get(check.ref)
            return !!waiting && waiting.shown === false
          })
        let placedProvisional = false
        for (const item of live) {
          if (present.has(item.ref) || writtenRefs.has(item.ref) || withdrawnRefs.has(item.ref)) continue
          const tries = writeAttempts.get(item.ref) || 0
          if (tries >= 3) continue
          const provisional = item.shown === false
          if (provisional) {
            if (provisionalBusy || placedProvisional) continue
            if ((Number(item.order) || 0) !== slot) continue
          }
          const placed = insertAnnotation(item)
          // Still waiting for the chip rail: nothing was written, so this is not an attempt.
          if (placed === 'wait') continue
          writeAttempts.set(item.ref, tries + 1)
          if (placed) {
            writtenRefs.add(item.ref)
            if (provisional) placedProvisional = true
          }
        }
        lastPresent = present
        // The editor had a sentence a tick ago and is empty now: that round went out (or the user
        // wiped it). Everything still pending belongs to it — spend it instead of carrying it over.
        if (text === '' && lastText !== '' && present.size === 0) {
          composerEmptyAt = Date.now()
          if (live.length) void finishRound(live)
        }
        lastText = text
        // Cmd/Ctrl+click means "send this now": the pick asked for it, so hand the round over as
        // soon as its chip is in the draft. One attempt per ref — a failed submit must not loop.
        const outgoing = items.filter((item) => item.send && !sentRefs.has(item.ref))
        if (outgoing.length) {
          for (const item of outgoing) sentRefs.add(item.ref)
          scheduleAutoSend(outgoing)
        }
      } catch (error) {
        beacon('draft-sync', { ok: false, why: String((error && error.message) || error) })
      }
    }

    /**
     * Send the round the picker just made (Cmd/Ctrl+click). Two frames: the first lets the chip
     * land in the editor, the second lets the app see a non-empty draft before it submits.
     */
    function scheduleAutoSend(rows) {
      const key = visibleSessionId()
      const fire = () => {
        const actions = actionsFor(key)
        if (!actions || typeof actions.submit !== 'function') {
          beacon('auto-send', { ok: false, why: 'no-submit' })
          return
        }
        try {
          actions.submit()
          beacon('auto-send', { ok: true, count: rows.length })
          void finishRound(rows)
        } catch (error) {
          beacon('auto-send', { ok: false, why: String((error && error.message) || error) })
        }
      }
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => requestAnimationFrame(fire))
      } else {
        fire()
      }
    }

    /**
     * The app paints our chip through its own ReferenceChip (transparent background, theme
     * colour text). The user asked for a blue capsule instead, so the chip gets its own skin:
     * a filled pill, white label, and a little breathing room — the ledger row above the
     * composer was the old way of showing picks and is gone now.
     */
    const CHIP_CSS = '[data-composer-chip="element"]{display:inline-flex!important;align-items:center;'
      + 'gap:3px;margin:0 2px;padding:1px 8px 1px 6px!important;border-radius:999px!important;'
      + 'background:#1d9bf0!important;color:#fff!important;font-size:12px!important;line-height:18px!important;'
      + 'max-width:240px;white-space:nowrap;vertical-align:middle!important;user-select:none}'
      + '[data-composer-chip="element"] *{color:#fff!important}'
      + '[data-composer-chip="element"]:hover{background:#0f7fd6!important}'

    function installChipCss() {
      if (typeof document === 'undefined' || !document.head) return
      try {
        if (document.head.querySelector('style[data-element-ref="chip-css"]')) return
        const style = document.createElement('style')
        style.setAttribute('data-element-ref', 'chip-css')
        style.textContent = CHIP_CSS
        document.head.appendChild(style)
      } catch (error) {
        beacon('chip-css', { ok: false, why: String((error && error.message) || error) })
      }
    }

    /**
     * The app's own chip tooltip only repeats the label. While the pointer is on a chip, show the
     * annotation text the user wrote for that pick, so it explains itself without opening anything.
     */
    function installChipTips() {
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
      let tip = null
      let current = ''

      const hide = () => {
        current = ''
        if (tip) tip.style.display = 'none'
      }

      const ensureTip = () => {
        if (tip) return tip
        tip = document.createElement('div')
        tip.setAttribute('data-element-ref', 'chip-tip')
        tip.style.cssText = [
          'position:fixed', 'z-index:2147483000', 'display:none', 'max-width:320px',
          'padding:8px 10px', 'border-radius:8px', 'box-sizing:border-box',
          'background:#1f2937', 'color:#fff', 'font:12px/18px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
          'box-shadow:0 8px 24px rgba(0,0,0,.24)', 'pointer-events:none', 'word-break:break-word',
        ].join(';')
        if (document.body) document.body.appendChild(tip)
        return tip
      }

      const show = (chip) => {
        const label = String(chip.textContent || '').trim()
        if (!label) return hide()
        const item = visibleItems(visibleSessionId()).find((row) => row && chipLabel(row) === label)
        if (!item) return hide()
        const ask = chipTipText(item)
        if (!ask) return hide()
        if (current === item.ref) return
        current = item.ref
        const node = ensureTip()
        node.textContent = ''
        const head = document.createElement('div')
        head.textContent = chipLabel(item)
        head.style.cssText = 'font-weight:600;margin-bottom:2px;opacity:.82'
        const body = document.createElement('div')
        body.textContent = ask
        node.appendChild(head)
        node.appendChild(body)
        node.style.display = 'block'
        const box = chip.getBoundingClientRect ? chip.getBoundingClientRect() : null
        if (!box) return
        const width = node.offsetWidth || 0
        const height = node.offsetHeight || 0
        const viewport = (typeof window !== 'undefined' && window.innerWidth) || 0
        const left = box.left + (box.width || 0) / 2 - width / 2
        let top = box.top - height - 8
        if (top < 8) top = (box.bottom || 0) + 8
        node.style.left = Math.max(8, Math.min(left, Math.max(8, viewport - width - 8))) + 'px'
        node.style.top = Math.max(8, top) + 'px'
      }

      const chipOf = (event) => {
        const target = event && event.target
        return target && target.closest ? target.closest('[data-composer-chip="element"]') : null
      }

      const onOver = (event) => {
        const chip = chipOf(event)
        if (chip) {
          // The app's title only says the label; this says what the pick is for.
          if (chip.getAttribute && chip.getAttribute('title')) chip.removeAttribute('title')
          show(chip)
          return
        }
        if (tip) hide()
      }

      const onOut = (event) => {
        const chip = chipOf(event)
        if (!chip) return
        const to = event.relatedTarget
        const next = to && to.closest ? to.closest('[data-composer-chip="element"]') : null
        if (!next) hide()
      }

      document.addEventListener('mouseover', onOver, true)
      document.addEventListener('mouseout', onOut, true)
      if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('scroll', hide, true)

      return () => {
        document.removeEventListener('mouseover', onOver, true)
        document.removeEventListener('mouseout', onOut, true)
        if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('scroll', hide, true)
        if (tip && tip.parentNode) tip.parentNode.removeChild(tip)
        tip = null
      }
    }

    /**
     * 0.3 exposes `openReference` on a trigger source, but the editor can swallow the chip click
     * that would call it (the click has to land exactly like a text selection to reach the command).
     * A chip click is a navigation request either way, so we listen ourselves: capture phase, our
     * own chips only, and stop the editor from reading the click as a caret placement.
     */
    function installChipClick() {
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
      const chipOf = (event) => {
        const target = event && event.target
        return target && target.closest ? target.closest('[data-composer-chip="element"]') : null
      }
      const onClick = (event) => {
        if (!event || event.button !== 0 || event.detail > 1 || event.defaultPrevented) return
        const chip = chipOf(event)
        if (!chip) return
        // The chip's own remove control is not a navigation request.
        const target = event.target
        if (target && target !== chip && target.closest && target.closest('button,[role="button"]')) return
        const label = String(chip.textContent || '').trim()
        if (!label) return
        let item = null
        try {
          item = visibleItems(visibleSessionId()).find((row) => row && chipLabel(row) === label) || null
        } catch {
          item = null
        }
        if (!item) return
        event.preventDefault()
        event.stopPropagation()
        if (typeof SHARED.reveal === 'function') SHARED.reveal(item.ref)
        beacon('chip-click', { ok: true })
      }
      document.addEventListener('click', onClick, true)
      return () => document.removeEventListener('click', onClick, true)
    }

    /**
     * A chip occurrence's offset is in clipboard coordinates; the spans the editor accepts are in
     * detect coordinates, where every chip counts as one placeholder. Subtract the difference the
     * occurrences before it introduce.
     */
    function detectSpanOf(occurrences, target) {
      if (!target || typeof target.offset !== 'number') return null
      let before = 0
      for (const row of occurrences || []) {
        if (!row || typeof row.offset !== 'number' || typeof row.length !== 'number') continue
        if (row.offset + row.length <= target.offset) before += Math.max(0, row.length - 1)
      }
      const start = target.offset - before
      return { start, end: start + 1 }
    }

    /** The chip occurrence that belongs to one ledger ref (`ref` on the node is `order~ref`). */
    function chipOccurrenceOf(occurrences, ref) {
      const suffix = '~' + String(ref || '')
      return (occurrences || []).find((row) => (
        row && row.source === 'element' && String(row.ref || '').endsWith(suffix)
      ))
    }

    /** Native chips sitting in the composer right now, or null when the editor cannot list them. */
    function chipOccurrencesOnScreen(sessionId) {
      try {
        const face = chipFaceFor(sessionId || visibleSessionId())
        const snapshot = face && typeof face.snapshot === 'function' ? face.snapshot() : undefined
        if (!snapshot || !Array.isArray(snapshot.occurrences)) return null
        return snapshot.occurrences
      } catch {
        return null
      }
    }

    /** Does this native chip belong to that ledger row? A chip's `ref` is `order~ledgerRef`. */
    function occurrenceIsFor(occ, item) {
      if (!occ || !item || occ.source !== 'element') return false
      const ref = String(item.ref || '')
      const raw = String(occ.ref || '')
      return raw === ref || raw.endsWith('~' + ref)
    }

    /**
     * A native chip freezes its number in its ref and label when it is inserted. When the host
     * closes the gap after an annotation is removed, rewrite each chip whose frozen number no
     * longer matches its ledger row. One chip per tick: the editor may only publish the new
     * revision on its next frame, and the periodic draft sync retries until every chip lines up.
     */
    function reconcileChipNumbers(items, presetFace) {
      try {
        const face = presetFace || chipFaceFor(visibleSessionId())
        if (!face || typeof face.insert !== 'function' || typeof face.snapshot !== 'function') return false
        const snapshot = face.snapshot()
        if (!snapshot || typeof snapshot.draftRev !== 'number' || !Array.isArray(snapshot.occurrences)) return false
        for (const occ of snapshot.occurrences) {
          if (!occ || occ.source !== 'element') continue
          const raw = String(occ.ref || '')
          const cut = raw.indexOf('~')
          if (cut < 0) continue
          const ref = raw.slice(cut + 1)
          const item = items.find((row) => row && row.ref === ref)
          if (!item || spentRefs.has(ref) || withdrawnRefs.has(ref)) continue
          const wanted = chipRef(item)
          const label = chipLabel(item)
          if (raw === wanted && occ.label === label) continue
          const span = detectSpanOf(snapshot.occurrences, occ)
          if (!span) continue
          const reference = {
            source: 'element',
            ref: wanted,
            label,
            appearance: 'file',
            clipboardText: cardMarkup(item, false, 0),
          }
          const done = face.insert(reference, { start: span.start, end: span.end, draftRev: snapshot.draftRev })
          if (done === true) {
            for (const check of pendingChipChecks) {
              if (String(check.ref || '') !== raw) continue
              check.ref = wanted
              check.label = label
            }
          }
          beacon('chip-renumber', { ok: done === true, ref: item.ref, order: item.order })
          return done === true
        }
        return false
      } catch {
        return false
      }
    }

    /**
     * The ledger row is gone but its chip is still in the draft (annotation mode left, page
     * reloaded, the round was cleared). Take the chip out through the app's own editor; when the
     * shell cannot resolve a face there is nothing safe to splice, so the next tick retries.
     */
    function removeOrphanChip(ref, sessionId) {
      try {
        const face = chipFaceFor(sessionId || visibleSessionId())
        const snapshot = face && face.snapshot ? face.snapshot() : undefined
        // No usable face yet (session switching, composer rebuilding): keep the record and retry.
        if (!face || !face.replace || !snapshot || typeof snapshot.draftRev !== 'number'
          || !Array.isArray(snapshot.occurrences)) return false
        const occ = chipOccurrenceOf(snapshot.occurrences, ref)
        if (!occ) { writtenRefs.delete(ref); return true }
        const span = detectSpanOf(snapshot.occurrences, occ)
        if (!span) return false
        const removed = face.replace({ start: span.start, end: span.end, draftRev: snapshot.draftRev })
        if (removed) writtenRefs.delete(ref)
        beacon('chip-orphan', { ref, removed })
        return removed === true
      } catch {
        /* the composer may be mid-rebuild; the next tick tries again */
        return false
      }
    }

    /** Last resort when the editor never handed us a span: delete through the native editing pipeline. */
    function wipeChipNode(node) {
      try {
        const selection = typeof window !== 'undefined' && window.getSelection ? window.getSelection() : null
        if (!selection || !node) return false
        const range = document.createRange()
        range.selectNode(node)
        selection.removeAllRanges()
        selection.addRange(range)
        return document.execCommand('delete') === true
      } catch {
        return false
      }
    }

    /**
     * Take one pick back out of the sentence: claim the ref here first so the sync loop cannot paste
     * it back, then let the app delete its own chip node, then tell the host to drop the draft row.
     */
    async function killChip(item, chip) {
      if (!item || !item.ref) return false
      const ref = item.ref
      spentRefs.add(ref)
      withdrawnRefs.add(ref)
      store.notify()
      let removed = false
      try {
        const face = chipFaceFor(visibleSessionId())
        const snapshot = face && face.snapshot ? face.snapshot() : undefined
        if (face && face.replace && snapshot && typeof snapshot.draftRev === 'number' && Array.isArray(snapshot.occurrences)) {
          const want = chipRef(item)
          const occ = snapshot.occurrences.find((row) => row && row.source === 'element' && String(row.ref) === want)
          const span = occ ? detectSpanOf(snapshot.occurrences, occ) : null
          if (span) removed = face.replace({ start: span.start, end: span.end, draftRev: snapshot.draftRev })
        }
        if (!removed && chip) removed = wipeChipNode(chip)
      } catch (error) {
        beacon('chip-kill', { ok: false, why: String((error && error.message) || error) })
      }
      const ok = await discardItem(item)
      beacon('chip-kill', { ok, removed, ref })
      return ok
    }

    /**
     * The × over the native chip. The chip is the app's node, so this mounts a fixed 16px button on
     * the chip's top-right corner instead of touching the node; what it sends is `killChip`.
     */
    function installChipKill() {
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
      let kill = null
      let current = ''
      let currentChip = null
      let leaving = 0

      const hide = () => {
        current = ''
        currentChip = null
        if (kill) kill.style.display = 'none'
      }

      const ensureKill = () => {
        if (kill) {
          if (!kill.isConnected && document.body) document.body.appendChild(kill)
          return kill
        }
        kill = document.createElement('button')
        kill.setAttribute('data-element-ref', 'chip-kill')
        kill.type = 'button'
        kill.textContent = '×'
        kill.title = '取消这次修改'
        kill.style.cssText = [
          'position:fixed', 'z-index:2147483001', 'display:none', 'width:12px', 'height:12px',
          'padding:0', 'border:1px solid rgba(255,255,255,.85)', 'border-radius:50%', 'box-sizing:border-box',
          'background:#111827', 'color:#fff', 'font:9px/10px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
          'text-align:center', 'cursor:pointer', 'box-shadow:0 1px 4px rgba(0,0,0,.28)',
        ].join(';')
        kill.addEventListener('click', commit)
        if (document.body) document.body.appendChild(kill)
        return kill
      }

      const chipOf = (event) => {
        const target = event && event.target
        if (!target || !target.closest) return null
        return target.closest('[data-composer-chip="element"]')
      }

      const isKill = (event) => {
        const target = event && event.target
        return !!(target && target.closest && target.closest('[data-element-ref="chip-kill"]'))
      }

      const show = (chip) => {
        const label = String(chip.textContent || '').trim()
        if (!label) return hide()
        const item = visibleItems(visibleSessionId()).find((row) => row && chipLabel(row) === label)
        if (!item) return hide()
        if (current === item.ref && kill && kill.style.display === 'block') return
        const node = ensureKill()
        const box = chip.getBoundingClientRect ? chip.getBoundingClientRect() : null
        if (!box) return hide()
        current = item.ref
        currentChip = chip
        // Sit on the chip's top-right corner: half of the 12px badge overlaps the chip, half
        // sticks out above it. An offset inside the box read as a tail trailing the chip.
        node.style.left = Math.round((box.right || box.left) - 6) + 'px'
        node.style.top = Math.round((box.top || 0) - 6) + 'px'
        node.style.display = 'block'
      }

      const onOver = (event) => {
        if (isKill(event)) return clearTimeout(leaving)
        const chip = chipOf(event)
        if (chip) return show(chip)
        if (current) hide()
      }

      const onOut = (event) => {
        if (isKill(event)) return
        if (!chipOf(event)) return
        const to = event && event.relatedTarget
        if (to && to.closest && to.closest('[data-element-ref="chip-kill"]')) return
        clearTimeout(leaving)
        leaving = setTimeout(hide, 140)
      }

      const onDown = (event) => {
        if (!isKill(event)) return
        event.preventDefault()
        event.stopPropagation()
      }

      const commit = (event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!current) return
        const item = visibleItems(visibleSessionId()).find((row) => row && row.ref === current)
        const chip = currentChip
        hide()
        if (item) killChip(item, chip).catch(() => {})
      }

      document.addEventListener('mouseover', onOver, true)
      document.addEventListener('mouseout', onOut, true)
      document.addEventListener('mousedown', onDown, true)
      ensureKill()
      if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('scroll', hide, true)

      return () => {
        clearTimeout(leaving)
        document.removeEventListener('mouseover', onOver, true)
        document.removeEventListener('mouseout', onOut, true)
        document.removeEventListener('mousedown', onDown, true)
        if (kill) kill.removeEventListener('click', commit)
        if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('scroll', hide, true)
        if (kill && kill.parentNode) kill.parentNode.removeChild(kill)
        kill = null
      }
    }

    /** One light ticker. No DOM surgery: the app owns its draft and its send button from here. */
    function installDraftSync() {      installChipCss()
      if (typeof document === 'undefined') return () => {}
      let frame = 0
      const kick = () => {
        if (frame) return
        if (typeof requestAnimationFrame !== 'function') { syncDraft(); return }
        frame = requestAnimationFrame(() => { frame = 0; syncDraft() })
      }
      const beat = setInterval(kick, 500)
      if (beat && typeof beat.unref === 'function') beat.unref()
      const unsubscribe = store.subscribe(kick)
      kick()
      return () => {
        clearInterval(beat)
        if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
        unsubscribe()
      }
    }

    /**
     * Registers the `@element` reference source. It shows no menu entries of its own: the source
     * exists so the app has a serializer — `codec.serialize(ref)` — that turns every chip back
     * into the wire marker the transcript rule expects when the draft is submitted.
     */
    function installReferenceSource(ctx) {
      const triggers = ctx && typeof ctx.get === 'function' ? ctx.get('inputTriggers') : undefined
      if (!triggers || typeof triggers.registerSource !== 'function') return () => {}
      let dispose
      try {
        dispose = triggers.registerSource({
          trigger: '@',
          name: 'element',
          order: 60,
          showGroupTitle: false,
          candidates: async () => [],
          onPick: () => undefined,
          // Clicking one of our chips is a navigation request: bring that element back into view
          // in the sidebar browser (opening the tab first if needed). 0.3 exposes this hook on the
          // source; when it is missing the chip simply keeps its old static behaviour.
          openReference: (session, reference) => {
            const ref = reference && reference.ref ? String(reference.ref) : ''
            if (!ref) return false
            try {
              if (typeof SHARED.reveal === 'function') {
                SHARED.reveal(ref)
                return true
              }
            } catch (error) {
              beacon('reveal', { ok: false, why: String((error && error.message) || error) })
            }
            return false
          },
          codec: {
            clipboardText: (ref) => wireForRef(ref),
            serialize: async (ref) => wireForRef(ref),
          },
        })
      } catch (error) {
        beacon('reference-source', { ok: false, why: String((error && error.message) || error) })
        return () => {}
      }
      beacon('reference-source', { ok: true })
      return typeof dispose === 'function' ? dispose : () => {}
    }

    /**
     * The composer on screen.
     *
     * More than one conversation can be mounted at once (opening a second task keeps the first
     * one alive but hidden), and `querySelector` then answers with whichever card comes first in
     * the DOM — chips landed in the hidden conversation while the visible one stayed empty.
     * Screen position is the honest tie-breaker.
     */
    function composerCard() {
      if (typeof document === 'undefined') return null
      const cards = document.querySelectorAll('[data-composer-card]')
      let fallback = null
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i]
        if (!fallback) fallback = card
        const box = typeof card.getBoundingClientRect === 'function' ? card.getBoundingClientRect() : null
        if (box && box.width > 0 && box.height > 0) return card
      }
      return fallback
    }

    /**
     * The card that is really on screen right now. A conversation kept alive in the background
     * can still report a non-zero rect (it is only translated away), so geometry alone is not
     * enough: the centre of the card has to hit-test back into that same card.
     */
    function onScreenCard() {
      if (typeof document === 'undefined') return null
      const cards = document.querySelectorAll('[data-composer-card]')
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i]
        const box = typeof card.getBoundingClientRect === 'function' ? card.getBoundingClientRect() : null
        if (!box || box.width < 4 || box.height < 4) continue
        const x = box.left + box.width / 2
        const y = box.top + box.height / 2
        const vw = (typeof window !== 'undefined' && window.innerWidth) || 0
        const vh = (typeof window !== 'undefined' && window.innerHeight) || 0
        if (vw && vh && (x < 0 || y < 0 || x > vw || y > vh)) continue
        if (typeof document.elementFromPoint !== 'function') return card
        const hit = document.elementFromPoint(x, y)
        if (hit && (hit === card || (typeof card.contains === 'function' && card.contains(hit)))) return card
      }
      return composerCard()
    }

    const svgIcon = (d, size = 14) => h('svg', {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.7,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { display: 'block' },
    }, h('path', { d }))

    const PENCIL = 'M4.6 19.4h3.6L18.5 9.1a1.9 1.9 0 0 0-2.7-2.7L5.5 16.7v2.7M14.6 6.6l2.8 2.8'

    function sameItems(a, b) {
      if (a.length !== b.length) return false
      for (let i = 0; i < a.length; i += 1) if (a[i].ref !== b[i].ref) return false
      return true
    }

    /** One element's block inside the message: where it is, what it is, and what should change. */
    function promptBlock(item, many, index) {
      const lines = []
      if (many) lines.push('【第 ' + (item.order || index + 1) + ' 处】')
      lines.push('页面：' + (item.page || ''))
      if (item.pageTitle) lines.push('页面标题：' + item.pageTitle)
      if (item.scope === 'page') {
        // 整页批注没有选择器：说的是这一页本身，模型据此读整篇页面再动手。
        lines.push('元素：<page> 整页')
        if (item.viewport) lines.push('视口：' + item.viewport.width + '×' + item.viewport.height)
      } else if (item.scope === 'region') {
        // 区域批注说的是这一片地方：框的坐标和区域里的文字比选择器更有用。
        const box = item.rect || {}
        lines.push('元素：<region> ' + Math.round(box.width || 0) + '×' + Math.round(box.height || 0) +
          ' 区域（页面 ' + Math.round(box.left || 0) + ',' + Math.round(box.top || 0) + ' - ' +
          Math.round(box.right || 0) + ',' + Math.round(box.bottom || 0) + '）')
        if (item.text) lines.push('区域内容：' + item.text)
        if (item.ancestors) lines.push('外层结构：' + item.ancestors)
      } else {
        lines.push('元素选择器：' + (item.selector || ''))
        // 同源 iframe 里的元素：选择器在框架内的文档里才找得到，框架本身也要说清楚。
        const frame = item.frame
        if (frame && frame.selector) {
          lines.push('所在框架：' + frame.selector + '（src=' + (frame.src || frame.page || '') + (frame.title ? '，框架内页面“' + frame.title + '”' : '') +
            '）→ 上面的选择器要到这个框架里的页面去找，不是顶层页面')
        }
        let head = '<' + (item.tag || 'div')
        if (item.id) head += ' id="' + item.id + '"'
        if (item.classes) head += ' class="' + item.classes + '"'
        head += '>'
        lines.push('元素：' + head + (item.text ? ' 文本“' + item.text + '”' : ''))
        // The page named this object; the model should call it by that name and not by its tag.
        if (item.name) lines.push('对象名：' + item.name)
        if (item.source) lines.push('源码线索：' + item.source)
        if (item.ancestors) lines.push('外层结构：' + item.ancestors)
        if (item.outerHTML) lines.push('元素快照：' + item.outerHTML)
        const styleKeys = Object.keys(item.styles || {})
        if (styleKeys.length > 0) {
          lines.push('当前关键样式：' + styleKeys.map((key) => key + ': ' + item.styles[key]).join('; '))
        }
      }
      const adjustments = Object.entries(item.adjustments || {})
      if (adjustments.length > 0) {
        lines.push('要改成：')
        adjustments.forEach(([label, value]) => {
          // An empty value means "delete this copy", not "no opinion": spell it out so the model
          // does not read a bare `文本：` as a missing instruction.
          lines.push('  · ' + label + '：' + (value === '' ? '清空' : value))
        })
      }
      // 页面草稿把意图放在 comment 里，落库条目才叫 requirement；两边都认，
      // 否则「正在写、还没点发送」的那条批注在 Prompt 里是空的。
      const requirement = item.requirement || item.comment || ''
      if (requirement.trim()) lines.push('我的要求：' + requirement)
      // A bare pick is still a real message ("this one, look at it"): say the ask was left blank
      // so the model does not read the missing line as a lost instruction. The scope decides the
      // noun — a page or a region was picked, not an element.
      else if (adjustments.length === 0) {
        const noun = item.scope === 'page' ? '页面' : item.scope === 'region' ? '区域' : '元素'
        lines.push('我的要求：未填写（仅标记' + noun + '）')
      }
      // 预览里看不到的边框（页面样式压住 / SVG 图形不画边框）：模型得知道真机上要自己看。
      if (item.previewLimits) lines.push('预览受限：' + item.previewLimits)
      return lines
    }

    /**
     * The message the composer receives. One picked element, or several annotations sent together:
     * they are written in annotation order so the model can work through them one by one.
     */
    function buildPrompt(input, styleOnly) {
      const list = Array.isArray(input) ? input : [input]
      const ordered = list.slice().sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
      const many = ordered.length > 1
      const lines = []
      if (many) {
        lines.push(styleOnly
          ? '只调整下面这几处元素的视觉样式（颜色、间距、字号、圆角等），不要改动结构，其它元素保持原样。'
          : '只修改下面这几处元素相关的代码，按标号顺序逐处处理，其它元素和整体布局保持原样。')
      } else {
        lines.push(styleOnly
          ? '只调整下面这个元素的视觉样式（颜色、间距、字号、圆角等），不要改动结构，其它元素保持原样。'
          : '只修改下面这一个元素相关的代码，其它元素和整体布局保持原样。')
      }
      ordered.forEach((item, index) => {
        lines.push('')
        promptBlock(item, many, index).forEach((line) => lines.push(line))
      })
      lines.push('')
      lines.push('修改要求：')
      return lines.join('\n')
    }

    function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text)
      } catch (error) { /* clipboard is optional */ }
      return Promise.resolve()
    }

    /**
     * DSH's own right-sidebar browser marks its page frame with `data-sidebar-browser-frame`.
     * Desktop renders a <webview> that can run our picker in place; the web GUI renders an
     * <iframe>, which cannot be scripted from this renderer. Both are found, only webviews work.
     */
    const FRAME_SELECTOR = '[data-sidebar-browser-frame]'

    /** A frame we can actually drive: webviews expose executeJavaScript, iframes do not. */
    function usableFrame(frame) {
      return !!frame && typeof frame.executeJavaScript === 'function'
    }

    /** Any sidebar page frame at all — used to tell "no browser tab" from "wrong kind of frame". */
    function hasBrowserFrame() {
      if (typeof document === 'undefined') return false
      try {
        return document.querySelectorAll(FRAME_SELECTOR).length > 0
      } catch (error) {
        return false
      }
    }

    /** The address row is on screen exactly when a browser tab is open. */
    function browserTabOpen() {
      if (typeof document === 'undefined') return false
      try {
        return !!document.querySelector('[class*="addressBox"]')
      } catch (error) {
        return false
      }
    }

    function liveBrowserFrame() {
      if (typeof document === 'undefined') return null
      const frames = Array.prototype.slice.call(document.querySelectorAll(FRAME_SELECTOR))
      for (let i = frames.length - 1; i >= 0; i -= 1) {
        const frame = frames[i]
        if (!usableFrame(frame)) continue
        const rect = frame.getBoundingClientRect()
        if (rect.width > 120 && rect.height > 120) return frame
      }
      return null
    }

    /** Every usable sidebar browser frame, visible or not: hidden tabs keep their picker alive. */
    function allBrowserFrames() {
      if (typeof document === 'undefined') return []
      return Array.prototype.slice.call(document.querySelectorAll(FRAME_SELECTOR))
        .filter((frame) => usableFrame(frame))
    }

    /* ---- Pins that come back on their own --------------------------------------------------
     * The chips in the composer are the record of a round; a numbered pin on the page is only its
     * picture. Turn picking off, reload the page, reopen the sidebar or restart DSH and the picture
     * can be drawn again from the rows the host kept: the same numbers, on the same elements.
     * `restore` boots of the picker are read-only (no picking listeners, no pointer events on the
     * badges). They are reconciled per frame against the rows that belong to the page and to the
     * conversation on screen. A tab the user is actively picking on is left to its interactive
     * picker.
     * --------------------------------------------------------------------------------------- */
    const restoreLayers = new WeakMap()
    // Frames where the user explicitly put picking down (the switch or Esc). Their chips stay,
    // but the page must not keep stray numbers: no read-only layer is drawn back until picking is
    // turned on again for that frame (or the interface is reopened from scratch).
    const restoreDismissed = new WeakSet()
    let restoreQueued = null
    let restoreRunning = null
    let restoreAgain = false

    /** A page's identity for pin restoration: origin + path + query, without the #fragment. */
    function pageKeyOf(url) {
      const raw = String(url || '').trim()
      if (!raw) return ''
      try {
        const parsed = new URL(raw)
        const path = parsed.pathname.replace(/\/+$/, '')
        return parsed.origin + (path || '/') + parsed.search
      } catch (error) {
        return raw.replace(/#.*$/, '').replace(/\/+$/, '')
      }
    }

    /** The live address of a sidebar browser frame, read from the webview itself. */
    function urlOfFrame(frame) {
      if (!frame) return ''
      try {
        if (typeof frame.getURL === 'function') {
          const value = frame.getURL()
          if (value) return String(value)
        }
      } catch (error) { /* the guest may be navigating */ }
      try {
        const src = typeof frame.src === 'string' && frame.src ? frame.src : (frame.getAttribute && frame.getAttribute('src'))
        if (src && /^https?:\/\//i.test(String(src))) return String(src)
      } catch (error) { /* a detached frame */ }
      return ''
    }

    /** Only the fields the picker needs to draw a pin again; never the screenshot or full HTML. */
    function pickerRow(row) {
      return {
        ref: row.ref,
        order: row.order,
        scope: row.scope || 'element',
        selector: row.selector || '',
        page: row.page || '',
        pageTitle: row.pageTitle || '',
        name: row.name || '',
        requirement: row.requirement || row.comment || '',
        adjustments: row.adjustments && typeof row.adjustments === 'object' ? row.adjustments : {},
        cssAdjustments: row.cssAdjustments && typeof row.cssAdjustments === 'object' ? row.cssAdjustments : {},
        anchor: row.anchor || null,
        pin: row.pin || null,
        regionPage: row.regionPage || null,
      }
    }

    /** The chips of the visible conversation that belong to one page. */
    function restorableRows(url, sessionId) {
      const wanted = pageKeyOf(url)
      if (!wanted) return []
      return visibleItems(sessionId)
        .filter((item) => item && item.page && pageKeyOf(item.page) === wanted)
        // 没在输入框出现过的草稿还没占号：不恢复成针，否则会把候选号当成已经用掉。
        .filter((item) => item.shown !== false)
        .slice()
        .sort(byOrderly)
    }

    /**
     * The next number this conversation's open round will hand out. The host counts every pin
     * of the round in one sequence (across pages and tabs), so a picker that is (re)attached
     * starts from that counter instead of guessing locally.
     */
    function nextOrderFor(sessionId) {
      const sid = String(sessionId || '')
      const batch = store.openBatches && store.openBatches[sid]
      if (!batch) return 0
      const counter = Number(store.orders && store.orders[batch]) || 0
      return counter > 0 ? counter + 1 : 0
    }

    function restoreSignature(rows, sessionId) {
      return String(sessionId || '') + '|' + rows.map((row) => (
        [row.ref, row.order, row.scope || '', row.selector || '',
          JSON.stringify(row.adjustments || null), JSON.stringify(row.cssAdjustments || null)].join(',')
      )).join(';')
    }

    const RESTORE_PROBE = '(function(){var h=window.__DSH_ELEMENT_REF__;if(!h||typeof h.destroy!=="function")return "";'
      + 'try{var s=typeof h.state==="function"?h.state():null;return JSON.stringify({mode:(s&&s.mode)||"pick",installed:s?!!s.installed:true,version:Number(h.version)||0})}catch(e){return ""}})()'

    function scheduleRestore() {
      if (restoreQueued) return
      restoreQueued = setTimeout(() => {
        restoreQueued = null
        ensureRestoreLayers().catch(() => {})
      }, 260)
      if (restoreQueued && typeof restoreQueued.unref === 'function') restoreQueued.unref()
    }

    function ensureRestoreLayers() {
      if (restoreRunning) {
        restoreAgain = true
        return restoreRunning
      }
      restoreRunning = (async () => {
        try {
          do {
            restoreAgain = false
            await restoreLayersPass()
          } while (restoreAgain)
        } finally {
          restoreRunning = null
        }
      })()
      return restoreRunning
    }

    async function restoreLayersPass() {
      if (typeof allBrowserFrames !== 'function') return
      const frames = allBrowserFrames()
      const session = visibleSessionId()
      for (const frame of frames) {
        if (!frame || frame.isConnected === false) continue
        let url = urlOfFrame(frame)
        let info = null
        try {
          const raw = await frame.executeJavaScript(RESTORE_PROBE)
          if (!url) {
            try { url = String(await frame.executeJavaScript('String(location.href)') || '') } catch (error) { url = '' }
          }
          info = raw ? JSON.parse(raw) : null
        } catch (error) {
          // The guest may be navigating or still loading; the next pass looks again.
          continue
        }
        const installed = !!(info && info.installed === true && Number(info.version) >= PICKER_API)
        if (restoreDismissed.has(frame)) {
          if (installed && info.mode === 'restore') {
            try {
              await frame.executeJavaScript(
                'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
                + ' ? (window.__DSH_ELEMENT_REF__.destroy({ keepDrafts: true }), true) : false',
              )
            } catch (error) { /* the page may be navigating */ }
          }
          restoreLayers.delete(frame)
          continue
        }
        if (isTabArmed(frame)) {
          if (installed && info.mode !== 'restore') continue
          // Esc (or a script that went away) ended picking here: the switch must agree, and the
          // page is done showing numbers until the user opens picking again.
          restoreDismissed.add(frame)
          setTabArmed(frame, false)
          if (frame === (SHARED.activeFrame || null)) SHARED.pickWanted = false
          disarmAddressButton()
          restoreLayers.delete(frame)
          continue
        }
        const rows = restorableRows(url, session)
        const signature = rows.length ? restoreSignature(rows, session) : ''
        const had = restoreLayers.get(frame) || null
        if (!rows.length) {
          if (installed && info.mode === 'restore') {
            try {
              await frame.executeJavaScript(
                'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
                + ' ? (window.__DSH_ELEMENT_REF__.destroy({ keepDrafts: true }), true) : false',
              )
            } catch (error) { /* the page may be navigating */ }
          }
          restoreLayers.delete(frame)
          continue
        }
        if (installed && info.mode === 'restore' && had && had.signature === signature) continue
        if (installed && info.mode !== 'restore') {
          // An interactive picker this module does not know about: boot reconciliation adopts or
          // sweeps it. Never paint over a live picking round.
          continue
        }
        try {
          const outcome = await injectPicker(frame, API, 'restore', {
            mode: 'restore',
            rows: rows.map(pickerRow),
            session,
          })
          // The switch may have been turned off while the script was on its way in. In that case
          // wipe the layer we just drew instead of leaving numbers behind the user's back.
          if (restoreDismissed.has(frame)) {
            try {
              await frame.executeJavaScript(
                'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
                + ' ? (window.__DSH_ELEMENT_REF__.destroy({ keepDrafts: true }), true) : false',
              )
            } catch (error) { /* the page may be navigating */ }
            restoreLayers.delete(frame)
            continue
          }
          if (isTabArmed(frame)) continue
          restoreLayers.set(frame, { signature, session })
          beacon('restore-layer', { ok: true, rows: rows.length, orders: rows.map((row) => row.order), stale: !!(outcome && outcome.stale) })
        } catch (error) {
          beacon('restore-layer', { ok: false, why: String((error && error.message) || error).slice(0, 80) })
        }
      }
    }

    /**
     * Flash one picked element back into view. Runs inside the guest page, so it is a
     * self-contained string: that page never loaded our module, and no picker is injected —
     * this is navigation, not a new picking round.
     */
    const REVEAL_SCRIPT = '(function(opts){'
      + 'var sel=(opts&&opts.selector)||"";var el=null;'
      + 'try{el=sel?document.querySelector(sel):null}catch(e){el=null}'
      + 'if(!el)return "missing";'
      + 'try{el.scrollIntoView({block:"center",inline:"center"})}catch(e){}'
      + 'try{var old=document.querySelector("[data-dsh-element-ref-reveal]");'
      + 'if(old&&old.parentNode)old.parentNode.removeChild(old)}catch(e){}'
      + 'try{var r=el.getBoundingClientRect();var box=document.createElement("div");'
      + 'box.setAttribute("data-dsh-element-ref-reveal","1");'
      + 'box.style.cssText="position:fixed;z-index:2147483646;pointer-events:none;'
      + 'border:2px solid #2f6bff;border-radius:4px;box-shadow:0 0 0 3px rgba(47,107,255,.22);'
      + 'left:"+(r.left-2)+"px;top:"+(r.top-2)+"px;width:"+(r.width+4)+"px;height:"+(r.height+4)+"px;'
      + 'transition:opacity .35s";'
      + 'document.documentElement.appendChild(box);'
      + 'setTimeout(function(){box.style.opacity="0";'
      + 'setTimeout(function(){if(box.parentNode)box.parentNode.removeChild(box)},380)},1600)}catch(e){}'
      + 'return "ok"})'

    /** Elements whose content only exists as pixels — the markup cannot describe them. */
    const SHOT_TAGS = { img: 1, svg: 1, canvas: 1 }
    const shotTried = new Set()
    let captureProbed = false

    function bytesToBase64(bytes) {
      if (typeof btoa !== 'function') return ''
      let binary = ''
      const chunk = 0x8000
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
      }
      return btoa(binary)
    }

    /**
     * Photograph one annotation. The page can hand us a rect but no pixels — so the renderer uses
     * the webview and the host parks the PNG next to the row (and hands it to the model as an image).
     *
     * A region (and any picked element) is shot as the **whole viewport with its pin and dashed
     * frame left in**, the way Codex does it: the model needs the page around the box to know what
     * it is looking at, and the frame to know where to act. Only the element being photographed is
     * framed — earlier picks keep their pins but do not get a dashed outline again. Only a picked
     * img/svg/canvas is still cropped tight, because there the question is "what is this picture",
     * not "where is it".
     */
    async function captureShot(item) {
      const ref = item && item.ref
      if (!ref || shotTried.has(ref)) return
      shotTried.add(ref)
      const tag = String(item.tag || '').toLowerCase()
      const fullPage = item.scope === 'region' || item.scope === 'page' || !SHOT_TAGS[tag]
      const frame = liveBrowserFrame()
      if (!frame || typeof frame.capturePage !== 'function') {
        beacon('shot', { ok: false, why: 'no-capture', tag })
        return
      }
      try {
        // Cropped shot: our badges must not be part of the portrait. Full-page shot: the badges
        // are the point — pins and region boxes stay in, while the hover chrome (outline/tag/band)
        // steps aside. The ref tells the picker to draw the dashed frame around this annotation's
        // element only. Both wait for a repaint.
        await frame.executeJavaScript(
          '(function(){var h=window.__DSH_ELEMENT_REF__;return h&&h.overlayHidden?h.overlayHidden(true,'
            + (fullPage ? 'true' : 'false') + ',' + JSON.stringify(ref) + '):true})()',
        )
        let rect = null
        if (!fullPage) {
          rect = await frame.executeJavaScript(
            '(function(){var h=window.__DSH_ELEMENT_REF__;return h&&h.rectOf?h.rectOf('
              + JSON.stringify(ref) + ',' + JSON.stringify(item.selector || '') + '):null})()',
          )
          if (!rect || rect.width < 4 || rect.height < 4) {
            beacon('shot', { ok: false, why: 'no-rect', tag })
            return
          }
        }
        const image = fullPage
          ? await frame.capturePage()
          : await frame.capturePage({
            x: Math.max(0, rect.x),
            y: Math.max(0, rect.y),
            width: rect.width,
            height: rect.height,
          })
        // `toPNG()` needs a Node Buffer, which this renderer context does not have ("Buffer is not
        // available for the current Context"); `toDataURL()` is self-contained and already base64.
        let data = ''
        if (image && typeof image.toDataURL === 'function') {
          const url = String(image.toDataURL() || '')
          const comma = url.indexOf(',')
          if (comma !== -1) data = url.slice(comma + 1)
        }
        if (!data && image && typeof image.toPNG === 'function') {
          const png = image.toPNG()
          if (png && png.length) data = bytesToBase64(png)
        }
        if (!data) {
          beacon('shot', { ok: false, why: 'no-data', tag })
          return
        }
        const result = await postJson('/shot', { ref, data, tag: fullPage ? 'page' : tag })
        beacon('shot', { ok: !!(result && result.ok), tag, fullPage, bytes: data.length })
      } catch (error) {
        beacon('shot', { ok: false, why: String((error && error.message) || error), tag })
      } finally {
        // The user is still picking: give the pins back even when the shot failed.
        try {
          await frame.executeJavaScript(
            '(function(){var h=window.__DSH_ELEMENT_REF__;return h&&h.overlayHidden?h.overlayHidden(false):true})()',
          )
        } catch (error) { /* the frame may be gone */ }
      }
    }

    let captureBusy = false

    /**
     * Every annotation gets photographed once. Shots must take turns — each one briefly hides the
     * hover chrome in the live page — but they need not wait for the next poll: a batch of pictures
     * is captured back-to-back, so the model gets all of them when the user sends without delay.
     */
    async function capturePending() {
      if (captureBusy) return
      captureBusy = true
      try {
        for (const item of (store.items || []).slice()) {
          if (!item || item.screenshot || shotTried.has(item.ref)) continue
          await captureShot(item)
        }
      } finally {
        captureBusy = false
      }
    }

    /**
     * Is a picker actually running in this frame?
     *
     * A handle alone proves nothing (a shutdown that failed halfway leaves one behind), so newer
     * pickers report `state().installed`. Older ones have no such field and are treated as armed:
     * being wrong in that direction makes the sweep run, being wrong the other way leaves a page
     * highlighting with no way to stop it.
     */
    const ARMED_PROBE = '(function(){'
      + 'var h=window.__DSH_ELEMENT_REF__;'
      + 'if(!h||typeof h.destroy!=="function")return false;'
      // A read-only restore layer (pins drawn from chips) is installed but is not picking: the
      // switch, the sweep and the adoption pass must all agree it is not an armed picker.
      + 'try{var s=h.state&&h.state();if(s&&typeof s.installed==="boolean")return s.installed&&s.mode!=="restore"}catch(e){}'
      + 'return true'
      + '})()'

    /** Whether this frame still runs a live picker (module-level; the switch keeps its own copy). */
    async function pageHasPicker(frame) {
      if (!frame) return false
      try {
        const value = await frame.executeJavaScript(ARMED_PROBE)
        return value === true || value === 'true'
      } catch (error) {
        return false /* the guest may be navigating */
      }
    }

    /**
     * Take down pickers nobody asked for in this session.
     *
     * The picker lives inside the page and outlives this module: reload the sidebar (or the app)
     * and the page is still armed while the freshly loaded module believes picking is off. Every
     * press then reads as "stop" against a page that keeps highlighting. A boot sweep makes the
     * two sides agree on "off", which is what a freshly opened browser should look like.
     */
    /**
     * Read back what the page really computed for every annotation that carries a border.
     * The panel can look right while the page disagrees (a site rule with !important wins,
     * or the edge is painted under a sticky bar), so the host needs the numbers.
     */
    async function probeBorders() {
      for (const frame of allBrowserFrames()) {
        try {
          const rows = await frame.executeJavaScript(
            'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.borderReport ? window.__DSH_ELEMENT_REF__.borderReport() : null',
          )
          if (rows && rows.length) beacon('border-report', { rows })
        } catch (error) { /* page may be navigating */ }
      }
    }

    async function sweepStalePickers() {
      const frames = allBrowserFrames()
      // What is actually out there, per frame: a picker that keeps coming back without an
      // `inject` beacon in front of it was installed by something other than this module.
      const seen = []
      for (const frame of frames) {
        try {
          seen.push(await frame.executeJavaScript(
            '(function(){var h=window.__DSH_ELEMENT_REF__;var n=document.querySelectorAll("[data-dsh-element-ref]");'
            + 'return (h?("handle v"+String(h.version)):"no-handle")+" overlays:"+n.length})()',
          ))
        } catch (error) {
          seen.push('probe-error')
        }
      }
      if (seen.length) beacon('sweep-seen', { frames: frames.length, seen })

      // A tab the user turned on keeps its round, even while the switch shows off because another
      // tab is in front — the sweep only clears what nobody asked for.
      const keep = frames.filter((frame) => isTabArmed(frame))
      if (!keep.length) SHARED.pickWanted = false
      const killed = []
      for (const frame of frames) {
        if (keep.includes(frame)) continue
        try {
          const installed = await frame.executeJavaScript(ARMED_PROBE)
          if (installed !== true && installed !== 'true') continue
          // Call destroy, then tear down whatever it left behind: an instance from an older build
          // can refuse to finish, and its overlay is what keeps drawing boxes.
          await frame.executeJavaScript(
            '(function(){'
            + 'var h=window.__DSH_ELEMENT_REF__;'
            + 'try{if(h&&typeof h.destroy==="function")h.destroy()}catch(e){}'
            + 'var n=document.querySelectorAll("[data-dsh-element-ref]");'
            + 'for(var i=0;i<n.length;i++){if(n[i].parentNode)n[i].parentNode.removeChild(n[i])}'
            + 'try{if(window.__DSH_ELEMENT_REF__)delete window.__DSH_ELEMENT_REF__}catch(e){}'
            + 'return true})()',
          )
          const left = await frame.executeJavaScript(ARMED_PROBE)
          killed.push(left === true || left === 'true' ? 'survived' : 'destroyed')
        } catch (error) {
          killed.push('error:' + String((error && error.message) || error).slice(0, 40))
        }
      }
      if (killed.length) beacon('sweep', { frames: frames.length, results: killed, kept: keep.length })
      disarmAddressButton()
      return killed
    }

    /**
     * Boot reconciliation.
     *
     * A page keeps whatever picker was injected into it long after this module reloads, and a
     * reload resets both the switch and the armed-tab map. Left alone, that mismatch either kills
     * a round the user never ended (the sweep seeing "nobody asked for this") or strands a picker
     * with no bridge draining its queue. Whoever is armed wins: adopt it. Otherwise sweep.
     */
    async function reconcilePickers() {
      if (pickWantedNow()) {
        for (const frame of allBrowserFrames()) {
          if (!frame || frame.isConnected === false) continue
          if (!(await pageHasPicker(frame))) continue
          setTabArmed(frame, true)
          setArmedFrame(frame)
          // The switch repaints from the armed-tab map on its next tick; force one.
          SHARED.activeFrame = null
          beacon('arm', { path: 'adopted' })
          if (!bridgeTimer) startBridge(frame, API)
          return 0
        }
      }
      return sweepStalePickers()
    }

    /**
     * The bridge belongs to whichever module copy started it. A hot update (or a page that nuked
     * the timer) can leave a live picker with nobody draining its queue — its drafts then sit in
     * the page until the orphan guard shuts it down. Picking is on, so quietly take the wheel back.
     */
    let lastHeal = 0
    function healBridge() {
      if (Date.now() - lastHeal < 2000) return
      lastHeal = Date.now()
      if (!pickWantedNow() || bridgeTimer) return
      const frame = liveBrowserFrame()
      if (!frame) return
      pageHasPicker(frame)
        .then((alive) => {
          if (!alive || bridgeTimer || !pickWantedNow()) return
          setTabArmed(frame, true)
          setArmedFrame(frame)
          SHARED.activeFrame = null
          beacon('arm', { path: 'bridge-healed' })
          startBridge(frame, API)
        })
        .catch(() => {})
    }

    /** Set by apply(): opens (or focuses) the sidebar browser on the given address. */
    let openBrowserTab = () => {}

    /** Set by the address-row button: puts the icon back to its idle state. */
    let disarmAddressButton = () => {}
    /** Set by installPickButton: a page reload means "round over", so the switch drops to off. */
    let closePickingOnReload = () => {}

    /** Frames already wired to re-inject after their own reloads. */
    const hookedFrames = new WeakSet()

    /**
     * Whether picking is wanted right now, shared across module reloads.
     *
     * A hot update loads a new copy of this module but the old copy keeps its `did-finish-load`
     * listener on the frame — and that listener asks *its own* `pickWanted`, which was true when
     * the round started. Every page load then injected a picker behind the new module's back:
     * highlight boxes with nothing in the log asking for them. The flag lives on `window` so all
     * copies, past and present, read the same answer and the boot sweep can switch them all off.
     */
    const SHARED = SHARED_ROOT
    const pickWantedNow = () => SHARED.pickWanted === true

    /**
     * Which tab the user actually turned on.
     *
     * The right pane keeps one webview per browser tab, all mounted at once. Picking belongs to
     * one of them: another tab finishing a load must not end the round the user is in, and coming
     * back to the armed tab must find it still picking.
     */
    const armedFrameNow = () => SHARED.armedFrame || null
    /** Picking is per tab: each webview remembers whether the user left it turned on. */
    function tabArmedMap() {
      if (!SHARED.tabArmed) SHARED.tabArmed = new WeakMap()
      return SHARED.tabArmed
    }
    function isTabArmed(frame) {
      if (!frame) return false
      try {
        return tabArmedMap().get(frame) === true
      } catch (error) {
        return false
      }
    }
    function setTabArmed(frame, on) {
      if (!frame) return
      try {
        tabArmedMap().set(frame, on === true)
      } catch (error) {
        /* a detached frame simply forgets */
      }
    }
    function setArmedFrame(frame) {
      SHARED.armedFrame = frame || null
      if (!SHARED.armedFrames) SHARED.armedFrames = new Set()
      if (frame) SHARED.armedFrames.add(frame)
      if (frame && !SHARED.armedAt) SHARED.armedAt = Date.now()
    }
    function forgetArmedFrames() {
      SHARED.armedFrame = null
    }
    /**
     * Tabs whose picker is not the visible one still need a heartbeat: the injected script shuts
     * itself down when nobody calls into it for a few seconds, and a pin-filled tab must survive a
     * detour through another tab — coming back has to find the same marks and the same switch.
     */
    function keepArmedTabsAlive() {
      if (typeof allBrowserFrames !== 'function') return
      allBrowserFrames().forEach((frame) => {
        if (!frame || frame.isConnected === false) return
        if (!isTabArmed(frame)) return
        frame
          .executeJavaScript('window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.useHost(true)')
          .catch(() => {})
      })
    }

    /**
     * The page under the picker reloaded (or was replaced), so every pin on it is gone. That tab's
     * round ends here: its switch goes off, its unsent chips are dropped, and the user starts again
     * on purpose. Other tabs keep whatever they had.
     */
    function closeOnPageLoad(reason, frame) {
      beacon('reload-off', { reason })
      setTabArmed(frame, false)
      const active = frame && frame === (SHARED.activeFrame || null)
      if (active || !frame) SHARED.pickWanted = false
      try {
        closePickingOnReload(reason, active)
      } catch (error) {
        /* the switch is a best effort; the flag above is what matters */
      }
    }

    function injectPicker(frame, endpoint, why = 'unknown', boot = null) {      // Who asked for this? Picking that shows up "on its own" is either one of these paths
      // firing unbidden or something outside this plugin, and the beacon tells them apart.
      beacon('inject', { why })
      if (!frame || typeof frame.executeJavaScript !== 'function') {
        return Promise.reject(new Error('右栏没有可注入的浏览器页'))
      }
      const restoreMode = !!(boot && boot.mode === 'restore')
      return fetch(endpoint + '/picker.js', { cache: 'no-store' })
        .then((response) => {
          if (!response.ok) throw new Error('picker ' + response.status)
          return response.text()
        })
        .then((source) => {
          // The served script is current when its pin API is at least as new as ours. (The old check
          // looked for a toolbar caption that the floating-bar-free picker no longer carries, so even
          // a fresh copy was reported as an outdated cached build.)
          const served = /^\s*version:\s*(\d+)\s*,/m.exec(source)
          const stale = !served || Number(served[1]) < PICKER_API
          // The page posts its drafts straight to the host, so it has to know which conversation
          // is asking — otherwise the row lands unowned and every task sees the chip.
          const session = JSON.stringify(visibleSessionId() || '')
          // One-shot marker in front of the source: the picker only installs when a live copy of
          // this module asked for it, so leftover module copies cannot inject behind our back.
          // `boot` carries the chips' rows (and whether this is a read-only restore): it never
          // contains the screenshot, only what is needed to find the element and redraw its pin.
          const bootScript = boot ? 'window.__DSH_ELEMENT_REF_BOOT__=' + JSON.stringify(boot) + ';' : ''
          return frame
            .executeJavaScript('window.__DSH_ELEMENT_REF_GO__=true;window.__DSH_ELEMENT_REF_SESSION__=' + session + ';'
              + bootScript + '\n' + source + '\n;true')
            .then(() => {
            if (!hookedFrames.has(frame)) {
              hookedFrames.add(frame)
              // A reload throws the injected script away. If this tab was picking, its switch drops
              // back to off (the user presses it again when ready); the chips are untouched, and
              // the read-only layer redraws their pins on the freshly loaded page.
              frame.addEventListener('did-finish-load', () => {
                if (isTabArmed(frame)) closeOnPageLoad('did-finish-load', frame)
                restoreLayers.delete(frame)
                scheduleRestore()
              })
            }
            if (restoreMode) {
              // A restored pin is read-only: it needs no heartbeat and no outbox drain. The host
              // rebuilds or removes it when the chips change.
            } else {
              // Picking is on again for this page: forget an earlier "user put it down" and let
              // this live picker own the pins from here on.
              restoreDismissed.delete(frame)
              restoreLayers.delete(frame)
              startBridge(frame, endpoint)
            }
            return { stale }
          })
        })
    }

    // ---------------------------------------------------------------- host bridge
    // The picked page is on another origin (often https), so it cannot always post to DSH.
    // The page queues everything in an outbox; this renderer drains it and posts same-origin.
const PICKER_API = 154
    let bridgeTimer = null
    let bridgeFrame = null
    let bridgeSession = ''
    let bridgeSince = 0

    /** Upgrade a page that still runs an older injected script, but never wipe live pins. */
    async function ensureFreshScript(frame, endpoint) {
      // Only a page the user asked to pick on gets an upgrade: this loop used to re-inject after
      // the picker was closed, which looked like picking turning itself back on.
      if (!pickWantedNow()) return
      if (upgradingScript) return
      try {
        const raw = await frame.executeJavaScript(
          '(window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.version) || 0',
        )
        const version = Number(raw) || 0
        diag.script = String(version)
        if (version >= PICKER_API) return
        // A bare page is not an old page: it means the page reloaded, and that ends the round
        // (see closeOnPageLoad). Only an existing, older script gets upgraded here.
        if (version === 0) return
        const pinned = await frame.executeJavaScript(
          '(function(){var h=document.querySelector("[data-dsh-element-ref]");'
          + 'return h && h.shadowRoot ? h.shadowRoot.querySelectorAll(".mark").length : 0})()',
        )
        if (Number(pinned) > 0) return // the user is annotating; leave the page alone
        const upgradeSession = visibleSessionId()
        const upgradeBoot = {
          mode: 'pick',
          rows: restorableRows(urlOfFrame(frame), upgradeSession).map(pickerRow),
          session: upgradeSession,
          nextOrder: nextOrderFor(upgradeSession),
        }
        upgradingScript = injectPicker(frame, endpoint, 'upgrade', upgradeBoot)
          .catch(() => {})
          .then(() => { upgradingScript = null })
      } catch (error) {
        /* page may be navigating */
      }
    }

    function stopBridge() {
      if (bridgeTimer) clearInterval(bridgeTimer)
      if (SHARED.bridgeTimer && SHARED.bridgeTimer !== bridgeTimer) clearInterval(SHARED.bridgeTimer)
      bridgeTimer = null
      SHARED.bridgeTimer = null
      bridgeFrame = null
    }

    /**
     * Entries the host did not take (a restart mid-flight, a 401 while the interface reloads)
     * wait here and are retried on the next bridge tick. A pick must not vanish because one POST
     * raced something; the page hands its queue over exactly once.
     */
    const pendingPosts = []
    const PENDING_POSTS = 40

    /**
     * 宿主回的这条草稿号能不能当作定号告诉页面。
     * 新宿主会明说 shown：只有 chip 已经在输入框露过面的才是定号；
     * 旧宿主没有这个字段，它落库时就定了号，照旧直接告诉页面。
     */
    function draftNumberReady(data, assigned) {
      return assigned > 0 && !!data && data.shown !== false
    }

    /** Send number/delete commands to one page frame. */
    function sendCommandsToFrame(frame, commands) {
      if (!frame || !Array.isArray(commands) || !commands.length) return
      const json = JSON.stringify(JSON.stringify(commands))
      try {
        const done = frame.executeJavaScript(
          'window.__DSH_ELEMENT_REF__ && typeof window.__DSH_ELEMENT_REF__.applyCommands === "function"'
          + ' ? window.__DSH_ELEMENT_REF__.applyCommands(' + json + ') : 0',
        )
        if (done && typeof done.catch === 'function') done.catch(() => {})
      } catch { /* page may be navigating */ }
    }

    /**
     * @param {object} entry outbox entry from the picker
     * @param {object} [frame] page frame it came from, so a deletion's private next-number reset
     *   reaches that page without touching other conversations' pickers
     */
    async function postQueued(entry, frame) {
      if (!entry || !entry.body) return true
      const path = entry.kind === 'collect' ? '/collect' : '/draft'
      // 标注归在「拾取发生时的那个对话」名下：之后切到别的任务就看不见它了。
      const owner = visibleSessionId()
      if (owner && !entry.body.session) entry.body.session = owner
      try {
        const response = await fetch(API + path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(entry.body),
        })
        if (response && response.ok) {
          let data = null
          try { data = await response.json() } catch { data = null }
          const assigned = Number(data && data.order) || 0
          // 草稿号码由宿主统一分配，但只有 chip 已经在输入框里出现过的草稿（shown）才拿到定号；
          // 未确认的草稿只是候选号，不能拿它推进页面上的下一个号。
          // 旧版宿主没有 shown 这个字段，它在落库时就定了号：那时照旧把号告诉页面，
          // 免得热更新只换了界面这一半时，页面上的针全停在 1。
          if (path === '/draft' && entry.body.remove) {
            // 删掉一条标注：宿主把同轮后面的号往前顺延了，回执里带着每一条的新号。
            announceRenumber(data)
            // 这一页的下一个候选号也可能变小（例如把第 1 条删掉、或整轮被删空回到 1）。
            announceNext(frame || null, Number(data && data.nextOrder) || 0, data && data.session)
            store.refresh()
          } else if (path === '/draft') {
            if (draftNumberReady(data, assigned)) {
              const draftId = String(entry.body.draftId || '')
              announceOrder(draftId, 'draft-' + draftId, assigned, data.session)
            }
            store.refresh()
          } else if (path === '/collect' && assigned > 0) {
            announceOrder('', data.ref || '', assigned, data.session)
            store.refresh()
          }
          return true
        }
        beacon('post-queued', { ok: false, path, status: response ? response.status : 0 })
        return false
      } catch (error) {
        beacon('post-queued', { ok: false, path, status: 0 })
        return false
      }
    }

    /** Send number commands to whichever pages still show those drafts' pins. */
    function announceCommands(commands) {
      if (!Array.isArray(commands) || !commands.length) return
      let frames = []
      try { frames = allBrowserFrames() } catch { frames = [] }
      for (const frame of frames) {
        if (!frame) continue
        sendCommandsToFrame(frame, commands)
      }
    }

    /** Turn the host's renumber receipt into picker `order` commands. */
    function renumberCommands(data) {
      const rows = data && Array.isArray(data.changed) ? data.changed : []
      const session = String((data && data.session) || '')
      const commands = []
      for (const row of rows) {
        if (!row || !(Number(row.order) > 0)) continue
        commands.push({
          type: 'order',
          draftId: String(row.draftId || ''),
          ref: String(row.ref || ''),
          order: Number(row.order),
          provisional: row.provisional === true,
          nextOrder: Number(row.nextOrder) || 0,
          session,
        })
      }
      return commands
    }

    /** Broadcast every pin whose number moved after a deletion. */
    function announceRenumber(data) {
      const commands = renumberCommands(data)
      if (commands.length) announceCommands(commands)
      return commands.length
    }

    /**
     * Reset the next candidate number of the conversation that lost an annotation. With a session
     * the command is broadcast and every picker of another conversation ignores it; without one it
     * goes only to the page that asked (or to everyone for an old host that names no session).
     */
    function announceNext(frame, order, session) {
      const wanted = Number(order) || 0
      if (!(wanted > 0)) return
      const commands = [{ type: 'next', order: wanted, session: String(session || '') }]
      if (session) announceCommands(commands)
      else if (frame) sendCommandsToFrame(frame, commands)
      else announceCommands(commands)
    }

    /** Send the host-assigned confirmed number to whichever page still shows that draft's pin. */
    function announceOrder(draftId, ref, order, session) {
      const wanted = Number(order) || 0
      if (!(wanted > 0)) return
      announceCommands([{
        type: 'order',
        draftId: String(draftId || ''),
        ref: String(ref || ''),
        order: wanted,
        session: String(session || ''),
      }])
    }

    /** A confirmed chip pushed the still-unconfirmed drafts one candidate slot on. */
    function announceProvisional(draftId, ref, order, session) {
      const wanted = Number(order) || 0
      if (!(wanted > 0)) return
      announceCommands([{
        type: 'order',
        draftId: String(draftId || ''),
        ref: String(ref || ''),
        order: wanted,
        provisional: true,
        session: String(session || ''),
      }])
    }

    async function flushPendingPosts() {
      if (!pendingPosts.length) return
      const retry = pendingPosts.splice(0)
      for (const post of retry) {
        if (!(await postQueued(post.entry, post.frame))) pendingPosts.push(post)
      }
      while (pendingPosts.length > PENDING_POSTS) pendingPosts.shift()
    }

    async function drainOutbox(frame) {
      const payload = await frame.executeJavaScript(
        '(window.__DSH_ELEMENT_REF__ && typeof window.__DSH_ELEMENT_REF__.drain === "function")'
        + ' ? window.__DSH_ELEMENT_REF__.drain() : "[]"',
      )
      const entries = JSON.parse(payload || '[]')
      if (!Array.isArray(entries)) return
      const actions = []
      for (const entry of entries) {
        if (entry && entry.kind === 'toolbar') { actions.push(entry); continue }
        if (!(await postQueued(entry, frame))) pendingPosts.push({ entry, frame })
      }
      // Drafts and removals are posted first: a toolbar Send then sees the final round, and a
      // Cancel is reflected in the ledger before a Send queued behind it reads the rows.
      for (const entry of actions) {
        try {
          await handleToolbarAction(entry.body || {}, frame)
        } catch (error) {
          beacon('toolbar-action', { ok: false, action: String(entry.body && entry.body.action || ''), why: String((error && error.message) || error) })
        }
      }
    }

    /**
     * Submit the current round from the floating toolbar. The chip rail is asynchronous (draft
     * saved → chip inserted → visible → host confirms its number), so wait until every draft of
     * the round is settled and visibly in the composer before asking the app to send the message.
     */
    async function sendRoundFromToolbar(body) {
      if (toolbarState.sending) return false
      toolbarState.sending = true
      try {
        const owner = String((body && body.session) || visibleSessionId() || '')
        if (!owner) return false
        const ids = Array.from(new Set(((body && body.draftIds) || []).map(String).filter(Boolean)))
        const deadline = Date.now() + 12000
        let rows = []
        for (;;) {
          rows = visibleItems(owner).filter((item) => !withdrawnRefs.has(item.ref)).slice().sort(byOrderly)
          const seenAll = ids.every((id) => rows.some((item) => String(item.draftId || '') === id))
          const shownAll = rows.length > 0 && rows.every((item) => (
            item.shown === true && toolbarState.present.has(item.ref)
          ))
          if (seenAll && shownAll) break
          if (Date.now() >= deadline) {
            beacon('toolbar-send', { ok: false, why: 'timeout', waiting: rows.length })
            return false
          }
          await sleep(120)
        }
        if (owner !== visibleSessionId()) {
          beacon('toolbar-send', { ok: false, why: 'session-changed' })
          return false
        }
        const actions = actionsFor(owner)
        if (!actions || typeof actions.submit !== 'function') {
          beacon('toolbar-send', { ok: false, why: 'no-submit' })
          return false
        }
        try {
          actions.submit()
          beacon('toolbar-send', { ok: true, count: rows.length })
          void finishRound(rows)
          return true
        } catch (error) {
          beacon('toolbar-send', { ok: false, why: String((error && error.message) || error) })
          return false
        }
      } finally {
        toolbarState.sending = false
      }
    }

    async function handleToolbarAction(body, frame) {
      const action = String((body && body.action) || '')
      const owner = String((body && body.session) || visibleSessionId() || '')
      if (action === 'close') {
        let ok = false
        if (typeof SHARED.disarm === 'function') ok = await SHARED.disarm(false)
        else if (frame) {
          try {
            const answer = await frame.executeJavaScript(
              'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
              + ' ? (window.__DSH_ELEMENT_REF__.destroy(), "destroyed") : "absent"',
            )
            setTabArmed(frame, false)
            ok = answer === 'destroyed' || answer === 'absent'
          } catch { ok = false }
        }
        beacon('toolbar-action', { action, ok })
        return ok
      }
      if (action === 'clear') {
        const ok = await cancelRound(owner || undefined)
        beacon('toolbar-action', { action, ok })
        return ok
      }
      if (action === 'send') {
        const ok = await sendRoundFromToolbar(body)
        beacon('toolbar-action', { action, ok })
        return ok
      }
      return false
    }

    /**
     * A freshly attached page must not replay history: the queue may still hold commands from
     * another tab (focus this selector, rewrite that comment), and applying them here only
     * produces a stack of "this element is gone" toasts. Attaching jumps the cursor to the head.
     */
    async function seedCursor() {
      try {
        const response = await fetch(API + '/commands?since=999999999', { cache: 'no-store' })
        if (!response.ok) return
        const data = await response.json()
        bridgeSince = Math.max(bridgeSince, Number(data && data.version) || 0)
      } catch (error) {
        /* the next tick retries */
      }
    }

    async function pushCommands(frame) {
      const query = bridgeSession ? '&session=' + encodeURIComponent(bridgeSession) : ''
      const response = await fetch(API + '/commands?since=' + bridgeSince + query, { cache: 'no-store' })
      if (!response.ok) return
      const data = await response.json()
      const list = (data && data.commands) || []
      if (!list.length) return
      for (const command of list) bridgeSince = Math.max(bridgeSince, Number(command.id) || 0)
      const json = JSON.stringify(JSON.stringify(list))
      await frame.executeJavaScript(
        'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.applyCommands'
        + ' ? window.__DSH_ELEMENT_REF__.applyCommands(' + json + ') : 0',
      )
    }

    /**
     * Page inspections for the model (`element_ref_resolve` / `element_ref_verify`).
     *
     * The host queues a job; this side runs it in the visible sidebar tab and posts the answer
     * back. It needs no picker — the round may be long over — so the script is self-contained and
     * returns its JSON in one executeJavaScript call. While the picker's preview stylesheet is on
     * the page (the user's "试改" still showing), computed styles are the preview's, not the
     * page's; the read lifts the sheet for the moment and puts it back, so the answer is what
     * the source produces.
     */
    const INSPECT_BODY = String.raw`
var out = function (value) { return JSON.stringify(value) }
try {
  var selector = String(JOB.selector || '')
  if (!selector) return out({ ok: false, error: 'selector is empty' })
  var all
  try { all = document.querySelectorAll(selector) } catch (e) { return out({ ok: false, error: 'invalid selector: ' + selector }) }
  var count = all.length
  var page = { selector: selector, page: location.href, pageTitle: document.title, viewport: { width: innerWidth, height: innerHeight } }
  if (!count) {
    if (!JOB.expect) return out({ ok: true, found: false, count: 0, preview: Boolean(document.getElementById('element-ref-rules')), page: page.page, pageTitle: page.pageTitle, viewport: page.viewport, selector: selector, picker: pickerDiag })
    var want = JOB.expect.count === null || JOB.expect.count === undefined ? 1 : JOB.expect.count
    return out({ ok: want === 0, found: false, count: 0, preview: false, page: page.page, pageTitle: page.pageTitle, viewport: page.viewport, selector: selector,
      checks: [{ kind: 'count', expected: want, actual: 0, ok: want === 0 }], error: want === 0 ? '' : 'the selector matches nothing on this page' })
  }
  var el = all[0]
  var pickText = String(JOB.pickText || '')
  if (pickText) {
    for (var i = 0; i < all.length; i += 1) {
      if (String(all[i].innerText || all[i].textContent || '').indexOf(pickText) !== -1) { el = all[i]; break }
    }
  }
  var sheets = Array.prototype.slice.call(document.querySelectorAll('#element-ref-rules'))
  // Picker diagnostics ride along on every answer: which script version the page runs and
  // what it holds, so "no chip" can be told apart as "the page never posted" from the host side.
  var pickerDiag = (function () {
    var h = window.__DSH_ELEMENT_REF__
    if (!h) return { installed: false }
    var s = {}
    try { s = h.state ? h.state() : {} } catch (e) { s = { error: String(e) } }
    return { installed: true, version: h.version, marks: s.marks, refs: s.refs, active: s.active, go: !!window.__DSH_ELEMENT_REF_GO__, scopes: s.scopes, committed: s.committed, posted: s.posted, outbox: s.outbox, host: s.host, drainAge: s.drainAge, trace: s.trace, api: s.api }
  })()
  var previews = []
  for (var s = 0; s < sheets.length; s += 1) {
    var body = String(sheets[s].textContent || '')
    if (!body) continue
    previews.push({ sheet: sheets[s], body: body })
    sheets[s].textContent = ''
  }
  var WANTED = ['display', 'position', 'color', 'background-color', 'background-image', 'font-size',
    'font-weight', 'line-height', 'letter-spacing', 'padding', 'margin', 'border', 'border-radius',
    'box-shadow', 'width', 'height', 'gap', 'flex-direction', 'grid-template-columns', 'opacity', 'text-align']
  // getComputedStyle is a live view: the values have to be read while the preview sheet is off,
  // not after it is put back.
  var styles = {}
  var rect
  var outer
  try {
    var computed = getComputedStyle(el)
    for (var j = 0; j < WANTED.length; j += 1) {
      var value = computed.getPropertyValue(WANTED[j])
      if (value) styles[WANTED[j]] = value
    }
    rect = el.getBoundingClientRect()
    outer = String(el.outerHTML || '')
  } finally {
    for (var p = 0; p < previews.length; p += 1) previews[p].sheet.textContent = previews[p].body
  }
  var preview = previews.length > 0
  var text = String(el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
  var result = {
    ok: true, found: true, count: count, page: page.page, pageTitle: page.pageTitle, viewport: page.viewport,
    selector: selector, tag: el.tagName.toLowerCase(), elementId: el.id || '',
    classes: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').trim(),
    role: el.getAttribute ? (el.getAttribute('role') || '') : '',
    text: text.slice(0, 240),
    outerHTML: outer.replace(/ data-(?:dsh-)?element-ref(?:-pin)?="[^"]*"/g, '').slice(0, 2000),
    rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
    styles: styles, preview: Boolean(preview), pickedAt: new Date().toISOString(), picker: pickerDiag,
  }
  var expect = JOB.expect
  if (expect && typeof expect === 'object') {
    var checks = []
    var probe = document.createElement('span')
    var toRgb = function (value) {
      var v = String(value || '').trim().toLowerCase()
      var m = v.match(/^#([0-9a-f]{3,8})$/)
      if (m) {
        var h = m[1]
        if (h.length === 3 || h.length === 4) h = h.split('').map(function (c) { return c + c }).join('')
        if (h.length === 6) h += 'ff'
        if (h.length !== 8) return null
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), Math.round(parseInt(h.slice(6, 8), 16) / 2.55) / 100]
      }
      m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%)?)?\s*\)$/)
      if (m) {
        var a = m[4] === undefined ? 1 : (m[5] === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4]))
        return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3]), Math.round(a * 100) / 100]
      }
      if (/^[a-z]+$/.test(v) && document.body) {
        probe.style.color = ''
        probe.style.color = v
        if (probe.style.color === '') return null
        document.body.appendChild(probe)
        var read = getComputedStyle(probe).color
        probe.parentNode.removeChild(probe)
        return toRgb(read)
      }
      return null
    }
    var colorKey = function (rgb) {
      if (!rgb) return null
      return rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (rgb[3] === undefined ? 1 : rgb[3])
    }
    var tokens = function (value) {
      var list = []
      var depth = 0
      var current = ''
      var s = String(value || '')
      for (var k = 0; k < s.length; k += 1) {
        var ch = s[k]
        if (ch === '(') depth += 1
        if (ch === ')') depth -= 1
        if (/\s/.test(ch) && depth === 0) { if (current) list.push(current); current = ''; continue }
        current += ch
      }
      if (current) list.push(current)
      return list
    }
    var sameValue = function (expected, actual) {
      actual = String(actual || '').trim()
      if (!actual) return false
      var flat = function (s) { return String(s).toLowerCase().replace(/,\s*/g, ',').replace(/\s+/g, '') }
      if (flat(expected) === flat(actual)) return true
      var left = tokens(expected)
      var right = tokens(actual)
      if (left.length !== right.length) return false
      for (var t = 0; t < left.length; t += 1) {
        var e = left[t].toLowerCase()
        var a = right[t].toLowerCase()
        if (e === a) continue
        var ce = colorKey(toRgb(e))
        var ca = colorKey(toRgb(a))
        if (ce && ca) { if (ce !== ca) return false; continue }
        var me = e.match(/^(-?[\d.]+)([a-z%]*)$/)
        var ma = a.match(/^(-?[\d.]+)([a-z%]*)$/)
        if (!me || !ma) return false
        var ve = parseFloat(me[1])
        var va = parseFloat(ma[1])
        if (ve === 0 && va === 0) continue
        if ((me[2] || 'px') !== (ma[2] || 'px') || ve !== va) return false
      }
      return true
    }
    var exp = expect.styles || {}
    Object.keys(exp).forEach(function (prop) {
      var actual = computed.getPropertyValue(prop)
      checks.push({ kind: 'style', prop: prop, expected: String(exp[prop]), actual: actual, ok: sameValue(exp[prop], actual) })
    })
    if (expect.text) {
      var wanted = String(expect.text)
      var hit = text.indexOf(wanted) !== -1
      checks.push({ kind: 'text', expected: wanted, actual: hit ? wanted : text.slice(0, 120), ok: hit })
    }
    if (expect.count !== null && expect.count !== undefined) {
      checks.push({ kind: 'count', expected: expect.count, actual: count, ok: count === expect.count })
    }
    result.checks = checks
    result.ok = checks.length ? checks.every(function (c) { return c.ok }) : true
  }
  return out(result)
} catch (e) {
  return out({ ok: false, error: String((e && e.message) || e) })
}`
    const inspectScript = (job) => '(function(){var JOB=' + JSON.stringify(job) + ';\n' + INSPECT_BODY + '\n})()'

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

    /**
     * Run one job in a tab: wait, read, and re-read while the answer is not ok (a verify after an
     * edit usually lands during the reload). The last answer is what goes back.
     */
    async function runJobInFrame(frame, job) {
      const attempts = 1 + Math.max(0, Math.min(10, Number(job.retries) || 0))
      const gap = Math.max(100, Math.min(3000, Number(job.interval) || 500))
      const pause = Math.max(0, Math.min(10000, Number(job.waitMs) || 0))
      if (pause) await sleep(pause)
      let last = { ok: false, error: 'the page was not read' }
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
          const raw = await frame.executeJavaScript(inspectScript(job))
          last = typeof raw === 'string' ? JSON.parse(raw) : { ok: false, error: 'the page returned nothing readable' }
        } catch (error) {
          last = { ok: false, error: 'the page did not answer: ' + String((error && error.message) || error) }
        }
        last.attempt = attempt
        if (last.ok === true || attempt === attempts) break
        await sleep(gap)
      }
      return last
    }

    /**
     * Pick the sidebar tab a model job is about. A job carries the page of the annotation it
     * names: read/verify it in the tab showing that page (opening the tab when it is closed),
     * never in whichever unrelated page happens to be in front.
     */
    async function frameForJob(job) {
      const page = job && typeof job.page === 'string' ? job.page.trim() : ''
      if (!page) return liveBrowserFrame()
      const wanted = pageKeyOf(page)
      if (!wanted) return null
      const matchOf = async (frame) => {
        let url = urlOfFrame(frame)
        if (!url) {
          try { url = String(await frame.executeJavaScript('String(location.href)') || '') } catch (error) { url = '' }
        }
        return pageKeyOf(url) === wanted
      }
      for (const frame of allBrowserFrames()) {
        if (await matchOf(frame)) return frame
      }
      try {
        openBrowserTab(page)
      } catch (error) { /* no browser pane in this build */ }
      const started = Date.now()
      while (Date.now() - started < 8000) {
        await sleep(250)
        for (const frame of allBrowserFrames()) {
          if (await matchOf(frame)) {
            await sleep(250)
            return frame
          }
        }
      }
      return null
    }

    /**
     * The poller. Always on (the model may call at any time), cheap when the queue is empty.
     * The cursor lives on the shared root so a hot update does not replay old jobs.
     */
    function installJobPoller() {
      if (typeof fetch !== 'function') return () => {}
      if (SHARED.jobTimer) clearInterval(SHARED.jobTimer)
      if (SHARED.jobCursor === undefined) {
        // Start past everything already queued: jobs from before this module copy are not ours.
        SHARED.jobCursor = 0
        fetch(API + '/jobs?since=999999999', { cache: 'no-store' })
          .then((response) => (response.ok ? response.json() : null))
          .then((data) => { if (data && Number.isFinite(Number(data.version))) SHARED.jobCursor = Number(data.version) })
          .catch(() => {})
      }
      let busy = false
      const tick = async () => {
        if (busy) return
        busy = true
        try {
          const response = await fetch(API + '/jobs?since=' + SHARED.jobCursor, { cache: 'no-store' })
          if (!response.ok) return
          const data = await response.json()
          const list = (data && data.jobs) || []
          for (const job of list) {
            SHARED.jobCursor = Math.max(SHARED.jobCursor, Number(job.id) || 0)
            const frame = await frameForJob(job)
            const answer = frame && typeof frame.executeJavaScript === 'function'
              ? await runJobInFrame(frame, job)
              : {
                  ok: false,
                  error: job && job.page
                    ? 'no sidebar tab is showing that annotation\'s page: ' + String(job.page)
                    : 'no browser tab is open in the right pane',
                }
            beacon('job', { id: job.id, ok: answer.ok !== false })
            await fetch(API + '/job-result', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ ...answer, id: job.id }),
            }).catch(() => {})
          }
        } catch (error) {
          /* the host may be restarting; the next tick retries */
        } finally {
          busy = false
        }
      }
      const timer = setInterval(tick, 900)
      if (timer && typeof timer.unref === 'function') timer.unref()
      SHARED.jobTimer = timer
      return () => {
        if (SHARED.jobTimer === timer) SHARED.jobTimer = null
        clearInterval(timer)
      }
    }

    let upgradingScript = null

    /**
     * Ground truth for "my Enter does nothing" reports: records every keydown that reaches the
     * page's window, including the composed path's first node, so we can tell a missing listener
     * from a retargeted one. Read back through the debug endpoint; it is never shown to the user.
     */
    const KEYLOG_SCRIPT = `(function () {
      if (window.__DSH_KEYLOG__) return 'on';
      window.__DSH_KEYLOG__ = [];
      window.addEventListener('keydown', function (event) {
        try {
          var path = event.composedPath ? event.composedPath() : [];
          var first = path[0] || event.target;
          window.__DSH_KEYLOG__.push({
            k: event.key, sh: !!event.shiftKey, comp: !!event.isComposing, code: event.keyCode,
            tag: (first && first.tagName) || '', cls: (first && first.className) || '',
            prevented: !!event.defaultPrevented, depth: path.length,
          });
          if (window.__DSH_KEYLOG__.length > 20) window.__DSH_KEYLOG__.shift();
        } catch (error) { /* never break the page over diagnostics */ }
      }, true);
      return 'on';
    })()`

    let keyLogState = ''
    async function reportKeyLog(frame) {
      try {
        const raw = await frame.executeJavaScript('JSON.stringify((window.__DSH_KEYLOG__ || []).slice(-4))')
        if (typeof raw === 'string' && raw !== keyLogState) {
          keyLogState = raw
          beacon('keylog', { tail: raw })
        }
      } catch (error) {
        /* the page may be navigating */
      }
    }

    /**
     * Pickers older than 11 decide "is Enter inside the bubble?" with `event.target`, which Shadow
     * DOM retargets to the host element — so Enter did nothing there. Upgrading such a page is not
     * an option while the user is annotating (a fresh script drops every pin), so we click the
     * confirm button for them instead. Pickers at 11+ already do this natively; the shim bows out.
     */
    const ENTER_SHIM = `(function () {
      var api = window.__DSH_ELEMENT_REF__;
      if (!api) return '0:no-picker';
      var version = Number(api.version) || 0;
      if (version >= 11) return version + ':native';
      if (window.__DSH_ENTER_SHIM__) return version + ':shimmed';
      window.__DSH_ENTER_SHIM__ = true;
      document.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.defaultPrevented) return;
        var host = document.querySelector('[data-dsh-element-ref]');
        var root = host && host.shadowRoot;
        if (!root) return;
        var input = root.querySelector('.cinput');
        if (!input) return;
        var path = event.composedPath ? event.composedPath() : [];
        if (path.indexOf(input) < 0) return;
        var ok = root.querySelector('.ok');
        if (!ok || ok.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        ok.click();
      }, true);
      return version + ':shimmed';
    })()`

    let shimState = ''
    async function ensureEnterShim(frame) {
      try {
        await frame.executeJavaScript(KEYLOG_SCRIPT)
        const state = await frame.executeJavaScript(ENTER_SHIM)
        if (state !== shimState) {
          shimState = state
          beacon('enter-shim', { state })
        }
        await reportKeyLog(frame)
      } catch (error) {
        /* the page may be navigating */
      }
    }

    function startBridge(frame, endpoint) {
      if (bridgeFrame === frame && bridgeTimer) return
      stopBridge()
      bridgeFrame = frame
      bridgeSession = visibleSessionId() || ''
      let busy = false
      let ticks = 0
      let seeded = false
      const tick = async () => {
        if (busy || bridgeFrame !== frame || !frame.isConnected) return
        busy = true
        try {
          // One round-trip answers two questions: nudging the picker to talk to us, and whether
          // the page still has one. A reload leaves `0` behind (a rejection means "still
          // navigating"), and that is the signal to switch the round off.
          const alive = await frame
            .executeJavaScript(
              '(function(){var h=window.__DSH_ELEMENT_REF__;if(!h)return 0;'
              + 'try{if(h.useHost)h.useHost(true)}catch(e){}return 1})()',
            )
            .catch(() => null)
          if (!clearingRound && alive !== null && Number(alive) !== 1) {
            // Its own page is gone: this tab's round is over (a background tab keeps its state).
            if (isTabArmed(frame)) closeOnPageLoad('page-gone', frame)
          }
          if (!seeded) {
            seeded = true
            await seedCursor()
          }
          await drainOutbox(frame)
          await pushCommands(frame)
          ticks += 1
          if (ticks % 4 === 1) {
            await ensureFreshScript(frame, endpoint)
            await ensureEnterShim(frame)
          }
          store.refresh()
        } catch (error) {
          /* the page may be navigating; the next tick retries */
        } finally {
          busy = false
        }
      }
      // The timer lives on the shared object too: a hot update leaves the previous module copy
      // running, and its interval would keep calling ensureFreshScript — injecting pickers on
      // pages nobody asked about. Whoever starts a bridge stops the timer everyone else owns.
      if (SHARED.bridgeTimer) clearInterval(SHARED.bridgeTimer)
      bridgeTimer = setInterval(tick, 700)
      SHARED.bridgeTimer = bridgeTimer
      // Node (the smoke harness) must not be kept alive by the bridge.
      if (bridgeTimer && typeof bridgeTimer.unref === 'function') bridgeTimer.unref()
      tick()
    }

    /** Poll for a visible sidebar browser, e.g. right after asking the pane to open one. */
    function waitForFrame(timeout) {
      return new Promise((resolve) => {
        const started = Date.now()
        const timer = setInterval(() => {
          const found = liveBrowserFrame()
          if (found || Date.now() - started > timeout) {
            clearInterval(timer)
            resolve(found)
          }
        }, 250)
      })
    }

    /** The guest may still be loading: executeJavaScript can reject until it exists. */
    async function injectWithRetry(frame, endpoint, attempts = 6, boot = null) {
      let lastError = null
      for (let attempt = 0; attempt < attempts; attempt += 1) {
        try {
          return await injectPicker(frame, endpoint, 'arm', boot)
        } catch (error) {
          lastError = error
          await new Promise((resolve) => setTimeout(resolve, 400))
        }
      }
      throw lastError || new Error('注入失败')
    }

    function savedUrl() {
      try { return window.localStorage.getItem('dsh.element-ref.url') || '' } catch (error) { return '' }
    }


    /**
     * Seat above the composer: keeps the insert face for its session, and shows the annotations
     * themselves — pencil opens the page's style panel.
     */
    /**
     * Invisible: the composer seat only hands us the insert face (and keeps it fresh).
     * The pick itself is the app's own reference chip inside the draft.
     */
    function InputBridge(props) {
      // The hero row hands the same session id, but the composer dock is not the only place this
      // component rides: keep reading the plain prop, then the wrapped forms, before giving up.
      const sessionId = props.sessionId || (props.session && props.session.sessionId) || ''
      const actions = props.inputActions
      // Capture at render time as well as in the effect: after a hot update the effect of an
      // already-mounted seat never runs again, and the map would stay empty for the new module.
      if (sessionId && actions && inputs.get(sessionId) !== actions) inputs.set(sessionId, actions)
      // A task that has not been named yet has no id: keep its composer reachable anyway, or the
      // send button in a brand-new task has nothing to talk to.
      if (!sessionId && actions) loose.actions = actions
      if (props.chipFace) {
        if (sessionId) chipFaces.set(sessionId, props.chipFace)
        else looseChipFace = props.chipFace
      }
      useEffect(() => {
        if (!sessionId || !actions) return undefined
        inputs.set(sessionId, actions)
        return () => {
          if (inputs.get(sessionId) === actions) inputs.delete(sessionId)
        }
      }, [sessionId, actions])
      // The id travels as-is: "unnamed" (a brand-new task with no session yet) and "mounted late"
      // are the two states that explain a pick falling back to plain text.
      beacon('seat', { session: String(sessionId || 'unnamed'), actions: !!actions, chipFace: !!props.chipFace })
      diag.seat = 'yes'
      // A marker with the session on it: hidden conversations have hidden markers, which is how
      // the send path tells "the composer I am looking at" from the ones still mounted behind it.
      return h('span', {
        'data-element-ref': 'seat',
        'data-session': String(sessionId || ''),
        style: { display: 'none' },
      })
    }

    /** Which conversation owns the composer on screen. */
    /**
     * The conversation the user is looking at, as `{ key, sessionId }`.
     *
     * `key` is the id when there is one. A brand-new task reports an empty `data-session` until its
     * first message is sent; those picks share one bucket (`new-task`) instead of falling back to
     * the previous conversation — that fallback is exactly why chips used to appear in the old
     * task. `sessionId` stays empty in that case so callers can tell "no id yet" from "id known".
     */
    const NEW_TASK_KEY = 'new-task'

    /**
     * The session the app itself says this composer belongs to.
     *
     * `ConversationContent` paints `data-conversation-session` on the area holding the composer and
     * reads it back the same way for its own shortcuts. Ours is the only source that survives the
     * hero composer of a brand-new task, where the app renders none of the session slots we could
     * hang a marker on — `conversation.composer.dock` is drawn only for `variant === 'composer'`.
     */
    function areaSessionId(card) {
      try {
        if (!card || typeof card.closest !== 'function') return ''
        const area = card.closest('[data-conversation-session]')
        if (!area || typeof area.getAttribute !== 'function') return ''
        const id = String(area.getAttribute('data-conversation-session') || '').trim()
        // React omits an undefined value, but a stringified one would still be a non-answer.
        const lower = id.toLowerCase()
        if (!id || lower === 'undefined' || lower === 'null') return ''
        return id
      } catch {
        // A detached or proxied node must not turn one pick into an exception.
        return ''
      }
    }

    function visibleOwner() {
      if (typeof document === 'undefined') return { key: '', sessionId: '', from: 'none' }
      const card = onScreenCard()
      const areaId = areaSessionId(card)
      if (areaId) return { key: areaId, sessionId: areaId, from: 'area' }
      let seat = null
      if (card && typeof card.querySelector === 'function') {
        seat = card.querySelector('[data-element-ref="seat"]')
      }
      if (seat && seat.getAttribute) {
        const sessionId = seat.getAttribute('data-session') || ''
        if (sessionId) return { key: sessionId, sessionId, from: 'seat' }
        return { key: NEW_TASK_KEY, sessionId: '', from: 'seat-unnamed' }
      }
      // No id on the composer area and no marker inside the card: a composer we cannot name is
      // the unnamed task, never "whichever session answered last". That fallback would type a
      // pick into a conversation the user is not looking at.
      if (card) return { key: NEW_TASK_KEY, sessionId: '', from: 'no-seat' }
      // Nothing on screen at all (a pick that arrives while the chat is closed): the last
      // conversation a seat captured is still the honest guess.
      const fallback = primarySessionId() || ''
      return { key: fallback, sessionId: fallback, from: fallback ? 'inputs' : 'none' }
    }

    function visibleSessionId() {
      return visibleOwner().key
    }

    /**
     * Tell the page which conversation is asking: its drafts are posted straight to the host,
     * so the picker needs the owner at post time, not later.
     */
    function syncPageSession() {
      if (typeof allBrowserFrames !== 'function') return
      // The token is what an unnamed task uses, so the page tags its drafts with the same key the
      // dock filters by — a pick made before the first message still lands in this conversation.
      const session = JSON.stringify(visibleSessionId() || '')
      const frames = allBrowserFrames()
      for (let i = 0; i < frames.length; i += 1) {
        try {
          const result = frames[i].executeJavaScript('window.__DSH_ELEMENT_REF_SESSION__=' + session + ';true')
          if (result && typeof result.catch === 'function') result.catch(() => {})
        } catch (error) {
          /* that frame is gone */
        }
      }
    }

    /**
     * Session bookkeeping only: the app draws the pick inside the draft now, so nothing is
     * mounted above the input. This keeps the first conversation as the owner of untagged
     * records, re-homes the unnamed bucket, and tells the page which conversation it is in.
     */
    function installSessionSync() {
      if (typeof document === 'undefined') return () => {}
      let cancelled = false
      let timer = null
      let owner = visibleSessionId()
      if (!legacySession && owner) legacySession = owner

      const tick = () => {
        if (cancelled) return
        const view = visibleOwner()
        const sid = view.key
        if (!legacySession && sid && sid !== NEW_TASK_KEY) legacySession = sid
        if (sid !== owner) {
          owner = sid
          // The first conversation we ever saw adopts the untagged records; later ones must not.
          if (!legacySession && owner && owner !== NEW_TASK_KEY) legacySession = owner
          store.notify()
          beacon('owner', { session: sid ? 'set' : 'none', from: view.from, untagged: !!legacySession, unnamed: sid === NEW_TASK_KEY })
          // The page tags its drafts with the conversation it was told about, so it has to hear
          // about a switch too — otherwise a pick in task B is filed under task A.
          syncPageSession()
          // Pins belong to the conversation on screen: switching tasks redraws them from the
          // chips of the newly visible conversation.
          scheduleRestore()
        }
        // Once the unnamed task gets a real id (its first message went out), its picks belong to
        // that session — not to a bucket nobody reads. Re-home rather than delete: the send and the
        // rename race, and deleting first is how `element_ref_details` came back empty.
        if (sid && sid !== NEW_TASK_KEY && store.items.some((item) => item && item.session === NEW_TASK_KEY)) {
          postJson('/reassign', { from: NEW_TASK_KEY, to: sid }).then(() => store.refresh())
        }
      }

      tick()
      timer = setInterval(tick, 600)
      if (timer && typeof timer.unref === 'function') timer.unref()

      return () => {
        cancelled = true
        if (timer) clearInterval(timer)
      }
    }

    /** The sidebar browser's address row, far right: a cursor icon that arms picking. */
    const PICK_SIZE = 28
    const PICK_GAP = 6

    /**
     * Icon knobs. 图形用的是需求里给的那 4 条 path，原样转写（24×24 viewBox、stroke 2.5）。
     * 渲染 16px 时 2.5 的描边落到屏幕上约 1.67px，跟 28px 的按钮、14px 的邻居图标同一个刻度。
     */
    const GLYPH_SIZE = 16
    const GLYPH_STROKE = 2.5
    /** 保留两个旋钮，方便以后微调；用户版图形不需要偏移，默认 0 / 1。 */
    const GLYPH_SHIFT = { x: 0, y: 0 }
    const GLYPH_POINTER_SCALE = 1

    /**
     * 需求里给的图标，四条 path 一条不改：
     *   三处圆角括号（左上、右上、左下）+ 右下角的鼠标指针三角形。
     * 第四角留空给指针，16px 下才不会糊成一团。
     */
    const GLYPH_PATHS = [
      'M8 4H6C4.895 4 4 4.895 4 6V8',
      'M16 4H18C19.105 4 20 4.895 20 6V8',
      'M4 16V18C4 19.105 4.895 20 6 20H8',
      'M13.5 13.5L19.5 15.5L16.5 16.5L15.5 19.5L13.5 13.5Z',
    ]

    /**
     * Selection frame with a pointer: the usual "pick an element" mark. Three corners plus an
     * outlined cursor (the fourth corner is left open for it), so the pointer never collides with a
     * bracket — which is what made an earlier filled version read as one blob at 16px.
     */
    function cursorGlyph() {
      const ns = 'http://www.w3.org/2000/svg'
      const svg = document.createElementNS(ns, 'svg')
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('width', String(GLYPH_SIZE))
      svg.setAttribute('height', String(GLYPH_SIZE))
      svg.setAttribute('fill', 'none')
      svg.setAttribute('stroke', 'currentColor')
      svg.setAttribute('stroke-width', String(GLYPH_STROKE))
      svg.setAttribute('stroke-linecap', 'round')
      svg.setAttribute('stroke-linejoin', 'round')
      svg.style.display = 'block'
      // Pin the box in inline style: page stylesheets (svg { width: 100% }) would otherwise stretch
      // the glyph to the whole button and make it read as a blob at 28px.
      svg.style.width = GLYPH_SIZE + 'px'
      svg.style.height = GLYPH_SIZE + 'px'
      svg.style.flex = 'none'
      for (let index = 0; index < GLYPH_PATHS.length; index += 1) {
        const path = document.createElementNS(ns, 'path')
        path.setAttribute('d', GLYPH_PATHS[index])
        // 指针是最后一条：只有它需要按比例微调，括号跟着 viewBox 走。
        if (index === GLYPH_PATHS.length - 1 && GLYPH_POINTER_SCALE !== 1) {
          path.setAttribute('transform', `translate(12.6 11) scale(${GLYPH_POINTER_SCALE}) translate(-12.6 -11)`)
        }
        svg.appendChild(path)
      }
      return svg
    }

    /**
     * Mount the cursor icon inside the sidebar browser's address row.
     *
     * That row is already a flex line — [back][forward][reload][address field][open ↗] — so the
     * icon goes in as a real flex child right after the address field. The field is
     * `flex: auto; min-width: 0`, so it simply gives up 28px and the icon can never overlap the
     * nav buttons or the ↗, at any pane width. (Pinning it with `position: fixed` is what forces
     * overlap, and is why this used to reserve left padding on the row instead.)
     *
     * React owns the row and re-renders it (the sandbox button is conditional), which drops our
     * node, so a MutationObserver puts it back. Nothing here reads geometry.
     */
    function installPickButton() {
      const noop = () => {}
      if (typeof document === 'undefined' || !document.body) return noop
      if (typeof document.createElement !== 'function') return noop

      // One-time capability probe: a screenshot of a picked picture is only possible if this
      // renderer's <webview> exposes capturePage. Knowing it up front beats a silent no-op.
      if (!captureProbed) {
        captureProbed = true
        const probe = allBrowserFrames()[0]
        beacon('capture', { api: typeof (probe && probe.capturePage) })
      }
      // A hot reload can install this twice; two icons in one row would each own their own
      // armed flag, and clicking one would leave the other picking.
      const stale = document.querySelectorAll('[data-element-ref="toolbar"]')
      for (let i = 0; i < stale.length; i += 1) {
        if (stale[i].parentNode) stale[i].parentNode.removeChild(stale[i])
      }
      /**
       * 热更新会留下旧模块副本，它们的观察器仍按老规则把图标插进普通工具条（例如定时任务页的搜索框）。
       * 每拍把「父行里没有地址框」的图标摘掉，旧副本再插也会被立刻请走。
       */
      function detachStrayButtons() {
        if (typeof document.querySelectorAll !== 'function') return
        let buttons = null
        try {
          buttons = document.querySelectorAll('[data-element-ref="toolbar"]')
        } catch (error) {
          return
        }
        for (let i = 0; buttons && i < buttons.length; i += 1) {
          const node = buttons[i]
          const row = node && node.parentNode
          if (!row || node === button) continue
          let boxed = null
          if (typeof row.querySelector === 'function') {
            try {
              boxed = row.querySelector('[class*="addressBox"]')
            } catch (error) {
              boxed = null
            }
          }
          if (!boxed && typeof row.removeChild === 'function') row.removeChild(node)
        }
      }

      const staleNotes = document.querySelectorAll('[data-element-ref="toolbar-note"]')
      for (let i = 0; i < staleNotes.length; i += 1) {
        if (staleNotes[i].parentNode) staleNotes[i].parentNode.removeChild(staleNotes[i])
      }

      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('data-element-ref', 'toolbar')
      button.setAttribute('aria-label', '点选元素')
      button.title = '点选元素：只改这一处'
      Object.assign(button.style, {
        width: PICK_SIZE + 'px',
        height: PICK_SIZE + 'px',
        flex: 'none',
        padding: '0',
        margin: '0',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '0',
        borderRadius: 'var(--dsw-radius-sm, 6px)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary, #666)',
        cursor: 'pointer',
        transition: 'background 120ms ease, color 120ms ease, box-shadow 120ms ease',
      })
      button.appendChild(cursorGlyph())

      // Feedback stays a floating tooltip: it must not take a slot in the row.
      const note = document.createElement('span')
      note.setAttribute('data-element-ref', 'toolbar-note')
      Object.assign(note.style, {
        position: 'fixed',
        zIndex: '70',
        display: 'none',
        padding: '3px 8px',
        borderRadius: '6px',
        whiteSpace: 'nowrap',
        fontSize: '11px',
        lineHeight: '1.4',
        pointerEvents: 'none',
        background: 'var(--dsw-alias-bg-layer-1, #fff)',
        color: 'var(--dsw-alias-label-secondary, #666)',
        border: '.5px solid var(--dsw-alias-border-l3, rgba(0,0,0,.12))',
        boxShadow: '0 2px 8px rgba(0,0,0,.12)',
      })
      document.body.appendChild(note)

      let busy = false
      let flash = 0
      let armed = false

      /** Reflect picking state on the icon; the same flag decides whether a reload re-injects. */
      const setArmed = (on) => {
        armed = on
        SHARED.pickWanted = on === true
        button.setAttribute('aria-pressed', on ? 'true' : 'false')
        button.title = on ? '点选已开启，再点一次退出（页面里 Esc 也能退出）' : '点选元素：只改这一处'
        button.style.background = on ? '#1890ff' : 'transparent'
        button.style.color = on ? '#fff' : 'var(--dsw-alias-label-secondary, #666)'
        button.style.boxShadow = on ? '0 0 0 3px rgba(24,144,255,.18)' : 'none'
      }

      disarmAddressButton = () => setArmed(false)
      // A reload wipes the page's pins, so the round is over: grey the icon, forget the chips
      // that were never sent, and wait for the user to press the switch again.
      // That tab's page reloaded, so its pins are gone with it: grey the icon if it is the one on
      // screen, and drop the chips that were waiting for a page that no longer exists.
      closePickingOnReload = (reason, active) => {
        if (active === false) return
        forgetArmedFrames()
        setArmed(false)
        // Chips survive a reload; the read-only layer redraws their pins on the new page.
        scheduleRestore()
      }
      // Switching browser tabs keeps the switch on: the tab the user armed stays armed, and the
      // new one is brought along so the same gesture works there. A reload is different — that
      // closes the round through closeOnPageLoad.
      /**
       * The switch follows whichever tab is in front — each tab keeps its own answer.
       *
       * Switch away from an annotated tab: the icon goes grey (that tab is not the one being
       * looked at), but its picker and its pins stay alive in the background. Switch back and the
       * icon lights up again with every mark still there. Nothing here destroys anything.
       */
      const followTabs = () => {
        const frame = liveBrowserFrame()
        if (!frame) return
        if (SHARED.activeFrame === frame) return
        SHARED.activeFrame = frame
        scheduleRestore()
        const on = isTabArmed(frame)
        SHARED.pickWanted = on
        setArmedFrame(on ? frame : null)
        setArmed(on)
        if (!on) return
        beacon('arm', { path: 'tab-return' })
        // The script should still be there (the heartbeat keeps it alive); inject only if it is not.
        frame
          .executeJavaScript('!!(window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.useHost)')
          .then((there) => {
            if (!there) {
              const backSession = visibleSessionId()
              injectWithRetry(frame, API, 6, {
                mode: 'pick',
                rows: restorableRows(urlOfFrame(frame), backSession).map(pickerRow),
                session: backSession,
                nextOrder: nextOrderFor(backSession),
              }).catch(() => {})
            }
          })
          .catch(() => {})
      }

      button.addEventListener('mouseenter', () => {
        if (!armed) button.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14))'
      })
      button.addEventListener('mouseleave', () => {
        if (!armed) button.style.background = 'transparent'
      })

      /**
       * Find the address row: the toolbar that owns the URL input. CSS modules keep the trailing
       * `_toolbar` segment across builds (only the hash prefix changes), so match on it.
       */
      /**
       * A row counts only while it is on screen. The sidebar keeps one row per tab and hides
       * the inactive ones, so matching the first row in the DOM used to park the icon in a
       * hidden tab: the visible tab then looked like it had no button at all.
       */
      const shown = (el) => {
        if (!el || el.isConnected === false) return false
        const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null
        return !!rect && rect.width > 0 && rect.height > 0
      }

      const findRow = () => {
        if (typeof document.querySelectorAll !== 'function') return null
        let rows = null
        try {
          rows = document.querySelectorAll('[class*="toolbar"]')
        } catch (error) {
          return null
        }
        if (!rows) return null
        /**
         * 只有「浏览器地址行」才配拥有这个按钮。定时任务页之类的普通工具条也带
         * `_toolbar` 类名 + 一个搜索框，早先按「含 input 的最外层 toolbar」匹配，
         * 会把这些页面误认成地址行、把图标插到搜索框旁边。
         * 地址行的稳定特征是里面有个 `_addressBox` 包裹层（CSS Modules 只换前缀），
         * 兜底再看 input 自身类名是否含 `address`。
         */
        const isAddressRow = (row, input) => {
          if (!row) return false
          if (typeof row.querySelector === 'function') {
            try {
              if (row.querySelector('[class*="addressBox"]')) return true
            } catch (error) {
              /* ignore */
            }
          }
          const raw = input && (input.className || (input.getAttribute && input.getAttribute('class')))
          return typeof raw === 'string' && raw.indexOf('address') !== -1
        }

        let fallback = null
        for (let index = 0; index < rows.length; index += 1) {
          const row = rows[index]
          if (!row) continue
          const input = typeof row.querySelector === 'function' ? row.querySelector('input') : null
          if (!input) continue
          if (!isAddressRow(row, input)) continue
          if (shown(row) && shown(input)) return { row, input }
          if (!fallback) fallback = { row, input }
        }
        return fallback
      }

      /** Put the icon right after the field's wrapper, which is a direct child of the row. */
      const mount = () => {
        const found = findRow()
        if (!found) return false
        const { row, input } = found
        let box = input
        for (let depth = 0; depth < 8 && box.parentNode && box.parentNode !== row; depth += 1) {
          box = box.parentNode
        }
        if (box.parentNode !== row) return false
        const next = box.nextElementSibling !== undefined ? box.nextElementSibling : box.nextSibling
        const placed = button.parentNode === row && (next === button || button.previousSibling === box)
        if (!placed) row.insertBefore(button, next || null)
        return true
      }

      mount()

      /**
       * 运行态自证：把"到底看见了什么"发回 host（GET /element-ref/debug）。
       * 按钮不出现时不用再靠猜 —— 这里能分清是"没找到行"、"找到了但插不进去"，
       * 还是"插进去了却被 React 重排顶掉"；找不到行时还会带上候选类名。
       */
      const report = () => {
        const found = findRow()
        const candidates = []
        let totalRows = 0
        let visibleRows = 0
        if (typeof document.querySelectorAll === 'function') {
          let rows = null
          try { rows = document.querySelectorAll('[class*="toolbar"]') } catch (error) { rows = null }
          totalRows = rows ? rows.length : 0
          for (let index = 0; rows && index < rows.length && index < 6; index += 1) {
            const el = rows[index]
            if (!el) continue
            if (shown(el)) visibleRows += 1
            candidates.push({
              tag: String(el.tagName || '').toLowerCase(),
              cls: String(el.className || '').slice(0, 90),
              kids: el.children ? el.children.length : 0,
              shown: shown(el),
              hasInput: !!(el.querySelector && el.querySelector('input')),
            })
          }
        }
        const key = [!!found, found ? String(found.row.className || '') : '', button.parentNode !== null, totalRows, visibleRows].join('|')
        if (key === lastReport) return
        lastReport = key
        beacon('row', {
          found: !!found,
          rowClass: found ? String(found.row.className || '').slice(0, 90) : null,
          mounted: button.parentNode !== null,
          rows: totalRows,
          visibleRows,
          candidates,
        })
      }
      let lastReport = ''
      report()

      let pending = 0
      let lastSweep = 0
      const schedule = () => {
        if (pending) return
        pending = setTimeout(() => {
          pending = 0
          detachStrayButtons()
          mount()
          report()
          // Keep the Enter shortcut working on pickers installed by an older build, even before
          // the user starts a new picking round.
          const frame = bridgeFrame || liveBrowserFrame()
          if (frame) ensureEnterShim(frame)
          followTabs()
          keepArmedTabsAlive()
          healBridge()
          // Redraw the pins of chips that are still waiting (callback after reload, SPA navigation,
          // a freshly shown tab, or rows that changed on the host).
          scheduleRestore()
          if (Date.now() - lastBorderProbe > 3000) {
            lastBorderProbe = Date.now()
            probeBorders().catch(() => {})
          }
          // A tab that shows up later can arrive still armed from an older session. Nothing in
          // this round asked for picking, so take it down — at most every few seconds.
          if (!pickWantedNow() && Date.now() - lastSweep > 4000) {
            lastSweep = Date.now()
            sweepStalePickers().catch(() => {})
          }
        }, 50)
      }

      let lastBorderProbe = 0
      let observer = null
      if (typeof MutationObserver === 'function') {
        try {
          observer = new MutationObserver(schedule)
          observer.observe(document.body, { childList: true, subtree: true })
        } catch (error) {
          observer = null
        }
      }
      // Cheap safety net: the pane can be re-created without a mutation we subscribe to.
      const timer = setInterval(schedule, 1000)

      const say = (text) => {
        note.textContent = text
        try {
          const box = button.getBoundingClientRect()
          note.style.left = Math.round(box.left) + 'px'
          note.style.top = Math.round(box.bottom + 6) + 'px'
        } catch (error) { /* keep the last position */ }
        note.style.display = 'inline-block'
        clearTimeout(flash)
        flash = setTimeout(() => { note.style.display = 'none' }, 2800)
      }

      /**
       * Bring one annotation back into view: make sure the browser pane is there, scroll the
       * element to the middle of the page and flash an outline around it for a moment.
       * Deliberately no picker — locating an old chip is navigation, not a new round.
       */
      const revealItem = async (input) => {
        const asked = (input && typeof input === 'object') ? input : { ref: input }
        const ref = String(asked.ref || '').split('~').pop()
        if (!ref) return false
        let item = (store.items || []).find((row) => row && row.ref === ref)
        if (!item) {
          try { await store.refresh() } catch (error) { /* keep the old list */ }
          item = (store.items || []).find((row) => row && row.ref === ref)
        }
        if (!item) {
          beacon('reveal', { ref, why: 'missing' })
          say('这条标注已经不在了')
          return false
        }
        if (!item.selector) {
          // Regions and whole pages have no single element to scroll to; say that instead of
          // pretending the page moved on.
          beacon('reveal', { ref, why: 'no-selector', scope: item.scope || 'element' })
          say(item.scope === 'page' ? '整页批注没有具体元素可定位' : '区域标注没有单个元素可定位')
          return false
        }
        let frame = liveBrowserFrame()
        if (!frame) {
          openBrowserTab(item.page || '')
          frame = await waitForFrame(8000)
        }
        if (!frame) {
          say(browserTabOpen() ? '网页面板不支持定位，请用桌面版' : '先打开右栏浏览器再定位')
          return false
        }
        beacon('reveal', { ref, scope: item.scope || 'element', hasSelector: !!item.selector })
        try {
          const outcome = await frame.executeJavaScript(
            REVEAL_SCRIPT + '(' + JSON.stringify({ selector: String(item.selector || '') }) + ')',
          )
          if (outcome === 'ok') {
            say('已在页面中定位')
            return true
          }
          say('页面上找不到这个元素了')
        } catch (error) {
          say('定位失败：' + ((error && error.message) || '页面还没准备好'))
          beacon('reveal', { ok: false, why: String((error && error.message) || error) })
        }
        return false
      }
      SHARED.reveal = revealItem

      /**
       * Turn picking off everywhere.
       *
       * The old toggle asked one frame "are you armed?" and, when the answer was no, injected a
       * picker — so pressing the button to stop could start a round on another tab instead. The
       * button is the switch now: turning off disarms every frame and never injects anything.
       * Each frame's outcome is reported, because a silently rejected executeJavaScript is
       * exactly how the page kept picking while the icon said it was off.
       */
      const disarmPicker = async (tell, onlyFrame) => {
        setArmed(false)
        stopBridge()
        const frames = onlyFrame ? [onlyFrame] : allBrowserFrames()
        if (!onlyFrame) forgetArmedFrames()
        const results = []
        for (const frame of frames) {
          setTabArmed(frame, false)
          // The user is putting picking down here: make sure no read-only pin layer is drawn back
          // afterwards. The chips are untouched and come back when picking is opened again.
          restoreDismissed.add(frame)
          restoreLayers.delete(frame)
          let outcome = 'absent'
          try {
            const answer = await frame.executeJavaScript(
              'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
              + ' ? (window.__DSH_ELEMENT_REF__.destroy(), "destroyed") : "absent"',
            )
            outcome = String(answer)
            // Destroy is best effort inside the page: confirm rather than assume. A handle that
            // is no longer installed is harmless, so ask about the running state, not existence.
            const left = await frame.executeJavaScript(ARMED_PROBE)
            if (left === true || left === 'true') outcome = 'survived'
          } catch (error) {
            outcome = 'error:' + String((error && error.message) || error).slice(0, 60)
          }
          results.push(outcome)
        }
        beacon('disarm', { frames: results.length, results })
        if (tell) say('已退出点选')
        if (!onlyFrame || onlyFrame === (SHARED.activeFrame || null)) SHARED.pickWanted = false
        return results.every((row) => row === 'absent' || row === 'destroyed')
      }
      const disarmPublic = (tell, onlyFrame) => disarmPicker(tell, onlyFrame)
      SHARED.disarm = disarmPublic

      /** Does *this* page still run a picker? Used by the switch: other tabs are not its business. */
      const frameArmed = async (frame) => {
        if (!frame) return false
        try {
          const value = await frame.executeJavaScript(ARMED_PROBE)
          return value === true || value === 'true'
        } catch (error) {
          return false /* the guest may be navigating */
        }
      }

      /**
       * Is any sidebar page still *running* a picker, whatever our own flag believes?
       * A handle left by a failed shutdown proves nothing, so ask the frame whether picking is
       * live; older pickers have no such field and count as live (see ARMED_PROBE).
       */
      const anyFrameArmed = async () => {
        const frames = allBrowserFrames()
        for (const frame of frames) {
          try {
            const value = await frame.executeJavaScript(ARMED_PROBE)
            if (value === true || value === 'true') return true
          } catch (error) {
            /* the guest may be navigating */
          }
        }
        return false
      }

      const arm = async () => {
        if (busy) return
        busy = true
        button.style.opacity = '0.5'
        try {
          // The switch belongs to the tab in front of the user, so a press means "toggle the thing
          // I am looking at". Turning it off only stops adding pins: the chips and every pin
          // already placed stay, and the page falls back to its read-only pin layer.
          const here = liveBrowserFrame()
          if (here && isTabArmed(here)) {
            beacon('arm', { path: 'stop-by-flag' })
            await disarmPicker(true, here)
            return
          }
          // Our own note can be missing (hot update, restored session) while *this* page is still
          // picking. Pressing then means "stop", not "start a second one". Other tabs are none of
          // its business: a tab left armed in the background keeps its round.
          if (await frameArmed(here)) {
            beacon('arm', { path: 'stop-by-page' })
            await disarmPicker(true, here || undefined)
            return
          }
          let frame = here
          if (!frame) {
            openBrowserTab(savedUrl())
            frame = await waitForFrame(10000)
          }
          if (!frame) {
            // Desktop drives a <webview>; the web GUI's <iframe> cannot be scripted from here.
            // Say which one it is, so the web build does not look like the pane failed to open.
            beacon('arm', { path: 'no-frame', webFrame: hasBrowserFrame() })
            say(hasBrowserFrame() ? '网页面板不支持拾取，请用桌面版' : '先打开右栏浏览器')
            return
          }
          beacon('arm', { path: 'inject' })
          // Chips picked before this round (another tab, a reload, a reopened app) come back with
          // the picker and keep their numbers; new picks continue from the batch's next number.
          let frameUrl = urlOfFrame(frame)
          if (!frameUrl) {
            try { frameUrl = String(await frame.executeJavaScript('String(location.href)') || '') } catch (error) { frameUrl = '' }
          }
          const activeSession = visibleSessionId()
          const boot = {
            mode: 'pick',
            rows: restorableRows(frameUrl, activeSession).map(pickerRow),
            session: activeSession,
            nextOrder: nextOrderFor(activeSession),
          }
          const result = await injectWithRetry(frame, API, 6, boot)
          setTabArmed(frame, true)
          SHARED.activeFrame = frame
          setArmedFrame(frame)
          SHARED.pickWanted = true
          setArmed(true)
          say(result && result.stale ? '已开启（重启应用后可写要求）' : '在页面里点元素')
        } catch (error) {
          say('注入失败：' + (error && error.message ? error.message : '未知'))
        } finally {
          busy = false
          button.style.opacity = '1'
        }
      }

      button.addEventListener('click', (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        arm()
      })

      // The browser tab's context menu (see installTabMenu) starts the same round as the icon.
      SHARED.arm = arm

      // Esc in the page closes the picker without telling us; this keeps the icon honest.
      // It asks every tab, not just the one we happen to look at: a single wrong probe used to
      // grey the icon while the page kept picking.
      const syncTimer = setInterval(async () => {
        if (!armed || busy) return
        if (!(await anyFrameArmed())) {
          setArmed(false)
          // Esc inside the page closes the picker without going through the toolbar. Like the
          // switch, it must leave no numbers behind; the next restore pass records that choice.
        }
      }, 2000)

      return () => {
        observer && observer.disconnect()
        clearInterval(timer)
        clearInterval(syncTimer)
        clearTimeout(flash)
        clearTimeout(pending)
        if (button.parentNode) button.parentNode.removeChild(button)
        if (note.parentNode) note.parentNode.removeChild(note)
        if (SHARED.reveal === revealItem) delete SHARED.reveal
        if (SHARED.arm === arm) delete SHARED.arm
        if (SHARED.disarm === disarmPublic) delete SHARED.disarm
      }
    }

    /**
     * The browser tab's own context menu is the most native place to start a round, but it is
     * drawn with CSS modules: no stable class name to borrow. Copy the class of a sibling item
     * while the menu is open so our entry looks identical in every theme; fall back to inline
     * styles when DSH changes its menu markup.
     */
    function nativeMenuItemClass() {
      try {
        const items = document.querySelectorAll('[role="menuitem"]')
        for (const item of items) {
          if (item.getAttribute('data-element-ref') === 'tab-menu') continue
          const name = String(item.className || '').trim()
          if (name) return name
        }
      } catch (error) { /* fall back below */ }
      return ''
    }

    function TabMenuPick(props) {
      const tab = (props && props.tab) || {}
      if (tab.kind !== 'browser') return null
      const className = nativeMenuItemClass()
      // Same tokens and paddings as the kit's own item (dockkit.module.css `.menuItem`), so the
      // entry reads as part of the menu even when no sibling class could be borrowed.
      const itemStyle = {
        padding: '4px 7px',
        color: 'var(--dsw-alias-label-primary, inherit)',
        fontSize: 'calc(var(--dsh-content-font-size-secondary, 13px) - 1px)',
        textAlign: 'left',
        background: 'transparent',
        border: 'none',
        borderRadius: 'var(--dsw-radius-md, 6px)',
        cursor: 'pointer',
        width: '100%',
        whiteSpace: 'nowrap',
      }
      // With a borrowed native class the stylesheet owns hover; otherwise paint it on the node
      // itself (mutating the style object after render would never reach the DOM).
      const hover = (on) => (event) => {
        if (className) return
        try {
          const node = event && event.currentTarget
          if (node && node.style) {
            node.style.background = on ? 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' : 'transparent'
          }
        } catch (error) { /* nothing to repaint */ }
      }
      return h('button', {
        type: 'button',
        role: 'menuitem',
        'data-element-ref': 'tab-menu',
        className: className || undefined,
        style: className ? { width: '100%' } : itemStyle,
        onMouseEnter: hover(true),
        onMouseLeave: hover(false),
        onClick: (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
          try {
            if (props && typeof props.dismiss === 'function') props.dismiss()
          } catch (error) { /* menu already gone */ }
          try {
            if (typeof SHARED.arm === 'function') SHARED.arm()
          } catch (error) {
            beacon('tab-menu-arm', { ok: false, why: String((error && error.message) || error) })
          }
        },
      }, '拾取元素')
    }

    /**
     * DSH 0.3 把右键菜单换成了动作通道（ctx.contextMenus）：动作行由 DSH 自己绘制，键盘导航、
     * 主题、分隔线都是原生的。动作通道可用时优先走它；老版本没有这个服务（或形状不认识）时，
     * 退回组件插槽，两条路都保证「拾取元素」出现在浏览器标签的右键菜单里。
     */
    function installTabMenu(ctx) {
      const cleanups = []
      let native = null
      try {
        native = typeof ctx.get === 'function' ? ctx.get('contextMenus') : null
      } catch (error) { native = null }
      // `registeredKinds` is a reactive snapshot in 0.3, not an array, so probe the registration
      // itself instead: any target listed after the fact simply never asks for this provider.
      if (native && typeof native.register === 'function') {
        try {
          cleanups.push(native.register({
            id: ID + ':tab-pick',
            target: 'tab',
            order: 30,
            resolve: (entry) => {
              try {
                if (!entry || !entry.tab || entry.tab.kind !== 'browser') return []
                return [{
                  id: ID + ':pick',
                  label: '拾取元素',
                  separatorBefore: true,
                  run: () => {
                    try {
                      if (typeof SHARED.arm === 'function') SHARED.arm()
                    } catch (error) {
                      beacon('tab-menu-arm', { ok: false, why: String((error && error.message) || error) })
                    }
                  },
                }]
              } catch (error) {
                beacon('tab-menu', { ok: false, via: 'action', why: String((error && error.message) || error) })
                return []
              }
            },
          }))
          beacon('tab-menu', { ok: true, via: 'action' })
          return () => { for (const dispose of cleanups) { try { dispose() } catch (error) { /* already gone */ } } }
        } catch (error) {
          beacon('tab-menu', { ok: false, via: 'action', why: String((error && error.message) || error) })
        }
      }
      // Older DSH (or a refused action channel): draw the row ourselves in the legacy content slot.
      try {
        const dispose = ctx.slots.inject('sidebar.right.tab.menu.item', () => ctx.slots.register({
          name: 'sidebar.right.tab.menu.item',
          id: ID + ':tab-menu',
          order: 40,
        }, TabMenuPick))
        cleanups.push(dispose)
        beacon('tab-menu', { ok: true, via: 'slot' })
      } catch (error) {
        beacon('tab-menu', { ok: false, why: String((error && error.message) || error) })
      }
      return () => { for (const dispose of cleanups) { try { dispose() } catch (error) { /* already gone */ } } }
    }

    let applied = null

    return {
      inject: ['slots', 'sidebarRight', 'uiConversation'],
      /**
       * Prompt assembly is the part a bug report can point at without any UI around it, so the
       * smoke test builds messages straight from here instead of driving the (stateful) docks.
       */
      __test: {
        buildPrompt, buildFinalPrompt, readDraftText, cardMarkup, draftMarkers, orphanMarkersIn, shortSource, quoteTextFor, inspectScript, runJobInFrame, chipTipText, detectSpanOf, chipOccurrenceOf, areaSessionId, visibleOwner, resolveChipFace, inputs, loose,
        // Pins that come back on their own + the multi-page round, exercised by smoke-client.
        store, pageKeyOf, urlOfFrame, pickerRow, restorableRows, nextOrderFor, restoreLayers, restoreDismissed, restoreLayersPass, ensureRestoreLayers, visibleSessionId, frameForJob, announceOrder, draftNumberReady,
        renumberCommands, announceRenumber, announceNext, postQueued, reconcileChipNumbers, occurrenceIsFor,
        drainOutbox, handleToolbarAction, sendRoundFromToolbar, cancelRound, syncDraft, toolbarState, SHARED_ROOT, sleep,
      },
      apply(ctx) {
        try {
        if (ctx === applied) return
        applied = ctx
        // A page keeps whatever picker was injected into it long after this module reloads, and the
        // switch starts at "off" every time. A round this session asked for is adopted when the page
        // still has it armed; anything nobody asked for is swept once.
        setTimeout(() => { reconcilePickers().catch(() => {}) }, 800)

        openBrowserTab = (address) => {
          // 0.3 moved the page parameters to the top-level options (`openTab(kind, { params })`);
          // the `destination: 'sidebar'` form is still accepted by 0.2.x, so try the new shape
          // first and fall back to the old one instead of guessing the running version.
          const attempts = address
            ? [{ params: { url: address } }, { destination: 'sidebar', params: { url: address } }]
            : [{}, { destination: 'sidebar' }]
          for (const options of attempts) {
            try {
              ctx.sidebarRight.openTab('browser', options)
              return
            } catch (error) {
              console.warn('[element-ref] cannot open the sidebar browser', error)
            }
          }
        }

        // Composer: the seat only captures the insert face; the chips are mounted in the card.
        // The extra `inject` hands the seat its session-scope chip verb (the app resolves the
        // same way for its own queue dock: scope ctx → conversation.input.for(actx)).
        ctx.effect(() => ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: ID,
          order: 40,
          inject: (sessionId) => {
            const chipFace = resolveChipFace(ctx, sessionId)
            if (!chipFace) return {}
            if (sessionId) chipFaces.set(sessionId, chipFace)
            else looseChipFace = chipFace
            return { chipFace }
          },
        }, InputBridge)), 'element-ref: composer bridge')

        // The hero composer of a brand-new task never draws the dock above: `InputBar` renders it
        // only for `variant === 'composer'`. `conversation.hero.options` does draw there, and it is
        // session-scoped too, so the same bridge rides along and answers with a chip verb before
        // the first message is sent. A build without that slot must not take the plugin down.
        ctx.effect(() => {
          try {
            return ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
              name: 'conversation.hero.options',
              id: ID + ':hero',
              order: 40,
              inject: (sessionId) => {
                const chipFace = resolveChipFace(ctx, sessionId)
                if (!chipFace) return { sessionId: sessionId || '' }
                if (sessionId) chipFaces.set(sessionId, chipFace)
                return { chipFace, sessionId: sessionId || '' }
              },
            }, InputBridge))
          } catch (error) {
            beacon('hero-bridge', { ok: false, why: String((error && error.message) || error) })
            return undefined
          }
        }, 'element-ref: hero bridge')

        // Submit side: the registered codec is what turns each chip back into its wire marker.
        ctx.effect(() => installReferenceSource(ctx), 'element-ref: reference source')

        // Transcript: our wire markers become real blocks, so a card and the sentence below it sit
        // on separate lines inside one message (a markdown quote cannot do that).
        ctx.effect(() => {
          const conversation = ctx.uiConversation
          if (!conversation || !conversation.userText || typeof conversation.userText.register !== 'function') return
          return conversation.userText.register(CARD_RULE)
        }, 'element-ref: transcript rule')

        ctx.effect(() => ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'element-ref',
          priority: 120,
        }, ElementRefCard)), 'element-ref: transcript card')

        ctx.effect(() => installPickButton(), 'element-ref: toolbar pick')
        // The browser tab's context menu starts a round without hunting for the address-row icon.
        ctx.effect(() => installTabMenu(ctx), 'element-ref: browser tab menu')

        // Session bookkeeping only: the app draws the pick itself, inside the draft.
        ctx.effect(() => installSessionSync(), 'element-ref: session bookkeeping')
        ctx.effect(() => installDraftSync(), 'element-ref: draft sync')
        // Native chips say what they point at; hovering one adds the note behind it.
        ctx.effect(() => installChipTips(), 'element-ref: chip tooltips')
        ctx.effect(() => installChipClick(), 'element-ref: chip click')
        ctx.effect(() => installChipKill(), 'element-ref: chip kill')
        // The model's page reads (element_ref_resolve / element_ref_verify) are answered from here.
        ctx.effect(() => installJobPoller(), 'element-ref: job poller')

        beacon('apply', { seats: true })
        } catch (error) {
          // An apply that throws is reported as "entry did not activate", which makes DSH refuse to
          // start. Our panel is optional: log the real stack once, then stay inert for this session.
          console.error('[dsh-element-ref] apply failed', (error && error.stack) || error)
          showBootError(String((error && error.message) || error))
        }
      },
    }
    } catch (error) {
      // A factory that throws fails the same boot check. Hand the loader an inert plugin instead, so
      // a platform-side change (react not resolvable yet, a renamed service) cannot brick the app.
      console.error('[dsh-element-ref] factory failed', (error && error.stack) || error)
      showBootError(String((error && error.message) || error))
      return {
        name: 'dsh-element-ref',
        apply() {
          console.warn('[dsh-element-ref] inactive after a factory failure; see the console error above')
        },
      }
    }
  },
})
  window.__DSH_ELEMENT_REF_LOADED__ = true
} catch (error) {
  const text = String((error && error.message) || error)
  // "duplicate factory registration" means this page already registered us; the loader keeps the
  // first factory, so the replay is a no-op rather than a failure.
  if (!/duplicate factory registration/i.test(text)) showBootError(text)
}
