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
  }
}
try {
  window.__ModuleLoader__.load({
  id: 'dsh-element-ref',
  factory(require) {
    try {
    const React = require('react')
    const h = React.createElement
    const { useEffect } = React
    const ID = 'dsh-element-ref'
    const API = '/element-ref'
    const SHARED_ROOT = (() => {
      const scope = typeof window !== 'undefined' ? window : globalThis
      const key = '__DSH_ELEMENT_REF_SHARED__'
      if (!scope[key]) scope[key] = { pickWanted: false }
      return scope[key]
    })()
    if (!(SHARED_ROOT.inputs instanceof Map)) SHARED_ROOT.inputs = new Map()
    const inputs = SHARED_ROOT.inputs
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
    const store = {
      items: [],
      loaded: false,
      endpoint: API,
      orders: {},
      openBatches: {},
      subs: new Set(),
      timer: null,
      notify() {
        for (const sub of Array.from(this.subs)) {
          try { sub() } catch (error) {   }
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
        } catch (error) {   }
      },
      subscribe(fn) {
        this.subs.add(fn)
        if (!this.timer) {
          this.refresh()
          this.timer = setInterval(() => { this.refresh() }, 1200)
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
    let spentRefs = new Set()
    let legacySession = ''
    function ownsSession(item, sessionId) {
      const owner = item && typeof item.session === 'string' ? item.session : ''
      const me = sessionId || ''
      if (owner === '') {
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
    const VERSION = '0.18.1'
    const diag = { dock: 'no', seat: 'no', spot: 'no', script: '?', error: '' }
    const beacons = new Set()
    function beacon(stage, payload) {
      try {
        const body = { stage, version: VERSION, ...payload }
        const key = stage + ':' + JSON.stringify(payload)
        if (stage !== 'apply' && beacons.has(key)) return
        beacons.add(key)
        fetch(API + '/debug', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }).catch(() => {})
      } catch (error) {   }
    }
    const byOrderly = (a, b) => Number(a.order || 1e9) - Number(b.order || 1e9)
    async function cancelRound(sessionId) {
      const owner = typeof sessionId === 'string' && sessionId ? sessionId : visibleSessionId()
      const doomed = visibleItems(owner).map((item) => item.ref)
      for (const ref of doomed) writtenRefs.add(ref)
      let ok = true
      try { await postJson('/clear', { session: owner }) } catch (error) { ok = false }
      stripAllMarkers()
      await store.refresh()
      for (const ref of doomed) {
        if (removeOrphanChip(ref, owner)) {
          writtenRefs.delete(ref)
          writeAttempts.delete(ref)
        }
      }
      const page = await clearPageMarks()
      scheduleRestore()
      beacon('cancel', { ok, page })
      return ok
    }
    async function discardItem(item) {
      if (!item || !item.ref) return false
      const ref = item.ref
      spentRefs.add(ref)
      store.notify()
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
      const nextOrder = Number(data && data.nextOrder) || 0
      const session = String((data && data.session) || visibleSessionId() || '')
      announceRenumber(data)
      await postJson('/command', { type: 'delete', ref, selector: item.selector || '', text: '', nextOrder, session }).catch(() => {})
      await store.refresh()
      beacon('discard', { ok, ref })
      return ok
    }
    async function finishRound(items) {
      const refs = (items || []).map((item) => item.ref)
      spentRefs = new Set(refs)
      for (const ref of refs) withdrawnRefs.add(ref)
      for (const ref of refs) chipGrace.delete(ref)
      store.notify()
      const page = await clearPageMarks()
      await postJson('/consume', { refs }).catch(() => {})
      await store.refresh()
      scheduleRestore()
      beacon('round-done', { page, kept: refs.length })
      return true
    }
    let clearingRound = false
    async function clearPageMarks() {
      clearingRound = true
      disarmAddressButton()
      stopBridge()
      try {
      const frames = allBrowserFrames()
      if (bridgeFrame && frames.indexOf(bridgeFrame) < 0) frames.push(bridgeFrame)
      if (!frames.length) return 'no-frame'
      let cleared = 0
      let stale = null
      for (const frame of frames) {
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
          continue
        }
        if (Number(answer) >= 0) {
          await frame.executeJavaScript('window.__DSH_ELEMENT_REF__.destroy(); true').catch(() => {})
          cleared += 1
        } else if (answer === 'stale' && !stale) {
          stale = frame
        }
      }
      if (cleared) return 'cleared'
      if (!stale) return 'absent'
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
    function actionsFor(key) {
      if (key && inputs.has(key)) return inputs.get(key)
      if (key === 'new-task' && loose.actions) return loose.actions
      const known = Array.from(inputs.values())
      if (known.length) return known[known.length - 1]
      return loose.actions || undefined
    }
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
    function readDraftText() {
      const el = composerEditable(onScreenCard())
      if (!el) return ''
      const raw = el.tagName === 'TEXTAREA' ? String(el.value || '') : String(el.innerText || el.textContent || '')
      return raw.replace(/\u200b/g, '').replace(/\u00a0/g, ' ').trim()
    }
    function buildFinalPrompt(items, typed) {
      const list = Array.isArray(items) ? items : [items]
      if (list.length === 0) return ''
      const base = buildPrompt(list, false)
      const extra = String(typed || '').trim()
      return extra ? base + '\n' + extra + '\n' : base
    }
    function shortAdjustLabel(label) {
      const text = String(label || '').trim()
      if (text === '文本颜色') return '颜色'
      if (text === '文本') return text
      return text.replace(/^文本/, '')
    }
    function adjustSummary(item) {
      const rows = []
      for (const [label, value] of Object.entries(item.adjustments || {})) {
        if (value === undefined || value === null) continue
        rows.push(shortAdjustLabel(label) + '：' + (value === '' ? '清空' : value))
      }
      return rows
    }
    function shortSource(item) {
      const hint = String(item.source || '')
      if (!hint) return ''
      let found = hint.match(/\b(?:react|vue|svelte)\s+(\S+)/)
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
    const CARD_SPLIT = ' → '
    function cardMarkup(item, many, index) {
      const order = item.order || index + 1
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
    function ElementRefCard(props) {
      const data = (props && props.node && props.node.data) || {}
      if (data.br) return h('div', { style: { display: 'block', height: 0, margin: 0, padding: 0, fontSize: 0, lineHeight: 0 } })
      const label = typeof data.label === 'string' ? data.label : ''
      const parts = label.split(CARD_SPLIT)
      const head = parts.shift() || ''
      const ask = parts.join(CARD_SPLIT)
      const prefix = head.match(/^【第 (\d+) 处】/)
      const refId = typeof data.ref === 'string' ? data.ref : ''
      const wireCut = refId.indexOf('~')
      const wireOrder = wireCut < 0 ? refId : refId.slice(0, wireCut)
      const order = prefix ? prefix[1] : (/^\d+$/.test(wireOrder) ? wireOrder : '')
      const rest = prefix ? head.slice(prefix[0].length) : head
      const tag = (rest.match(/<[^>\s]+>/) || [''])[0]
      const shortAsk = (ask || head).replace(/标注：|我的要求：/g, '')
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
    function primarySessionId() {
      const ids = Array.from(inputs.keys())
      return ids.length ? ids[ids.length - 1] : undefined
    }
    const WIRE_RE = /@\[([^\]\n]*)\]\(dsh-element:([^)\s]+)\)/gu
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
    function editableWithCaret() {
      const el = composerEditable(onScreenCard())
      if (!el || typeof document === 'undefined') return null
      try { if (typeof el.focus === 'function') el.focus({ preventScroll: true }) } catch {   }
      try {
        if (document.activeElement !== el) {
          const selection = typeof window !== 'undefined' ? window.getSelection() : null
          if (selection && typeof document.createRange === 'function') {
            const range = document.createRange()
            range.selectNodeContents(el)
            range.collapse(false)
            selection.removeAllRanges()
            selection.addRange(range)
          }
        }
      } catch {   }
      return el
    }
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
    function writeDraftText(text) {
      const actions = actionsFor(visibleSessionId())
      if (actions && typeof actions.setDraft === 'function') {
        try { actions.setDraft(text); return true } catch {   }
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
      } catch {   }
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
      beacon('marker-splice', { ok: false, why: 'fallback', left: rest.length })
      return writeDraftText(withoutMarkers(left, rest))
    }
    const writtenRefs = new Set()
    const withdrawnRefs = new Set()
    const sentRefs = new Set()
    const writeAttempts = new Map()
    const orphanMarkerSeen = new Map()
    const pendingChipChecks = []
    const confirmingShots = new Set()
    const toolbarState = { present: new Set(), sending: false }
    let lastPresent = new Set()
    let lastSessionKey = ''
    let lastText = ''
    let composerEmptyAt = 0
    function chipRef(item) {
      return String(item.order || '') + '~' + String(item.ref || '')
    }
    function chipLabel(item) {
      return '<' + String(item.tag || 'div') + '> ' + String(item.order || '')
    }
    function chipTipText(item) {
      return String(item.requirement || item.comment || '').replace(/\s+/g, ' ').trim()
    }
    function wireForRef(ref) {
      const parts = wireParts(ref)
      const row = parts && parts.ref
        ? store.items.find((item) => String(item.ref) === String(parts.ref))
        : undefined
      if (row) return cardMarkup(row, false, 0)
      return '@[' + '元素' + '](dsh-element:' + String(ref) + ')'
    }
    const chipFaces = new Map()
    let looseChipFace = null
    function resolveChipFace(ctx, sessionId) {
      try {
        const root = ctx || applied
        const sessions = root && typeof root.get === 'function' ? root.get('sessions') : undefined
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
              return false
            }
          },
          capture: () => {
            try {
              const face = input.actions
              return face && typeof face.captureInsertion === 'function' ? face.captureInsertion() : undefined
            } catch {
              return undefined
            }
          },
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
    function chipFaceFor(sessionId) {
      const key = sessionId || visibleSessionId()
      const cached = (key && chipFaces.get(key)) || (key === 'new-task' && looseChipFace) || (!key && looseChipFace)
      if (cached) return cached
      const fresh = resolveChipFace(applied, key && key !== 'new-task' ? key : undefined)
      if (fresh) {
        if (key && key !== 'new-task') chipFaces.set(key, fresh)
        else looseChipFace = fresh
        beacon('chip-face', { ok: true, why: 'resolved', late: true })
      }
      return fresh
    }
    function draftUnitWalk(editable, stop) {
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
    function draftLengthIn(editable) {
      try {
        return draftUnitWalk(editable, null)
      } catch {
        return -1
      }
    }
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
      }
      return labels
    }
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
      try { face.focus() } catch {   }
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
      pendingChipChecks.push({ ref, label: reference.label, until: Date.now() + 1200 })
      beacon('chip-insert', { ok: true, ref })
      return true
    }
    function insertMarker(item) {
      if (!insertAtCaret(cardMarkup(item, false, 0))) return false
      beacon('draft-insert', { ok: true, ref: item.ref, order: item.order })
      return true
    }
    const CHIP_GRACE_MS = 2000
    const chipGrace = new Map()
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
    function pickedAtOf(item) {
      if (!item || typeof item !== 'object') return 0
      for (const field of [item.pickedAt, item.receivedAt, item.at]) {
        const at = typeof field === 'string' ? Date.parse(field) : 0
        if (Number.isFinite(at) && at > 0) return at
      }
      return 0
    }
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
        const labels = chipLabelsOnScreen()
        let occurrences = chipOccurrencesOnScreen(key)
        if (occurrences && occurrences.length === 0 && labels.length > 0) occurrences = null
        if (occurrences && occurrences.length) {
          for (const occ of occurrences) {
            for (const item of items) if (occurrenceIsFor(occ, item)) { present.add(item.ref); break }
          }
          reconcileChipNumbers(items)
        } else {
          for (const label of labels) {
            for (const item of items) if (chipLabel(item) === label) present.add(item.ref)
          }
        }
        toolbarState.present = new Set(present)
        const text = readDraftText()
        const byRef = new Map(items.map((item) => [item.ref, item]))
        for (const item of items) {
          if (item.shown !== false || !present.has(item.ref) || !item.draftId) continue
          void confirmDraftShown(item)
        }
        for (const ref of [...writtenRefs]) {
          if (byRef.has(ref)) continue
          if (spentRefs.has(ref) || withdrawnRefs.has(ref)) { writtenRefs.delete(ref); continue }
          removeOrphanChip(ref)
        }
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
        for (const item of items) {
          if ((spentRefs.has(item.ref) || withdrawnRefs.has(item.ref)) && present.has(item.ref)) stripMarker(item)
        }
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
          if (placed === 'wait') continue
          writeAttempts.set(item.ref, tries + 1)
          if (placed) {
            writtenRefs.add(item.ref)
            if (provisional) placedProvisional = true
          }
        }
        lastPresent = present
        if (text === '' && lastText !== '' && present.size === 0) {
          composerEmptyAt = Date.now()
          if (live.length) void finishRound(live)
        }
        lastText = text
        const outgoing = items.filter((item) => item.send && !sentRefs.has(item.ref))
        if (outgoing.length) {
          for (const item of outgoing) sentRefs.add(item.ref)
          scheduleAutoSend(outgoing)
        }
      } catch (error) {
        beacon('draft-sync', { ok: false, why: String((error && error.message) || error) })
      }
    }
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
    function chipOccurrenceOf(occurrences, ref) {
      const suffix = '~' + String(ref || '')
      return (occurrences || []).find((row) => (
        row && row.source === 'element' && String(row.ref || '').endsWith(suffix)
      ))
    }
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
    function occurrenceIsFor(occ, item) {
      if (!occ || !item || occ.source !== 'element') return false
      const ref = String(item.ref || '')
      const raw = String(occ.ref || '')
      return raw === ref || raw.endsWith('~' + ref)
    }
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
    function removeOrphanChip(ref, sessionId) {
      try {
        const face = chipFaceFor(sessionId || visibleSessionId())
        const snapshot = face && face.snapshot ? face.snapshot() : undefined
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
        return false
      }
    }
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
    function promptBlock(item, many, index) {
      const lines = []
      if (many) lines.push('【第 ' + (item.order || index + 1) + ' 处】')
      lines.push('页面：' + (item.page || ''))
      if (item.pageTitle) lines.push('页面标题：' + item.pageTitle)
      if (item.scope === 'page') {
        lines.push('元素：<page> 整页')
        if (item.viewport) lines.push('视口：' + item.viewport.width + '×' + item.viewport.height)
      } else if (item.scope === 'region') {
        const box = item.rect || {}
        lines.push('元素：<region> ' + Math.round(box.width || 0) + '×' + Math.round(box.height || 0) +
          ' 区域（页面 ' + Math.round(box.left || 0) + ',' + Math.round(box.top || 0) + ' - ' +
          Math.round(box.right || 0) + ',' + Math.round(box.bottom || 0) + '）')
        if (item.text) lines.push('区域内容：' + item.text)
        if (item.ancestors) lines.push('外层结构：' + item.ancestors)
      } else {
        lines.push('元素选择器：' + (item.selector || ''))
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
          lines.push('  · ' + label + '：' + (value === '' ? '清空' : value))
        })
      }
      const requirement = item.requirement || item.comment || ''
      if (requirement.trim()) lines.push('我的要求：' + requirement)
      else if (adjustments.length === 0) {
        const noun = item.scope === 'page' ? '页面' : item.scope === 'region' ? '区域' : '元素'
        lines.push('我的要求：未填写（仅标记' + noun + '）')
      }
      if (item.previewLimits) lines.push('预览受限：' + item.previewLimits)
      return lines
    }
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
    const FRAME_SELECTOR = '[data-sidebar-browser-frame]'
    function usableFrame(frame) {
      return !!frame && typeof frame.executeJavaScript === 'function'
    }
    function hasBrowserFrame() {
      if (typeof document === 'undefined') return false
      try {
        return document.querySelectorAll(FRAME_SELECTOR).length > 0
      } catch (error) {
        return false
      }
    }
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
    function allBrowserFrames() {
      if (typeof document === 'undefined') return []
      return Array.prototype.slice.call(document.querySelectorAll(FRAME_SELECTOR))
        .filter((frame) => usableFrame(frame))
    }
    const restoreLayers = new WeakMap()
    const restoreDismissed = new WeakSet()
    let restoreQueued = null
    let restoreRunning = null
    let restoreAgain = false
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
    function urlOfFrame(frame) {
      if (!frame) return ''
      try {
        if (typeof frame.getURL === 'function') {
          const value = frame.getURL()
          if (value) return String(value)
        }
      } catch (error) {   }
      try {
        const src = typeof frame.src === 'string' && frame.src ? frame.src : (frame.getAttribute && frame.getAttribute('src'))
        if (src && /^https?:\/\//i.test(String(src))) return String(src)
      } catch (error) {   }
      return ''
    }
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
    function restorableRows(url, sessionId) {
      const wanted = pageKeyOf(url)
      if (!wanted) return []
      return visibleItems(sessionId)
        .filter((item) => item && item.page && pageKeyOf(item.page) === wanted)
        .filter((item) => item.shown !== false)
        .slice()
        .sort(byOrderly)
    }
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
            } catch (error) {   }
          }
          restoreLayers.delete(frame)
          continue
        }
        if (isTabArmed(frame)) {
          if (installed && info.mode !== 'restore') continue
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
            } catch (error) {   }
          }
          restoreLayers.delete(frame)
          continue
        }
        if (installed && info.mode === 'restore' && had && had.signature === signature) continue
        if (installed && info.mode !== 'restore') {
          continue
        }
        try {
          const outcome = await injectPicker(frame, API, 'restore', {
            mode: 'restore',
            rows: rows.map(pickerRow),
            session,
          })
          if (restoreDismissed.has(frame)) {
            try {
              await frame.executeJavaScript(
                'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
                + ' ? (window.__DSH_ELEMENT_REF__.destroy({ keepDrafts: true }), true) : false',
              )
            } catch (error) {   }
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
        try {
          await frame.executeJavaScript(
            '(function(){var h=window.__DSH_ELEMENT_REF__;return h&&h.overlayHidden?h.overlayHidden(false):true})()',
          )
        } catch (error) {   }
      }
    }
    let captureBusy = false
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
    const ARMED_PROBE = '(function(){'
      + 'var h=window.__DSH_ELEMENT_REF__;'
      + 'if(!h||typeof h.destroy!=="function")return false;'
      + 'try{var s=h.state&&h.state();if(s&&typeof s.installed==="boolean")return s.installed&&s.mode!=="restore"}catch(e){}'
      + 'return true'
      + '})()'
    async function pageHasPicker(frame) {
      if (!frame) return false
      try {
        const value = await frame.executeJavaScript(ARMED_PROBE)
        return value === true || value === 'true'
      } catch (error) {
        return false
      }
    }
    async function probeBorders() {
      for (const frame of allBrowserFrames()) {
        try {
          const rows = await frame.executeJavaScript(
            'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.borderReport ? window.__DSH_ELEMENT_REF__.borderReport() : null',
          )
          if (rows && rows.length) beacon('border-report', { rows })
        } catch (error) {   }
      }
    }
    async function sweepStalePickers() {
      const frames = allBrowserFrames()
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
      const keep = frames.filter((frame) => isTabArmed(frame))
      if (!keep.length) SHARED.pickWanted = false
      const killed = []
      for (const frame of frames) {
        if (keep.includes(frame)) continue
        try {
          const installed = await frame.executeJavaScript(ARMED_PROBE)
          if (installed !== true && installed !== 'true') continue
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
    async function reconcilePickers() {
      if (pickWantedNow()) {
        for (const frame of allBrowserFrames()) {
          if (!frame || frame.isConnected === false) continue
          if (!(await pageHasPicker(frame))) continue
          setTabArmed(frame, true)
          setArmedFrame(frame)
          SHARED.activeFrame = null
          beacon('arm', { path: 'adopted' })
          if (!bridgeTimer) startBridge(frame, API)
          return 0
        }
      }
      return sweepStalePickers()
    }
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
    let openBrowserTab = () => {}
    let disarmAddressButton = () => {}
    let closePickingOnReload = () => {}
    const hookedFrames = new WeakSet()
    const SHARED = SHARED_ROOT
    const pickWantedNow = () => SHARED.pickWanted === true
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
    function closeOnPageLoad(reason, frame) {
      beacon('reload-off', { reason })
      setTabArmed(frame, false)
      const active = frame && frame === (SHARED.activeFrame || null)
      if (active || !frame) SHARED.pickWanted = false
      try {
        closePickingOnReload(reason, active)
      } catch (error) {
      }
    }
    function injectPicker(frame, endpoint, why = 'unknown', boot = null) {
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
          const served = /^\s*version:\s*(\d+)\s*,/m.exec(source)
          const stale = !served || Number(served[1]) < PICKER_API
          const session = JSON.stringify(visibleSessionId() || '')
          const bootScript = boot ? 'window.__DSH_ELEMENT_REF_BOOT__=' + JSON.stringify(boot) + ';' : ''
          return frame
            .executeJavaScript('window.__DSH_ELEMENT_REF_GO__=true;window.__DSH_ELEMENT_REF_SESSION__=' + session + ';'
              + bootScript + '\n' + source + '\n;true')
            .then(() => {
            if (!hookedFrames.has(frame)) {
              hookedFrames.add(frame)
              frame.addEventListener('did-finish-load', () => {
                if (isTabArmed(frame)) closeOnPageLoad('did-finish-load', frame)
                restoreLayers.delete(frame)
                scheduleRestore()
              })
            }
            if (restoreMode) {
            } else {
              restoreDismissed.delete(frame)
              restoreLayers.delete(frame)
              startBridge(frame, endpoint)
            }
            return { stale }
          })
        })
    }
    const PICKER_API = 155
    let bridgeTimer = null
    let bridgeFrame = null
    let bridgeSession = ''
    let bridgeSince = 0
    async function ensureFreshScript(frame, endpoint) {
      if (!pickWantedNow()) return
      if (upgradingScript) return
      try {
        const raw = await frame.executeJavaScript(
          '(window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.version) || 0',
        )
        const version = Number(raw) || 0
        diag.script = String(version)
        if (version >= PICKER_API) return
        if (version === 0) return
        const pinned = await frame.executeJavaScript(
          '(function(){var h=document.querySelector("[data-dsh-element-ref]");'
          + 'return h && h.shadowRoot ? h.shadowRoot.querySelectorAll(".mark").length : 0})()',
        )
        if (Number(pinned) > 0) return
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
      }
    }
    function stopBridge() {
      if (bridgeTimer) clearInterval(bridgeTimer)
      if (SHARED.bridgeTimer && SHARED.bridgeTimer !== bridgeTimer) clearInterval(SHARED.bridgeTimer)
      bridgeTimer = null
      SHARED.bridgeTimer = null
      bridgeFrame = null
    }
    function draftNumberReady(data, assigned) {
      return assigned > 0 && !!data && data.shown !== false
    }
    function sendCommandsToFrame(frame, commands) {
      if (!frame || !Array.isArray(commands) || !commands.length) return
      const json = JSON.stringify(JSON.stringify(commands))
      try {
        const done = frame.executeJavaScript(
          'window.__DSH_ELEMENT_REF__ && typeof window.__DSH_ELEMENT_REF__.applyCommands === "function"'
          + ' ? window.__DSH_ELEMENT_REF__.applyCommands(' + json + ') : 0',
        )
        if (done && typeof done.catch === 'function') done.catch(() => {})
      } catch {   }
    }
    async function postQueued(entry, frame) {
      if (!entry || !entry.body) return true
      const path = entry.kind === 'collect' ? '/collect' : '/draft'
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
          if (path === '/draft' && entry.body.remove) {
            announceRenumber(data)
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
    function announceCommands(commands) {
      if (!Array.isArray(commands) || !commands.length) return
      let frames = []
      try { frames = allBrowserFrames() } catch { frames = [] }
      for (const frame of frames) {
        if (!frame) continue
        sendCommandsToFrame(frame, commands)
      }
    }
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
    function announceRenumber(data) {
      const commands = renumberCommands(data)
      if (commands.length) announceCommands(commands)
      return commands.length
    }
    function announceNext(frame, order, session) {
      const wanted = Number(order) || 0
      if (!(wanted > 0)) return
      const commands = [{ type: 'next', order: wanted, session: String(session || '') }]
      if (session) announceCommands(commands)
      else if (frame) sendCommandsToFrame(frame, commands)
      else announceCommands(commands)
    }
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
        await postQueued(entry, frame)
      }
      for (const entry of actions) {
        try {
          await handleToolbarAction(entry.body || {}, frame)
        } catch (error) {
          beacon('toolbar-action', { ok: false, action: String(entry.body && entry.body.action || ''), why: String((error && error.message) || error) })
        }
      }
    }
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
    async function seedCursor() {
      try {
        const response = await fetch(API + '/commands?since=999999999', { cache: 'no-store' })
        if (!response.ok) return
        const data = await response.json()
        bridgeSince = Math.max(bridgeSince, Number(data && data.version) || 0)
      } catch (error) {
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
      } catch (error) {   }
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
    function installJobPoller() {
      if (typeof fetch !== 'function') return () => {}
      if (SHARED.jobTimer) clearInterval(SHARED.jobTimer)
      if (SHARED.jobCursor === undefined) {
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
        } catch (error) { }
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
      }
    }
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
          const alive = await frame
            .executeJavaScript(
              '(function(){var h=window.__DSH_ELEMENT_REF__;if(!h)return 0;'
              + 'try{if(h.useHost)h.useHost(true)}catch(e){}return 1})()',
            )
            .catch(() => null)
          if (!clearingRound && alive !== null && Number(alive) !== 1) {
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
        } finally {
          busy = false
        }
      }
      if (SHARED.bridgeTimer) clearInterval(SHARED.bridgeTimer)
      bridgeTimer = setInterval(tick, 700)
      SHARED.bridgeTimer = bridgeTimer
      if (bridgeTimer && typeof bridgeTimer.unref === 'function') bridgeTimer.unref()
      tick()
    }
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
    function InputBridge(props) {
      const sessionId = props.sessionId || (props.session && props.session.sessionId) || ''
      const actions = props.inputActions
      if (sessionId && actions && inputs.get(sessionId) !== actions) inputs.set(sessionId, actions)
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
      beacon('seat', { session: String(sessionId || 'unnamed'), actions: !!actions, chipFace: !!props.chipFace })
      diag.seat = 'yes'
      return h('span', {
        'data-element-ref': 'seat',
        'data-session': String(sessionId || ''),
        style: { display: 'none' },
      })
    }
    const NEW_TASK_KEY = 'new-task'
    function areaSessionId(card) {
      try {
        if (!card || typeof card.closest !== 'function') return ''
        const area = card.closest('[data-conversation-session]')
        if (!area || typeof area.getAttribute !== 'function') return ''
        const id = String(area.getAttribute('data-conversation-session') || '').trim()
        const lower = id.toLowerCase()
        if (!id || lower === 'undefined' || lower === 'null') return ''
        return id
      } catch {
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
      if (card) return { key: NEW_TASK_KEY, sessionId: '', from: 'no-seat' }
      const fallback = primarySessionId() || ''
      return { key: fallback, sessionId: fallback, from: fallback ? 'inputs' : 'none' }
    }
    function visibleSessionId() {
      return visibleOwner().key
    }
    function syncPageSession() {
      if (typeof allBrowserFrames !== 'function') return
      const session = JSON.stringify(visibleSessionId() || '')
      const frames = allBrowserFrames()
      for (let i = 0; i < frames.length; i += 1) {
        try {
          const result = frames[i].executeJavaScript('window.__DSH_ELEMENT_REF_SESSION__=' + session + ';true')
          if (result && typeof result.catch === 'function') result.catch(() => {})
        } catch (error) {
        }
      }
    }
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
          if (!legacySession && owner && owner !== NEW_TASK_KEY) legacySession = owner
          store.notify()
          beacon('owner', { session: sid ? 'set' : 'none', from: view.from, untagged: !!legacySession, unnamed: sid === NEW_TASK_KEY })
          syncPageSession()
          scheduleRestore()
        }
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
    const PICK_SIZE = 28
    const PICK_GAP = 6
    const GLYPH_SIZE = 16
    const GLYPH_STROKE = 2.5
    const GLYPH_SHIFT = { x: 0, y: 0 }
    const GLYPH_POINTER_SCALE = 1
    const GLYPH_PATHS = [
      'M8 4H6C4.895 4 4 4.895 4 6V8',
      'M16 4H18C19.105 4 20 4.895 20 6V8',
      'M4 16V18C4 19.105 4.895 20 6 20H8',
      'M13.5 13.5L19.5 15.5L16.5 16.5L15.5 19.5L13.5 13.5Z',
    ]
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
      svg.style.width = GLYPH_SIZE + 'px'
      svg.style.height = GLYPH_SIZE + 'px'
      svg.style.flex = 'none'
      for (let index = 0; index < GLYPH_PATHS.length; index += 1) {
        const path = document.createElementNS(ns, 'path')
        path.setAttribute('d', GLYPH_PATHS[index])
        if (index === GLYPH_PATHS.length - 1 && GLYPH_POINTER_SCALE !== 1) {
          path.setAttribute('transform', `translate(12.6 11) scale(${GLYPH_POINTER_SCALE}) translate(-12.6 -11)`)
        }
        svg.appendChild(path)
      }
      return svg
    }
    function installPickButton() {
      const noop = () => {}
      if (typeof document === 'undefined' || !document.body) return noop
      if (typeof document.createElement !== 'function') return noop
      if (!captureProbed) {
        captureProbed = true
        const probe = allBrowserFrames()[0]
        beacon('capture', { api: typeof (probe && probe.capturePage) })
      }
      const stale = document.querySelectorAll('[data-element-ref="toolbar"]')
      for (let i = 0; i < stale.length; i += 1) {
        if (stale[i].parentNode) stale[i].parentNode.removeChild(stale[i])
      }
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
      closePickingOnReload = (reason, active) => {
        if (active === false) return
        forgetArmedFrames()
        setArmed(false)
        scheduleRestore()
      }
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
        const isAddressRow = (row, input) => {
          if (!row) return false
          if (typeof row.querySelector === 'function') {
            try {
              if (row.querySelector('[class*="addressBox"]')) return true
            } catch (error) {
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
          const frame = bridgeFrame || liveBrowserFrame()
          if (frame) ensureEnterShim(frame)
          followTabs()
          keepArmedTabsAlive()
          healBridge()
          scheduleRestore()
          if (Date.now() - lastBorderProbe > 3000) {
            lastBorderProbe = Date.now()
            probeBorders().catch(() => {})
          }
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
      const timer = setInterval(schedule, 1000)
      const say = (text) => {
        note.textContent = text
        try {
          const box = button.getBoundingClientRect()
          note.style.left = Math.round(box.left) + 'px'
          note.style.top = Math.round(box.bottom + 6) + 'px'
        } catch (error) {   }
        note.style.display = 'inline-block'
        clearTimeout(flash)
        flash = setTimeout(() => { note.style.display = 'none' }, 2800)
      }
      const revealItem = async (input) => {
        const asked = (input && typeof input === 'object') ? input : { ref: input }
        const ref = String(asked.ref || '').split('~').pop()
        if (!ref) return false
        let item = (store.items || []).find((row) => row && row.ref === ref)
        if (!item) {
          try { await store.refresh() } catch (error) {   }
          item = (store.items || []).find((row) => row && row.ref === ref)
        }
        if (!item) {
          beacon('reveal', { ref, why: 'missing' })
          say('这条标注已经不在了')
          return false
        }
        if (!item.selector) {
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
      const disarmPicker = async (tell, onlyFrame) => {
        setArmed(false)
        stopBridge()
        const frames = onlyFrame ? [onlyFrame] : allBrowserFrames()
        if (!onlyFrame) forgetArmedFrames()
        const results = []
        for (const frame of frames) {
          setTabArmed(frame, false)
          restoreDismissed.add(frame)
          restoreLayers.delete(frame)
          let outcome = 'absent'
          try {
            const answer = await frame.executeJavaScript(
              'window.__DSH_ELEMENT_REF__ && window.__DSH_ELEMENT_REF__.destroy'
              + ' ? (window.__DSH_ELEMENT_REF__.destroy(), "destroyed") : "absent"',
            )
            outcome = String(answer)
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
      const frameArmed = async (frame) => {
        if (!frame) return false
        try {
          const value = await frame.executeJavaScript(ARMED_PROBE)
          return value === true || value === 'true'
        } catch (error) {
          return false
        }
      }
      const anyFrameArmed = async () => {
        const frames = allBrowserFrames()
        for (const frame of frames) {
          try {
            const value = await frame.executeJavaScript(ARMED_PROBE)
            if (value === true || value === 'true') return true
          } catch (error) {
          }
        }
        return false
      }
      const arm = async () => {
        if (busy) return
        busy = true
        button.style.opacity = '0.5'
        try {
          const here = liveBrowserFrame()
          if (here && isTabArmed(here)) {
            beacon('arm', { path: 'stop-by-flag' })
            await disarmPicker(true, here)
            return
          }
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
            beacon('arm', { path: 'no-frame', webFrame: hasBrowserFrame() })
            say(hasBrowserFrame() ? '网页面板不支持拾取，请用桌面版' : '先打开右栏浏览器')
            return
          }
          beacon('arm', { path: 'inject' })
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
      SHARED.arm = arm
      const syncTimer = setInterval(async () => {
        if (!armed || busy) return
        if (!(await anyFrameArmed())) {
          setArmed(false)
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
    function nativeMenuItemClass() {
      try {
        const items = document.querySelectorAll('[role="menuitem"]')
        for (const item of items) {
          if (item.getAttribute('data-element-ref') === 'tab-menu') continue
          const name = String(item.className || '').trim()
          if (name) return name
        }
      } catch (error) {   }
      return ''
    }
    function TabMenuPick(props) {
      const tab = (props && props.tab) || {}
      if (tab.kind !== 'browser') return null
      const className = nativeMenuItemClass()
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
      const hover = (on) => (event) => {
        if (className) return
        try {
          const node = event && event.currentTarget
          if (node && node.style) {
            node.style.background = on ? 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' : 'transparent'
          }
        } catch (error) {   }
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
          } catch (error) {   }
          try {
            if (typeof SHARED.arm === 'function') SHARED.arm()
          } catch (error) {
            beacon('tab-menu-arm', { ok: false, why: String((error && error.message) || error) })
          }
        },
      }, '拾取元素')
    }
    function installTabMenu(ctx) {
      const cleanups = []
      let native = null
      try {
        native = typeof ctx.get === 'function' ? ctx.get('contextMenus') : null
      } catch (error) { native = null }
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
          return () => { for (const dispose of cleanups) { try { dispose() } catch (error) {   } } }
        } catch (error) {
          beacon('tab-menu', { ok: false, via: 'action', why: String((error && error.message) || error) })
        }
      }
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
      return () => { for (const dispose of cleanups) { try { dispose() } catch (error) {   } } }
    }
    let applied = null
    return {
      inject: ['slots', 'sidebarRight', 'uiConversation'],
      __test: {
        buildPrompt, buildFinalPrompt, readDraftText, cardMarkup, draftMarkers, orphanMarkersIn, shortSource, quoteTextFor, inspectScript, runJobInFrame, chipTipText, detectSpanOf, chipOccurrenceOf, areaSessionId, visibleOwner, resolveChipFace, inputs, loose,
        store, pageKeyOf, urlOfFrame, pickerRow, restorableRows, nextOrderFor, restoreLayers, restoreDismissed, restoreLayersPass, ensureRestoreLayers, visibleSessionId, frameForJob, announceOrder, draftNumberReady,
        renumberCommands, announceRenumber, announceNext, postQueued, reconcileChipNumbers, occurrenceIsFor,
        drainOutbox, handleToolbarAction, sendRoundFromToolbar, cancelRound, syncDraft, toolbarState, SHARED_ROOT, sleep,
      },
      apply(ctx) {
        try {
        if (ctx === applied) return
        applied = ctx
        setTimeout(() => { reconcilePickers().catch(() => {}) }, 800)
        openBrowserTab = (address) => {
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
        ctx.effect(() => installReferenceSource(ctx), 'element-ref: reference source')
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
        ctx.effect(() => installTabMenu(ctx), 'element-ref: browser tab menu')
        ctx.effect(() => installSessionSync(), 'element-ref: session bookkeeping')
        ctx.effect(() => installDraftSync(), 'element-ref: draft sync')
        ctx.effect(() => installChipTips(), 'element-ref: chip tooltips')
        ctx.effect(() => installChipClick(), 'element-ref: chip click')
        ctx.effect(() => installChipKill(), 'element-ref: chip kill')
        ctx.effect(() => installJobPoller(), 'element-ref: job poller')
        beacon('apply', { seats: true })
        } catch (error) {
          console.error('[dsh-element-ref] apply failed', (error && error.stack) || error)
          showBootError(String((error && error.message) || error))
        }
      },
    }
    } catch (error) {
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
  if (!/duplicate factory registration/i.test(text)) showBootError(text)
}
