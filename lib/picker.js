/*
 * Element-reference picker — runs inside the page being developed.
 *
 * Two ways in:
 *   - injected straight into DSH's own right-sidebar browser: the only way in. The host only
 *     serves this script to the interface's own window, so a `<script src=…>` tag in some other
 *     browser gets an explanation instead of the script.
 *   - (retired) a script tag or bookmarklet in any other browser: those requesters have no login
 *     cookie, and the host refuses them — a page that could load this file could also write rows
 *     the model then reads.
 *
 * Annotation mode: click an element and it gets a numbered pin. A pill under the pin takes a
 * one-line comment; its sliders button opens a compact style panel (text, colours, opacity,
 * font, weight, radius, border, size, padding, margin) that previews live on the page. Every
 * pin is mirrored to the right sidebar as a draft, in click order. A floating toolbar at the
 * bottom of the page can hide the marks, peek at the untouched page, clear the round, send it,
 * or leave picking mode.
 */
(function () {
  var API = '%%ENDPOINT%%'
  var KEY = '__DSH_ELEMENT_REF__'

  var previous = window[KEY]
  if (previous && typeof previous.destroy === 'function') {
    // The round the old instance was carrying belongs to the user: hand its queue over instead
    // of withdrawing drafts nobody cancelled.
    try { previous.destroy({ keepDrafts: true }) } catch (error) { /* a stale instance is not worth keeping */ }
  }
  // A shutdown that failed halfway can leave its overlay behind; two hosts would fight over the
  // same clicks, so anything older than this instance goes away first.
  try {
    var strays = document.querySelectorAll('[data-dsh-element-ref]')
    for (var stray = 0; stray < strays.length; stray += 1) {
      if (strays[stray].parentNode) strays[stray].parentNode.removeChild(strays[stray])
    }
  } catch (error) { /* ignore */ }
  if (window[KEY]) {
    try { delete window[KEY] } catch (error) { /* ignore */ }
  }

  /**
   * Only install when the address bar asked for it, just now.
   *
   * A module copy left over from a hot update keeps its own timer and re-injects this script on
   * every page load, while the sidebar believes picking is off — boxes appear with nothing
   * pressed. Such a copy cannot be reached from the outside, so the proof travels with the
   * script: our injector puts a one-shot marker in front of the source, and anything injected
   * without it (the stale copy) leaves the page untouched.
   */
  if (window.__DSH_ELEMENT_REF_GO__ !== true) return
  try { delete window.__DSH_ELEMENT_REF_GO__ } catch (error) { /* ignore */ }
  // The sidebar says how this instance was summoned: 'pick' opens the usual picking mode,
  // 'restore' only redraws the numbered pins of chips that are still waiting in the composer.
  var BOOT = null
  try {
    if (window.__DSH_ELEMENT_REF_BOOT__ && typeof window.__DSH_ELEMENT_REF_BOOT__ === 'object') {
      BOOT = window.__DSH_ELEMENT_REF_BOOT__
    }
  } catch (error) { BOOT = null }
  try { delete window.__DSH_ELEMENT_REF_BOOT__ } catch (error) { /* ignore */ }
  var INTERACTIVE = !(BOOT && BOOT.mode === 'restore')

  var UI_FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif'
  var MONO_FONT = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'

  var host = document.createElement('div')
  host.setAttribute('data-dsh-element-ref', '')
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;'
  var shadow = host.attachShadow({ mode: 'open' })
  document.documentElement.appendChild(host)

  var style = document.createElement('style')
  style.textContent = [
    ':host{all:initial}',
    /* One set of tokens for every floating surface, so nothing drifts apart again. */
    ':host,.dsh-root{',
    '--dsh-r-xl:18px;--dsh-r-lg:16px;--dsh-r-md:12px;--dsh-r-sm:10px;--dsh-r-xs:8px;--dsh-r-pill:999px;',
    '--dsh-shadow-panel:0 28px 60px -20px rgba(15,23,42,.45),0 4px 12px rgba(15,23,42,.06),0 0 0 1px #fff inset;',
    '--dsh-shadow-pop:0 22px 44px -18px rgba(15,23,42,.4),0 2px 8px rgba(15,23,42,.08),0 0 0 1px rgba(17,24,39,.05);',
    '--dsh-shadow-soft:0 1px 2px rgba(15,23,42,.06);',
    '--dsh-line:rgba(17,24,39,.06);--dsh-fill:#f6f7f9;--dsh-fill-2:#f3f4f6;',
    '--dsh-ink:#111827;--dsh-ink-2:#4b5563;--dsh-ink-3:#9aa1ac;--dsh-accent:#2f6bff;',
    '--dsh-bg:#fff;--dsh-bg-2:#fcfcfd;',
    '--dsh-bar-bg:rgba(255,255,255,.97);--dsh-bar-ink:#111827;--dsh-bar-sub:#4b5563;--dsh-bar-hover:#f1f3f5;',
    '--dsh-bar-dots:#9aa1ac;--dsh-bar-line:rgba(17,24,39,.09);--dsh-bar-tip:#1f2329;',
    '--dsh-bar-shadow:0 12px 32px -10px rgba(15,23,42,.28),0 2px 6px rgba(15,23,42,.08),0 0 0 1px rgba(255,255,255,.6) inset;',
    '--dsh-ease:cubic-bezier(.2,.8,.2,1);--dsh-dur:.16s}',
    /* 修改框跟随系统深浅色：只换 token，结构不变。 */
    '@media (prefers-color-scheme: dark){:host,.dsh-root{',
    '--dsh-ink:#f3f4f6;--dsh-ink-2:#d1d5db;--dsh-ink-3:#9ca3af;',
    '--dsh-fill:#2b2f36;--dsh-fill-2:#26292f;--dsh-line:rgba(255,255,255,.12);',
    '--dsh-bg:#1f2329;--dsh-bg-2:#24282e;',
    '--dsh-shadow-panel:0 28px 60px -20px rgba(0,0,0,.7),0 4px 12px rgba(0,0,0,.4);',
    '--dsh-shadow-pop:0 22px 44px -18px rgba(0,0,0,.75),0 2px 8px rgba(0,0,0,.45);',
    '--dsh-bar-bg:rgba(31,35,41,.97);--dsh-bar-ink:#f3f4f6;--dsh-bar-sub:#c7ccd3;--dsh-bar-hover:#2f343c;',
    '--dsh-bar-dots:#8b929d;--dsh-bar-line:rgba(255,255,255,.1);--dsh-bar-tip:#3a3f47;',
    '--dsh-bar-shadow:0 16px 36px -12px rgba(0,0,0,.7),0 2px 8px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.04) inset}}',
    '*{box-sizing:border-box}',
    /* 直角描边：圆角会把页面自己的圆角设计盖住，看起来像我们改了边框。 */
    '.outline{position:fixed;border:2px solid #2f6bff;background:rgba(47,107,255,.08);border-radius:0;',
    'transition:left 80ms cubic-bezier(.2,.7,.2,1),top 80ms cubic-bezier(.2,.7,.2,1),',
    'width 80ms cubic-bezier(.2,.7,.2,1),height 80ms cubic-bezier(.2,.7,.2,1);',
    'box-shadow:0 0 0 1px rgba(255,255,255,.6) inset,0 0 0 3px rgba(47,107,255,.1);pointer-events:none}',
    '.tag{position:fixed;max-width:60vw;padding:5px 11px;border-radius:999px;background:#2f6bff;color:#fff;',
    'font:500 12.5px/17px ' + MONO_FONT + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
    'transition:left 80ms cubic-bezier(.2,.7,.2,1),top 80ms cubic-bezier(.2,.7,.2,1);',
    'box-shadow:0 8px 22px -6px rgba(47,107,255,.85);pointer-events:none}',
    /* Shift+拖拽框出来的区域：虚线框 + 淡蓝底，和元素那圈实线框区分开。 */
    '.band{position:fixed;display:none;border:1.5px dashed #2f6bff;background:rgba(47,107,255,.12);',
    'border-radius:0;pointer-events:none;z-index:2147483642}',
    /* 框选完之后留下的那一块：没有它，用户只看到一颗标号，不知道框住了哪里。 */
    '.regionBox{position:fixed;display:none;border:2px dashed #2f6bff;background:rgba(47,107,255,.07);',
    'border-radius:0;pointer-events:none;z-index:2147483641}',
    '.regionBox.on{box-shadow:0 0 0 3px rgba(47,107,255,.16),0 0 0 1px rgba(255,255,255,.65) inset}',
    /* Full-page screenshot: pins and dashed frames are the annotation itself, so they stay in the
       picture; only the bubble/panel/toasts would hide real content behind our own UI. The hover
       outline and its tag follow the pointer, so they must never be baked into somebody's shot. */
    ':host(.shot-marks) .pill,:host(.shot-marks) .panel,:host(.shot-marks) .toasts,',
    ':host(.shot-marks) .outline,:host(.shot-marks) .tag,:host(.shot-marks) .band{display:none!important}',
    /* The dashed frame a full-page shot keeps around every pinned element: same 2px air as the
       hover outline, so the picture and the pin point at the same box. */
    '.shotFrame{position:fixed;border:2px dashed #2f6bff;background:rgba(47,107,255,.06);',
    'border-radius:0;pointer-events:none;z-index:2147483640}',
    '.toasts{position:fixed;left:50%;top:14px;transform:translateX(-50%);display:flex;flex-direction:column;z-index:2147483647;',
    'gap:6px;align-items:center;pointer-events:none}',
    '.toast{padding:7px 14px;border-radius:999px;background:rgba(17,24,39,.9);color:#f9fafb;',
    'font:500 12px/18px ' + UI_FONT + ';box-shadow:0 12px 28px -12px rgba(15,23,42,.9);max-width:70vw;',
    'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.toast.bad{background:rgba(185,28,28,.95)}',

    '.mark{position:fixed;display:none;place-items:center;width:28px;height:28px;border-radius:999px;',
    'background:#2f6bff;color:#fff;border:2.5px solid #fff;padding:0;margin:0;pointer-events:auto;',
    'cursor:pointer;user-select:none;box-shadow:0 4px 10px rgba(15,23,42,.32),0 0 0 1px rgba(47,107,255,.2);',
    'font:700 13px/1 ' + UI_FONT + ';transition:transform .14s cubic-bezier(.2,.8,.2,1);',
    /* The badge stays above our own outlines and frames, but below every editing surface. */
    'z-index:2147483643}',
    '.mark:hover{transform:scale(1.08)}',
    '.mark.on{box-shadow:0 4px 10px rgba(15,23,42,.32),0 0 0 2px rgba(47,107,255,.35)}',
    /* Only used when the pinned element has no box left to click (text cleared): the badge then
       becomes the way back into that annotation. */
    '.mark.reopen{pointer-events:auto;cursor:pointer}',

    /* Editing surfaces always outrank page pins: another pick's number must never cover an input. */
    '.pill,.panel{z-index:2147483644}',
    '.pill{position:fixed;display:none;align-items:center;gap:7px;width:min(352px,84vw);padding:5px 7px 5px 5px;',
    'border-radius:999px;background:var(--dsh-bg);border:1px solid var(--dsh-line);pointer-events:auto;',
    'box-shadow:var(--dsh-shadow-pop)}',
    /* 评论写多了气泡就长高：从胶囊变成圆角面板。照 Codex 的排法，滑块图标留在左上角，
       确认按钮沉到右下角。 */
    '.pill.tall{border-radius:22px;align-items:flex-start}',
    '.pill.tall .ok{align-self:flex-end}',
    /* 滑块图标平时只是一枚淡色线条，悬停才浮出圆底。 */
    '.iconBtn{flex:none;display:grid;place-items:center;width:28px;height:28px;padding:0;border:none;',
    'border-radius:999px;background:transparent;color:var(--dsh-ink-2);cursor:pointer;',
    'transition:background .15s ease,transform .12s ease}',
    '.iconBtn:hover{background:var(--dsh-fill-2);color:var(--dsh-ink)}',
    '.iconBtn:active{transform:scale(.94)}',
    '.cinput{flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--dsh-ink);',
    'font:400 13px/20px ' + UI_FONT + ';padding:0 10px 0 4px;display:block;resize:none;min-height:20px;',
    'max-height:min(180px,30vh);overflow-y:hidden}',
    '.cinput::placeholder{color:var(--dsh-ink-3)}',
    '.ok{flex:none;display:grid;place-items:center;width:30px;height:30px;padding:0;border:none;border-radius:999px;',
    'background:var(--dsh-fill-2);color:var(--dsh-ink-3);cursor:pointer;transition:background .15s ease,color .15s ease,box-shadow .15s ease,transform .12s ease}',
    /* 可确认状态先给白底蓝勾，指针移上去才变成蓝底白勾：平时安静，悬停时才提示“可点”。 */
    '.ok.ready{background:#fff;color:#2f6bff;box-shadow:0 6px 16px -6px rgba(15,23,42,.35),0 0 0 1px rgba(15,23,42,.08) inset}',
    '.ok.ready:hover{background:#2f6bff;color:#fff;box-shadow:0 8px 18px -8px rgba(47,107,255,.9)}',
    '.ok.ready:active{transform:scale(.94)}',

    '.panel{position:fixed;display:none;flex-direction:column;width:min(352px,86vw);max-height:min(46vh,330px);',
    'border-radius:22px;background:var(--dsh-bg);color:var(--dsh-ink);pointer-events:auto;overflow:hidden;cursor:grab;',
    'border:1px solid var(--dsh-line);font:13px/20px ' + UI_FONT + ';',
    'box-shadow:var(--dsh-shadow-panel)}',
    '.panel.dragging{cursor:grabbing}',
    '.panel .pscroll,.panel .pfoot,.panel .pcsection{cursor:auto}',
    /* 元素标识整行都是拖动把手，不只是末尾的六个点。 */
    '.panel .phead{cursor:grab}',
    '.panel.dragging .phead{cursor:grabbing}',
    /* 照 Codex 的面板：评论框直接坐在面板底色上，左侧带一枚滑块图标。 */
    /* 滑块按钮排在评论框左侧、框的外面，和气泡里的摆法一致；评论框长高时按钮留在左上。 */
    '.pcsection{position:relative;display:flex;align-items:flex-start;gap:7px;padding:10px 12px 8px;background:transparent}',
    '.pcicon{flex:none;display:grid;place-items:center;width:28px;height:28px;margin-top:4px;padding:0;',
    'border:none;border-radius:50%;background:transparent;color:var(--dsh-ink-3);line-height:0;cursor:pointer}',
    '.pcicon:hover{background:var(--dsh-fill-2);color:var(--dsh-ink)}',
    '.pcicon:active{transform:scale(.94)}',
    '.pcicon:focus-visible{outline:2px solid var(--dsh-primary);outline-offset:1px}',
    '.pcomment{display:block;width:100%;min-height:34px;max-height:min(196px,32vh);resize:none;border:1px solid var(--dsh-line);',
    'border-radius:12px;background:var(--dsh-fill);color:var(--dsh-ink);padding:8px 10px;font:400 13px/20px ' + UI_FONT + ';',
    'outline:none;overflow-y:hidden;transition:border-color .15s ease,box-shadow .15s ease,background .15s ease}',
    '.pcomment:focus{border-color:rgba(47,107,255,.45);background:var(--dsh-bg);box-shadow:0 0 0 3px rgba(47,107,255,.12)}',
    '.pcomment::placeholder{color:var(--dsh-ink-3)}',
    /* 下拉菜单沿用浏览器自带的细滚动条，不带箭头。 */
    '.menu::-webkit-scrollbar{width:8px;height:8px}',
    '.menu::-webkit-scrollbar-track{background:transparent}',
    '.menu::-webkit-scrollbar-thumb{background:rgba(148,163,184,.45);border-radius:999px;border:2px solid transparent;',
    'background-clip:content-box}',
    '.menu::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.72);background-clip:content-box}',
    /* 评论框和调整区域不用浏览器自带的滚动条：那条只是画上去的皮肤，箭头不是按钮，
       鼠标移上去也还是输入光标。这里把它藏起来，换成自己做的那条（.xbar）。 */
  /* contain：滚到头的滚轮不要传给外层页面（否则面板里滚到头，背后整页开始滚）。 */
  '.pcomment,.cinput,.pscroll{scrollbar-width:none;overscroll-behavior:contain}',
    '.pcomment::-webkit-scrollbar,.cinput::-webkit-scrollbar,.pscroll::-webkit-scrollbar{display:none;width:0;height:0}',
    '.xbar{position:absolute;top:0;right:auto;bottom:auto;width:9px;padding:3px 0;display:none;flex-direction:column;align-items:stretch;',
    'z-index:3;cursor:default;user-select:none;-webkit-user-select:none}',
    '.xbar.show{display:flex}',
    '.xtrack{position:relative;flex:1;min-height:0}',
    '.xthumb{position:absolute;top:0;left:2px;right:2px;min-height:20px;border-radius:999px;background:rgba(148,163,184,.5);will-change:transform}',
    '.xthumb:hover,.xthumb.drag{background:rgba(148,163,184,.85)}',
    '.xbar.thin{width:7px}',
    '.xbar.thin .xthumb{left:1.5px;right:1.5px;min-height:16px}',
    '.phead{display:flex;align-items:center;gap:7px;padding:8px 12px;background:var(--dsh-bg-2)}',
    '.pgrip{flex:none;display:grid;place-items:center;color:var(--dsh-ink-3);line-height:0}',
    '.pnum{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:999px;background:#2f6bff;',
    'color:#fff;font:600 11px/1 ' + UI_FONT + ';box-shadow:0 6px 14px -8px rgba(47,107,255,.9)}',
    '.ptag{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsh-ink-2);',
    'font:500 11.5px/16px ' + MONO_FONT + '}',
    '.pscroll{overflow-y:auto;overflow-x:hidden;padding:7px 0 8px}',
    /* 属性行照 Codex 放宽：标签列更宽、行距更大，分组之间只留空隙，不画分隔线。 */
    '.row{display:grid;grid-template-columns:76px 1fr;gap:9px;align-items:center;padding:6px 12px}',
    '.row.sep{position:relative;padding-top:12px;margin-top:4px}',
    '.row.sep::before{content:\'\';position:absolute;left:12px;right:12px;top:0;height:1px;background:transparent}',
    '.lbl{color:var(--dsh-ink-2);font-size:12.5px;line-height:18px}',
    /* 重置图标：Codex 那种淡灰细线，平时没有底，悬停才浮出深色圆角底。 */
    '.undoBtn{flex:none;display:none;align-items:center;justify-content:center;width:24px;height:24px;border:0;border-radius:8px;background:transparent;color:var(--dsh-ink-3);',
    'cursor:pointer;padding:0;line-height:0;transition:background .12s ease,color .12s ease,transform .12s ease}',
    '.undoBtn:hover{color:var(--dsh-ink);background:var(--dsh-fill-2)}',
    '.undoBtn:active{transform:scale(.9)}',
    /* The glyph is drawn a touch high-left inside its own 24-box; nudge it onto the optical centre. */
    '.undoBtn svg{display:block;transform:translate(.5px,1px)}',
    '.ctl{position:relative;display:flex;align-items:center;gap:6px;min-width:0}',
    '.numBox{position:relative}',
    /* top:0 + bottom:0 + margin:auto：用盒模型居中，不依赖 transform，和字段中心严丝合缝。 */
    '.undoBtn{position:absolute;right:calc(100% + 5px);top:0;bottom:0;margin:auto 0;display:none;align-items:center;justify-content:center;width:24px;height:24px;border:0;',
    'border-radius:8px;background:transparent;color:var(--dsh-ink-3);cursor:pointer;padding:0;line-height:0;',
    'transition:background .12s ease,color .12s ease,transform .12s ease}',
    '.undoBtn:hover{color:var(--dsh-ink);background:var(--dsh-fill-2)}',
    '.undoBtn:active{transform:scale(.9)}',
    '.inp{width:100%;min-width:0;min-height:30px;border:1px solid var(--dsh-line);border-radius:10px;background:var(--dsh-fill);color:var(--dsh-ink);',
    'padding:4px 9px;font:400 12.5px/18px ' + UI_FONT + ';outline:none;',
    'transition:border-color .15s ease,box-shadow .15s ease,background .15s ease}',
    '.inp:focus{border-color:rgba(47,107,255,.45);background:var(--dsh-bg);box-shadow:0 0 0 3px rgba(47,107,255,.12)}',
    '.swatch{flex:none;display:grid;place-items:center;width:30px;height:27px;padding:0;border:1px solid var(--dsh-line);border-radius:9px;',
    'border-radius:10px;background:var(--dsh-bg);cursor:pointer;box-shadow:0 1px 2px rgba(15,23,42,.06);transition:transform .12s ease}',
    '.swatch:active{transform:scale(.96)}',
    '.swatchdot{display:block;width:18px;height:18px;border-radius:6px;box-shadow:0 0 0 1px rgba(17,24,39,.14) inset}',
    '.swatchdot.empty{background-image:linear-gradient(45deg,#e3e5ea 25%,transparent 25%,transparent 75%,#e3e5ea 75%),',
    'linear-gradient(45deg,#e3e5ea 25%,#fff 25%,#fff 75%,#e3e5ea 75%);background-size:8px 8px;background-position:0 0,4px 4px}',
    '.unit{flex:none;color:var(--dsh-ink-3);font-size:10.5px}',
    /* The box-model groups keep one row per side. The browser's own number spinners are
       turned off below: they paint a white box on the dark card and look pasted on. */
    '.sidesGroup{padding:2px 12px 3px}',
    '.sidesHead{display:flex;align-items:center;gap:6px;width:76px;flex:none;padding:3px 0;color:var(--dsh-ink-2);',
    'font:500 12px/17px ' + UI_FONT + ';cursor:pointer;user-select:none}',
    '.sidesHead svg{flex:none;color:var(--dsh-ink-3);transition:transform var(--dsh-dur) var(--dsh-ease)}',
    '.sidesGroup.closed .sidesHead>svg{transform:rotate(-90deg)}',
    '.sidesGroup.closed .sidesBody{display:none}',
    'border:0;border-radius:6px;background:transparent;color:var(--dsh-ink-3);cursor:pointer;padding:0;line-height:0}',
    '.sidesBody{display:flex;flex-direction:column;padding:2px 0 4px}',
    '.sidesBody > .sidePair + .sidePair{margin-top:10px}',
    '.panel,.panel *,.cp,.cp *,.menu,.menu *{box-sizing:border-box}',
    '.sidePair{display:flex;align-items:center;gap:8px}',
    '.sidePair .names{flex:none;width:27px;display:flex;flex-direction:column;gap:10px;justify-content:center;text-align:right}',
    '.sidePair .names span{flex:none;height:28px;line-height:28px;font-size:10.5px;color:var(--dsh-ink-3)}',
    '.sidePair .glyphCol{flex:none;width:40px;position:relative;align-self:stretch;display:flex;align-items:center;justify-content:center;',
    'justify-content:center;color:#c8d1dc}',
    '.sideLock{position:absolute;top:50%;left:28px;transform:translate(-50%,-50%);width:15px;height:15px;border-radius:50%;',
    'border:0;border-radius:5px;background:var(--dsh-bg);color:var(--dsh-ink-3);display:flex;align-items:center;justify-content:center;',
    'cursor:pointer;padding:0;line-height:0;background:var(--dsh-bg);box-shadow:0 1px 3px rgba(15,23,42,.14)}',
    '.sideLock:hover{color:#5b6472;box-shadow:0 2px 6px rgba(15,23,42,.18)}',
    '.sideLock.on{color:#2f6bff;background:#eef4ff;box-shadow:0 0 0 1px rgba(47,107,255,.28)}',
    '.sidePair .fields{flex:none;width:96px;margin-left:auto;display:flex;flex-direction:column;gap:10px}',
    '.sidePair .fields .inp{height:28px}',
    '.numBox{position:relative;display:flex;align-items:center;width:100%;min-width:0}',
    '.numBox .inp{padding-right:24px}',
    '.unitIn{position:absolute;right:8px;color:var(--dsh-ink-3);font-size:10.5px;pointer-events:none}',
    '.row>.ctl.short{width:110px;max-width:110px;flex:none;justify-self:end}',
    '.row>.ctl.short.wide{width:168px;max-width:168px}',
    '.colorBox{position:relative;display:flex;align-items:center;width:100%;min-width:0}',
    '.colorBox input.inp{padding-left:34px}',
    '.colorBox .swatch{position:absolute;left:5px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:7px}',
    '.sidesLine{display:flex;align-items:center;gap:10px}',
    '.sidesCollapsed{display:none;flex:1;min-width:0}',
    '.sidesGroup.closed .sidesCollapsed{display:block}',
    '.sideCells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--dsh-line);border-radius:10px;overflow:hidden;background:var(--dsh-fill)}',
    '.sideCell{position:relative;display:flex;align-items:center;border-left:1px solid var(--dsh-line);min-width:0}',
    '.sideCell .inp{padding:0 18px 0 3px}',
    '.stepHost{position:relative}',
    /* top/bottom 0 + 内边距 + 垂直居中：箭头组的中心和字段的中心永远对齐，不会因字段高度不同而上浮。 */
    /* 上箭头留在原位，下箭头贴到框底：space-between + 顶部留 3px、底部 0。 */
    /* 字段高 32：两枚 12 的箭头 + 3 的间距 = 27，余下 5 上下均分 2.5，箭头组才真正居中。 */
    '.stepCtl{position:absolute;right:0;top:0;bottom:0;width:15px;padding:0;gap:3px;',
    'display:flex;flex-direction:column;justify-content:center;align-items:center;pointer-events:auto}',
    '.stepBtn{flex:none;height:12px;display:grid;place-items:center;padding:0;border:0;background:transparent;color:var(--dsh-ink-3);',
    '.stepBtn svg{display:block}',
    'cursor:pointer;border-radius:4px;line-height:0;transition:color .12s ease,background .12s ease}',
    '.stepBtn:hover{color:var(--dsh-accent);background:rgba(47,107,255,.08)}',
    '.stepBtn:active{transform:scale(.88)}',
    '.stepBtn.holding{color:var(--dsh-accent);background:rgba(47,107,255,.08)}',
    '.numBox .stepCtl{right:20px}',
    '.numBox.noUnit .stepCtl{right:5px}',
    '.numBox.stepHost .inp{padding-right:40px}',
    '.numBox.stepHost .unitIn{right:9px}',
    '.ctl.short.stepHost .inp{padding-right:20px}',
    '.sideCell:first-child{border-left:0}',
    '.sideCell .inp{width:100%;height:30px;border:0;background:transparent;color:var(--dsh-ink);box-shadow:none;border-radius:0;text-align:center;padding:0 18px 0 3px}',
    '.inp[type=number]{appearance:textfield;-moz-appearance:textfield}',
    '.inp[type=number]::-webkit-outer-spin-button,.inp[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}',
    '.pfoot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px 11px;background:transparent}',
    '.btn{border:1px solid transparent;background:var(--dsh-fill);color:var(--dsh-ink);border-radius:999px;padding:6px 15px;',
    'font:500 12.5px/18px ' + UI_FONT + ';cursor:pointer;transition:background .15s ease,transform .12s ease}',
    '.btn:hover{background:var(--dsh-fill-2)}',
    '.btn:active{transform:scale(.97)}',
    '.btn.dark{border-color:transparent;background:var(--dsh-ink);color:var(--dsh-bg);box-shadow:0 10px 20px -10px rgba(15,23,42,.9)}',
    '.btn.dark:hover{background:var(--dsh-accent);color:#fff}',
    /* 确认是一枚圆钮（照 Codex），不随文字变成胶囊。 */
    '.btn.dark.psave{display:grid;place-items:center;width:32px;height:32px;padding:0;font:500 15px/1 ' + UI_FONT + '}',
    /* ✓ 一直在，但什么都没改的时候是灰的、点不动（Codex 的确认按钮也是这个状态）。 */
    '.btn.dark:disabled{opacity:.35;cursor:default;box-shadow:none}',
    '.btn.dark:disabled:hover{background:var(--dsh-ink);color:var(--dsh-bg)}',
    '@keyframes dshIn{from{opacity:0;transform:scale(.94) translateY(6px)}to{opacity:1;transform:none}}',
    '@keyframes dshOut{from{opacity:1;transform:none}to{opacity:0;transform:scale(.97) translateY(3px)}}',
    '.pill.in,.panel.in{animation:dshIn .16s var(--dsh-ease) both;transform-origin:top left;will-change:transform,opacity}',
    '.pill.out,.panel.out{animation:dshOut .14s ease-in both;transform-origin:top left;pointer-events:none}',
    '.toast{animation:dshIn .18s ease-out both}',
    '.cp.in,.menu.in{animation:dshIn .14s ease-out both;transform-origin:top left}',
    '.cp.out,.menu.out,.toast.out{animation:dshOut .12s ease-in both;pointer-events:none}',
    '.sidesBody{animation:dshIn .16s ease-out both}',
    /* Inside the card: the blocks rise in one after another, so opening reads as one motion
       rather than four pieces appearing at once. `backwards` keeps a block hidden while its
       delay runs, otherwise the last row would flash at full opacity first. */
    '@keyframes dshRise{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.panel.in .pcsection,.panel.in .pinfo,.panel.in .pscroll,.panel.in .pfoot{animation:dshRise .18s var(--dsh-ease) backwards}',
    '.panel.in .pinfo{animation-delay:.02s}',
    '.panel.in .pscroll{animation-delay:.04s}',
    '.panel.in .pfoot{animation-delay:.06s}',
    /* A group that folds open brings its fields in the same way. */
    '.pgroup.open .gbody{animation:dshRise .16s var(--dsh-ease) backwards}',
    '@media (prefers-reduced-motion: reduce){.pill.in,.pill.out,.panel.in,.panel.out,.toast,.cp.in,.sidesBody,.panel.in .pcsection,.panel.in .pinfo,.panel.in .pscroll,.panel.in .pfoot,.pgroup.open .gbody{animation:none!important}.outline,.tag{transition:none!important}}',

    /* Colour popover: our own picker, so the panel never hands the page the OS colour dialog. */
    '.cp{position:fixed;z-index:2147483645;width:240px;box-sizing:border-box;padding:12px;border-radius:var(--dsh-r-xl);',
    'background:var(--dsh-bg);color:var(--dsh-ink);border:1px solid var(--dsh-line);font:13px/20px ' + UI_FONT + ';pointer-events:auto;',
    'box-shadow:var(--dsh-shadow-pop);cursor:auto}',
    '.cp-tabs{display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--dsh-fill)}',
    '.cp-tab{flex:1;padding:5px 0;border-radius:999px;text-align:center;font-size:12px;color:#6b7280;cursor:pointer;',
    'transition:background .15s ease,color .15s ease}',
    '.cp-tab.on{background:var(--dsh-bg);color:var(--dsh-ink);box-shadow:0 1px 2px rgba(15,23,42,.12)}',
    '.cp-sv{position:relative;height:128px;margin-top:10px;border-radius:12px;overflow:hidden;cursor:crosshair;',
    'background-image:linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,rgba(255,255,255,0))}',
    '.cp-knob{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid #fff;',
    'box-shadow:0 1px 4px rgba(15,23,42,.45);pointer-events:none}',
    '.cp-hue{position:relative;height:12px;margin-top:12px;border-radius:999px;cursor:pointer;',
    'background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}',
    '.cp-hk{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff;',
    'border:1px solid rgba(17,24,39,.14);box-shadow:0 1px 3px rgba(15,23,42,.28);pointer-events:none}',
    '.cp-row{display:flex;align-items:center;gap:8px;margin-top:10px}',
    '.cp-hex{flex:1;min-width:0;border:1px solid var(--dsh-line);border-radius:10px;background:var(--dsh-fill);color:var(--dsh-ink);',
    'padding:6px 10px;font:400 12px/18px ' + MONO_FONT + ';outline:none}',
    '.cp-hex:focus{border-color:rgba(47,107,255,.45);background:var(--dsh-bg);box-shadow:0 0 0 3px rgba(47,107,255,.12)}',
    '.cp-eye{flex:none;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid rgba(17,24,39,.08);',
    'border-radius:10px;background:var(--dsh-fill);color:var(--dsh-ink-2);cursor:pointer;transition:background .15s ease}',
    '.cp-eye:hover{background:#eef0f4}',
    '.cp-sec{margin-top:12px}',
    '.cp-secname{margin-bottom:6px;color:var(--dsh-ink-3);font-size:11px;line-height:14px}',
    '.cp-grid{gap:4px;display:grid;grid-template-columns:repeat(10,1fr)}',
    '.cp-grid.g6{grid-template-columns:repeat(6,1fr)}',
    '.cp-grid.base{grid-template-columns:repeat(2,30px);gap:6px}',
    /* the two one-click answers: drop the custom colour, or paint it away */
    '.cp-cell.none{background:var(--dsh-bg)}',
    '.cp-cell.none::after{content:"";position:absolute;left:50%;top:50%;width:64%;height:2px;border-radius:2px;',
    'background:linear-gradient(90deg,rgba(229,72,77,.55),#e5484d,rgba(229,72,77,.55));',
    'box-shadow:0 0 0 .5px rgba(255,255,255,.9);transform:translate(-50%,-50%) rotate(-45deg)}',
    '.cp-cell.trans{background-color:#fff;background-image:linear-gradient(45deg,#eceef2 25%,transparent 25%,transparent 75%,#eceef2 75%),',
    'linear-gradient(45deg,#eceef2 25%,transparent 25%,transparent 75%,#eceef2 75%);background-size:6px 6px;background-position:0 0,3px 3px}',
    '.cp-cell{position:relative;aspect-ratio:1/1;padding:0;border:1px solid rgba(17,24,39,.08);border-radius:6px;cursor:pointer;',
    'transition:transform var(--dsh-dur) var(--dsh-ease),box-shadow var(--dsh-dur) var(--dsh-ease)}',
    /* JS drives the hover state too: a shadow-DOM cell can miss :hover when the host owns the pointer. */
    '.cp-cell.hot,.cp-cell:hover{transform:scale(1.14);box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(17,24,39,.22),0 8px 16px -8px rgba(15,23,42,.45);z-index:2}',
    '.cp-cell.on{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #2f6bff}',
    '.cp-cell.on.hot,.cp-cell.on:hover{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #2f6bff,0 8px 16px -8px rgba(47,107,255,.5)}',

    /* Dropdown: the native <select> popup is the one surface we cannot round, so the panel
       draws its own list — a field that looks like the rest and a menu on the same tokens. */
    '.inp.pick{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;cursor:pointer;',
    'color:var(--dsh-ink);font:400 13px/20px ' + UI_FONT + ';border:1px solid var(--dsh-line);background:var(--dsh-fill);',
    'border-radius:11px;padding:5px 10px;transition:background var(--dsh-dur) var(--dsh-ease),box-shadow var(--dsh-dur) var(--dsh-ease)}',
    '.inp.pick:hover{background:var(--dsh-fill-2)}',
    '.inp.pick:focus-visible{outline:none;background:var(--dsh-bg);box-shadow:0 0 0 3px rgba(47,107,255,.12)}',
    '.pick-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pick-caret{flex:none;display:grid;place-items:center;color:var(--dsh-ink-3);',
    'transition:transform var(--dsh-dur) var(--dsh-ease)}',
    '.inp.pick.open .pick-caret{transform:rotate(180deg)}',
    /* 字体一栏可以直接打字：箭头只是常用字体的快捷入口，所以收窄、不再写「当前（…）」。 */
    '.row>.ctl.fontCtl{width:128px;max-width:128px;flex:none;justify-self:end}',
    '.fontCtl .inp{padding-right:22px}',
    '.fontCtl .fontCaret{position:absolute;right:5px;top:50%;display:grid;place-items:center;width:16px;height:16px;',
    'padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsh-ink-3);cursor:pointer;',
    'transform:translateY(-50%);transition:color var(--dsh-dur) var(--dsh-ease),background var(--dsh-dur) var(--dsh-ease),transform var(--dsh-dur) var(--dsh-ease)}',
    '.fontCtl .fontCaret:hover{color:var(--dsh-ink);background:var(--dsh-fill-2)}',
    '.fontCtl.open .fontCaret{transform:translateY(-50%) rotate(180deg)}',
    '.swatch.open{border-color:rgba(47,107,255,.45);box-shadow:0 0 0 3px rgba(47,107,255,.16)}',
    '.menu{position:fixed;z-index:2147483646;min-width:168px;max-width:min(320px,80vw);max-height:min(300px,60vh);',
    'overflow:auto;padding:6px;border-radius:var(--dsh-r-lg);background:var(--dsh-bg);color:var(--dsh-ink);pointer-events:auto;',
    'border:1px solid var(--dsh-line);box-shadow:var(--dsh-shadow-pop);font:400 12.5px/18px ' + UI_FONT + '}',
    '.menu-item{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border:0;background:transparent;',
    'border-radius:var(--dsh-r-sm);color:var(--dsh-ink-2);font:inherit;text-align:left;cursor:pointer;',
    'transition:background var(--dsh-dur) var(--dsh-ease),color var(--dsh-dur) var(--dsh-ease)}',
    '.menu-item:hover{background:var(--dsh-fill-2);color:var(--dsh-ink)}',
    '.menu-item.on{background:rgba(47,107,255,.08);color:var(--dsh-accent)}',
    '.menu-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.menu-tick{flex:none;display:grid;place-items:center;color:var(--dsh-accent)}',
    '.menu-sep{height:1px;margin:4px 8px;background:var(--dsh-line)}',
    /* 悬浮批注工具条：只跟着系统深浅色换 token，按钮与状态共用一套间距。 */
    '.refbar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;',
    'padding:6px 8px;border-radius:18px;background:var(--dsh-bar-bg);color:var(--dsh-bar-ink);',
    'border:1px solid var(--dsh-bar-line);box-shadow:var(--dsh-bar-shadow);pointer-events:auto;z-index:2147483647;',
    'font:500 13px/18px ' + UI_FONT + ';white-space:nowrap;user-select:none;-webkit-user-select:none;touch-action:none}',
    '.refbar.dragging{cursor:grabbing}',
    '.barGrip{display:grid;grid-template-columns:repeat(2,4px);gap:3px;padding:6px 7px;margin-right:1px;border-radius:8px;',
    'cursor:grab;touch-action:none;flex:none}',
    '.barGrip:hover{background:var(--dsh-bar-hover)}',
    '.barGrip i{display:block;width:4px;height:4px;border-radius:50%;background:var(--dsh-bar-dots)}',
    '.barStatus{padding:0 10px 0 2px;font:500 13px/18px ' + UI_FONT + ';color:var(--dsh-bar-ink);white-space:nowrap}',
    '.barBtn{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:10px;background:transparent;',
    'color:var(--dsh-bar-sub);cursor:pointer;flex:none;transition:background .15s ease,color .15s ease}',
    '.barBtn:hover{background:var(--dsh-bar-hover);color:var(--dsh-bar-ink)}',
    '.barBtn[aria-pressed="true"]{background:var(--dsh-bar-hover);color:var(--dsh-bar-ink)}',
    '.barBtn:focus-visible,.barSend:focus-visible{outline:2px solid rgba(47,107,255,.6);outline-offset:1px}',
    '.barBtn:disabled{opacity:.35;cursor:default}',
    '.barSend{height:32px;padding:0 16px;margin-left:4px;border:0;border-radius:999px;background:#2f6bff;color:#fff;',
    'font:600 13px/18px ' + UI_FONT + ';cursor:pointer;flex:none;box-shadow:0 6px 14px -6px rgba(47,107,255,.8);',
    'transition:background .15s ease,opacity .15s ease}',
    '.barSend:hover{background:#245ce8}',
    '.barSend:disabled{opacity:.35;cursor:default;box-shadow:none}',
    '.barClose{margin-left:2px}',
    '.barTip{position:absolute;left:50%;bottom:calc(100% + 12px);transform:translateX(-50%);padding:8px 12px;border-radius:10px;',
    'background:var(--dsh-bar-tip);color:#f9fafb;font:500 12.5px/16px ' + UI_FONT + ';white-space:nowrap;',
    'pointer-events:none;box-shadow:0 8px 24px -8px rgba(0,0,0,.45);z-index:1}',
    ':host(.tb-marks-hidden) .mark,:host(.tb-marks-hidden) .regionBox,:host(.tb-marks-hidden) .outline,',
    ':host(.tb-marks-hidden) .tag,:host(.tb-marks-hidden) .band,:host(.tb-marks-hidden) .pill,',
    ':host(.tb-marks-hidden) .panel,:host(.tb-marks-hidden) .cp,:host(.tb-marks-hidden) .menu,',
    ':host(.tb-marks-hidden) .shotFrame{display:none!important}',
    ':host(.tb-peek) *{visibility:hidden!important}',
    ':host(.shot-marks) .refbar{display:none!important}',
  ].join('')
  shadow.appendChild(style)

  /* 面板打开时把高亮框收起来：它会压住元素自己的边框，看不清改成了什么样。 */
  var suppressOutline = false

  var outline = document.createElement('div')
  outline.className = 'outline'
  outline.style.display = 'none'
  var tagEl = document.createElement('div')
  tagEl.className = 'tag'
  tagEl.style.display = 'none'
  var toasts = document.createElement('div')
  toasts.className = 'toasts'
  var pins = document.createElement('div')
  var boxes = document.createElement('div')
  var band = document.createElement('div')
  band.className = 'band'
  band.style.display = 'none'
  shadow.appendChild(outline)
  shadow.appendChild(band)
  shadow.appendChild(boxes)
  shadow.appendChild(tagEl)
  shadow.appendChild(pins)
  shadow.appendChild(toasts)

  function icon(paths, extra) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('width', '16')
    svg.setAttribute('height', '16')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', extra && extra.width ? extra.width : '1.8')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    for (var i = 0; i < paths.length; i += 1) {
      var parts = paths[i]
      var node = document.createElementNS('http://www.w3.org/2000/svg', parts.circle ? 'circle' : 'path')
      if (parts.circle) {
        node.setAttribute('cx', parts.circle[0])
        node.setAttribute('cy', parts.circle[1])
        node.setAttribute('r', parts.circle[2])
      } else {
        node.setAttribute('d', parts.d)
      }
      svg.appendChild(node)
    }
    return svg
  }

  // ---------------------------------------------------------------- state

  var active = true
  var hovered = null
  var marks = []
  var kept = []
  var activeMark = null
  var panelOpen = false
  var layoutTimer = null
  /** Where the user dragged the panel to; null means "next to the element". */
  var panelPos = null
  /** Sent annotations by server ref, so the right sidebar can address them later. */
  var sent = {}
  var pollSince = 0
  var pollTimer = null
  /** Batch-wide number the next locally added pin should get (the sidebar passes the host's counter). */
  var nextNumber = BOOT && Number(BOOT.nextOrder) > 0 ? Number(BOOT.nextOrder) : 1
  var restoredRows = 0
  var restoreMissing = []

  // ---------------------------------------------------------------- floating toolbar
  //
  // One bar for the whole round: new annotations and removed ones change its count, while the
  // buttons either stay local (hide marks, peek at the untouched page, drag) or travel through
  // the sidebar bridge (clear the round, send it, leave picking). The sidebar owns the ledger
  // and the composer, so the picker never talks to the host directly for those three actions.
  var marksHidden = false
  var peeking = false
  var barPos = null
  var barDrag = null
  var barHoverPeek = false
  var refbar = null
  var barGrip = null
  var barStatus = null
  var barEye = null
  var barPeek = null
  var barTrash = null
  var barSend = null
  var barClose = null
  var barTip = null
  var barLook = ''

  var ICON_EYE = [
    { d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z' },
    { circle: [12, 12, 3] },
  ]
  var ICON_EYE_OFF = [
    { d: 'M3 3l18 18' },
    { d: 'M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.6 3.5' },
    { d: 'M6.5 7.4A16.4 16.4 0 0 0 2.5 12S6 18 12 18c1.3 0 2.5-.2 3.6-.6' },
    { d: 'M9.9 9.9a3 3 0 0 0 4.2 4.2' },
  ]
  var ICON_PEEK = [{ d: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' }, { d: 'M12 5v14' }]
  var ICON_TRASH = [{ d: 'M3 6h18' }, { d: 'M8 6V4h8v2' }, { d: 'M6 6l1 14h10l1-14' }, { d: 'M10 11v6' }, { d: 'M14 11v6' }]
  var ICON_CLOSE = [{ d: 'M6 6l12 12' }, { d: 'M18 6L6 18' }]

  function stopBarEvent(event) {
    if (!event) return
    if (typeof event.preventDefault === 'function') event.preventDefault()
    if (typeof event.stopPropagation === 'function') event.stopPropagation()
  }

  function setBarGlyph(button, paths) {
    if (!button) return
    while (button.children && button.children.length) button.removeChild(button.children[0])
    button.appendChild(icon(paths))
  }

  function showBarTip() {
    if (barTip && !barDrag && !peeking) barTip.style.display = 'block'
  }

  function hideBarTip() {
    if (barTip) barTip.style.display = 'none'
  }

  function setMarksHidden(hidden) {
    marksHidden = hidden === true
    try {
      if (host.classList) host.classList[marksHidden ? 'add' : 'remove']('tb-marks-hidden')
    } catch (error) { /* the class is cosmetic */ }
    if (marksHidden) hideBarTip()
    refreshToolbar()
  }

  /** Re-read the live marks: count, buttons and eye state all come from one place. */
  function refreshToolbar() {
    if (!refbar) return
    var count = marks.length
    if (!count && marksHidden) {
      marksHidden = false
      try { if (host.classList) host.classList.remove('tb-marks-hidden') } catch (error) { /* ignore */ }
    }
    var look = count + (marksHidden ? 'h' : 'v')
    if (look === barLook) return
    barLook = look
    if (barStatus) barStatus.textContent = '正在批注 · ' + count
    if (barSend) barSend.disabled = count === 0
    if (barTrash) barTrash.disabled = count === 0
    if (barEye) {
      barEye.disabled = count === 0
      barEye.setAttribute('aria-pressed', marksHidden ? 'true' : 'false')
      var eyeLabel = marksHidden ? '显示标注' : '隐藏标注'
      barEye.title = eyeLabel
      barEye.setAttribute('aria-label', eyeLabel)
      setBarGlyph(barEye, marksHidden ? ICON_EYE : ICON_EYE_OFF)
    }
  }

  /** Swap one element's live preview text for the value we want on screen right now. */
  function peekWriteText(mark, raw) {
    if (!mark || !mark.el || typeof raw !== 'string') return
    var el = mark.el
    var form = !!FORM_TAGS[String(el.tagName || '').toLowerCase()]
    if (form) {
      if (String(el.value == null ? '' : el.value) !== raw) el.value = raw
      return
    }
    if (el.children && el.children.length) return
    if (String(el.textContent == null ? '' : el.textContent) !== raw) el.textContent = raw
  }

  /** Hold to see the page before our rules and text edits; releasing puts the previews back. */
  function beginPeek() {
    if (peeking) return
    peeking = true
    hideBarTip()
    try { if (host.classList) host.classList.add('tb-peek') } catch (error) { /* ignore */ }
    var sheet = ruleSheet()
    if (sheet) sheet.textContent = ''
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (!mark.adjustments || typeof mark.adjustments['文本'] !== 'string') continue
      if (typeof mark.originText !== 'string') continue
      peekWriteText(mark, mark.originText)
    }
  }

  function endPeek() {
    if (!peeking) return
    peeking = false
    try { if (host.classList) host.classList.remove('tb-peek') } catch (error) { /* ignore */ }
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (!mark.adjustments || typeof mark.adjustments['文本'] !== 'string') continue
      peekWriteText(mark, mark.adjustments['文本'])
    }
    renderRules()
    if (barHoverPeek && !barDrag) showBarTip()
  }

  function releaseBarCapture(pointerId) {
    try {
      if (barGrip && typeof barGrip.releasePointerCapture === 'function' && pointerId != null) {
        barGrip.releasePointerCapture(pointerId)
      }
    } catch (error) { /* capture is optional */ }
  }

  function clampBar(left, top) {
    var vw = Number(window.innerWidth) || 1024
    var vh = Number(window.innerHeight) || 768
    var width = barDrag && barDrag.width ? barDrag.width : (refbar ? refbar.offsetWidth || 0 : 0)
    var height = barDrag && barDrag.height ? barDrag.height : (refbar ? refbar.offsetHeight || 0 : 0)
    var maxLeft = Math.max(8, vw - width - 8)
    var maxTop = Math.max(8, vh - height - 8)
    return {
      left: Math.round(Math.min(maxLeft, Math.max(8, left))),
      top: Math.round(Math.min(maxTop, Math.max(8, top))),
    }
  }

  function onBarGripDown(event) {
    if (!refbar) return
    if (event && typeof event.button === 'number' && event.button !== 0) return
    stopBarEvent(event)
    var rect = refbar.getBoundingClientRect()
    var pointerId = event && event.pointerId != null ? event.pointerId : null
    barDrag = {
      pointerId: pointerId,
      dx: (Number(event && event.clientX) || 0) - rect.left,
      dy: (Number(event && event.clientY) || 0) - rect.top,
      width: Number(rect.width) || refbar.offsetWidth || 0,
      height: Number(rect.height) || refbar.offsetHeight || 0,
    }
    try { if (typeof barGrip.setPointerCapture === 'function' && pointerId != null) barGrip.setPointerCapture(pointerId) } catch (error) { /* optional */ }
    hideBarTip()
    if (event && event.currentTarget && event.currentTarget.classList) {
      try { event.currentTarget.classList.add('dragging') } catch (error) { /* ignore */ }
    } else {
      try { if (refbar.classList) refbar.classList.add('dragging') } catch (error) { /* ignore */ }
    }
  }

  function onBarDragMove(event) {
    if (!barDrag || !refbar) return
    stopBarEvent(event)
    var at = clampBar((Number(event && event.clientX) || 0) - barDrag.dx, (Number(event && event.clientY) || 0) - barDrag.dy)
    barPos = at
    refbar.style.transform = 'none'
    refbar.style.right = 'auto'
    refbar.style.bottom = 'auto'
    refbar.style.left = at.left + 'px'
    refbar.style.top = at.top + 'px'
  }

  function cancelBarDrag() {
    if (!barDrag) return
    var pointerId = barDrag.pointerId
    barDrag = null
    releaseBarCapture(pointerId)
    try { if (refbar && refbar.classList) refbar.classList.remove('dragging') } catch (error) { /* ignore */ }
  }

  /** Window-level release: also ends a peek if the pointer left the button before letting go. */
  function onBarRelease() {
    cancelBarDrag()
    endPeek()
  }

  function onBarWindowBlur() {
    cancelBarDrag()
    barHoverPeek = false
    hideBarTip()
    endPeek()
  }

  function onBarPeekDown(event) {
    if (event && typeof event.button === 'number' && event.button !== 0) return
    stopBarEvent(event)
    var pointerId = event && event.pointerId != null ? event.pointerId : null
    try { if (typeof barPeek.setPointerCapture === 'function' && pointerId != null) barPeek.setPointerCapture(pointerId) } catch (error) { /* optional */ }
    beginPeek()
  }

  function onBarPeekUp(event) {
    stopBarEvent(event)
    endPeek()
  }

  function onBarPeekEnter() {
    barHoverPeek = true
    if (!peeking) showBarTip()
  }

  function onBarPeekLeave() {
    barHoverPeek = false
    hideBarTip()
  }

  function onBarPeekKeyDown(event) {
    if (!event) return
    var key = event.key == null ? '' : String(event.key)
    if (key !== ' ' && key !== 'Spacebar' && key !== 'Enter') return
    if (event.repeat) return
    stopBarEvent(event)
    beginPeek()
  }

  function onBarPeekKeyUp(event) {
    if (!event) return
    var key = event.key == null ? '' : String(event.key)
    if (key !== ' ' && key !== 'Spacebar' && key !== 'Enter') return
    stopBarEvent(event)
    endPeek()
  }

  /**
   * Sending from the bar also confirms whatever is still being edited: the bar is the one-click
   * "send this round" affordance, so a half-open bubble must not silently drop its note.
   */
  function sendFromToolbar() {
    if (!marks.length) return
    if (!hostMode) {
      toast('请从侧栏打开批注后再发送', true)
      return
    }
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (mark.committed === true) continue
      if (mark === activeMark && panelOpen) {
        savePanel(mark)
      } else if (mark === activeMark && bubble.style.display !== 'none') {
        commitComment(mark)
      } else {
        setSaved(mark, true)
      }
    }
    if (draftTimer) {
      clearTimeout(draftTimer)
      draftTimer = null
    }
    ensureDraftIds()
    draftSignature = signatureOf()
    flushDrafts()
    refreshToolbar()
    var ids = []
    for (var j = 0; j < marks.length; j += 1) if (marks[j].draftId) ids.push(marks[j].draftId)
    queue({
      kind: 'toolbar',
      body: { action: 'send', session: sessionNow(), count: marks.length, draftIds: ids },
    })
  }

  function clearFromToolbar() {
    if (!marks.length) return
    if (!hostMode) {
      toast('请从侧栏打开批注后再清空', true)
      return
    }
    queue({
      kind: 'toolbar',
      body: { action: 'clear', session: sessionNow(), count: marks.length },
    })
  }

  function closeFromToolbar() {
    if (!hostMode) {
      standDown()
      return
    }
    queue({ kind: 'toolbar', body: { action: 'close', session: sessionNow() } })
  }

  function buildToolbar() {
    if (!INTERACTIVE || refbar) return
    refbar = document.createElement('div')
    refbar.className = 'refbar'
    refbar.setAttribute('role', 'toolbar')
    refbar.setAttribute('aria-label', '批注工具条')
    barGrip = document.createElement('div')
    barGrip.className = 'barGrip'
    barGrip.title = '拖动工具条'
    barGrip.setAttribute('aria-label', '拖动工具条')
    for (var g = 0; g < 6; g += 1) {
      var dot = document.createElement('i')
      dot.className = 'barDot'
      barGrip.appendChild(dot)
    }
    barStatus = document.createElement('span')
    barStatus.className = 'barStatus'
    barStatus.setAttribute('aria-live', 'polite')
    function barButton(cls, label) {
      var button = document.createElement('button')
      button.type = 'button'
      button.className = 'barBtn ' + cls
      button.title = label
      button.setAttribute('aria-label', label)
      return button
    }
    barEye = barButton('barEye', '隐藏标注')
    barEye.setAttribute('aria-pressed', 'false')
    barPeek = barButton('barPeek', '按住查看原始页面')
    barTrash = barButton('barTrash', '清空本轮批注')
    barSend = document.createElement('button')
    barSend.type = 'button'
    barSend.className = 'barSend'
    barSend.textContent = '发送'
    barSend.title = '发送批注'
    barSend.setAttribute('aria-label', '发送批注')
    barClose = barButton('barClose', '退出批注模式')
    barClose.className = 'barBtn barClose'
    barTip = document.createElement('div')
    barTip.className = 'barTip'
    barTip.textContent = '按住查看原始页面'
    barTip.style.display = 'none'

    barGrip.addEventListener('pointerdown', onBarGripDown)
    barEye.addEventListener('click', function (event) {
      stopBarEvent(event)
      if (!marks.length) return
      setMarksHidden(!marksHidden)
    })
    barPeek.addEventListener('pointerenter', onBarPeekEnter)
    barPeek.addEventListener('pointerleave', onBarPeekLeave)
    barPeek.addEventListener('focus', onBarPeekEnter)
    barPeek.addEventListener('blur', onBarPeekLeave)
    barPeek.addEventListener('pointerdown', onBarPeekDown)
    barPeek.addEventListener('pointerup', onBarPeekUp)
    barPeek.addEventListener('pointercancel', onBarPeekUp)
    barPeek.addEventListener('lostpointercapture', onBarPeekUp)
    barPeek.addEventListener('keydown', onBarPeekKeyDown)
    barPeek.addEventListener('keyup', onBarPeekKeyUp)
    barTrash.addEventListener('click', function (event) {
      stopBarEvent(event)
      clearFromToolbar()
    })
    barSend.addEventListener('click', function (event) {
      stopBarEvent(event)
      sendFromToolbar()
    })
    barClose.addEventListener('click', function (event) {
      stopBarEvent(event)
      closeFromToolbar()
    })
    refbar.appendChild(barGrip)
    refbar.appendChild(barStatus)
    refbar.appendChild(barEye)
    refbar.appendChild(barPeek)
    refbar.appendChild(barTrash)
    refbar.appendChild(barSend)
    refbar.appendChild(barClose)
    refbar.appendChild(barTip)
    shadow.appendChild(refbar)
    setBarGlyph(barPeek, ICON_PEEK)
    setBarGlyph(barTrash, ICON_TRASH)
    setBarGlyph(barClose, ICON_CLOSE)
    refreshToolbar()
    window.addEventListener('pointermove', onBarDragMove, true)
    window.addEventListener('pointerup', onBarRelease, true)
    window.addEventListener('pointercancel', onBarRelease, true)
    window.addEventListener('blur', onBarWindowBlur, true)
  }

  if (INTERACTIVE) buildToolbar()

  /**
   * nextNumber 是宿主账本里「下一个正式号」。还没收到宿主回执的针是本地预排（settled 为假）：
   * 它们从 nextNumber 起按点选先后各占一个号，所以快速连点时不会两针都顶在同一个候选号上。
   * 取消、移除只会让后面的预排针往前补位；只有 chip 真出现在输入框里、宿主确认并下发正式序号
   * （adoptOrder 非 provisional）时，这一针才转为正式，nextNumber 才跟着前进。
   */
  function takeNextOrder() {
    return nextNumber
  }

  /** 按点选顺序把还没定号的针排成连续的号：nextNumber、nextNumber+1……只改显示，不发请求。 */
  function numberPending() {
    var slot = nextNumber
    var changed = false
    for (var i = 0; i < marks.length; i += 1) {
      if (marks[i].settled === true) continue
      if (Number(marks[i].order) !== slot) {
        marks[i].order = slot
        changed = true
      }
      slot += 1
    }
    return changed
  }

  var orderBatchDepth = 0
  var orderPaintDirty = false
  var orderPendingDirty = false
  var orderIndex = null

  /** Look up a pin by its host ref or draft id in O(1), preserving every match just like the scan. */
  function buildMarkIndex() {
    var refs = new Map()
    var ids = new Map()
    function put(map, key, mark) {
      if (!key) return
      var bucket = map.get(key)
      if (!bucket) map.set(key, [mark])
      else if (bucket.indexOf(mark) === -1) bucket.push(mark)
    }
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      put(refs, mark.ref, mark)
      if (mark.draftId) {
        put(ids, mark.draftId, mark)
        put(refs, 'draft-' + mark.draftId, mark)
      }
    }
    return { refs: refs, ids: ids, count: marks.length }
  }

  /** Coalesce the pin repaint of a whole command batch; a single command still paints at once. */
  function paintOrderChanges(changed) {
    if (changed) orderPaintDirty = true
    orderPendingDirty = true
    if (orderBatchDepth > 0) return
    if (orderPendingDirty) {
      orderPendingDirty = false
      if (numberPending()) orderPaintDirty = true
    }
    if (orderPaintDirty) {
      orderPaintDirty = false
      renumber()
    }
  }

  /**
   * 序号以宿主账本为准（跨页、跨标签页统一排）。provisional 只是宿主把尚未确认的候选号往后挪了：
   * 已定号的针不动，本地预排的针重新贴着 nextNumber 排队。等 chip 出现、宿主确认（非 provisional）
   * 后，这一针的号码才落定并前进 nextNumber。nextOrder 是宿主顺延后给整批的下一个号，可直接采纳。
   */
  function adoptOrder(draftId, ref, order, provisional, nextOrder) {
    var want = Number(order) || 0
    if (!(want > 0)) return false
    var changed = false
    var index = orderIndex && orderIndex.count === marks.length ? orderIndex : buildMarkIndex()
    var hits = []
    var refHits = ref ? index.refs.get(ref) : null
    var idHits = draftId ? index.ids.get(draftId) : null
    if (refHits) for (var r = 0; r < refHits.length; r += 1) hits.push(refHits[r])
    if (idHits) for (var d = 0; d < idHits.length; d += 1) if (hits.indexOf(idHits[d]) === -1) hits.push(idHits[d])
    for (var i = 0; i < hits.length; i += 1) {
      var mark = hits[i]
      if (ref && !mark.ref) mark.ref = ref
      if (provisional === true) continue
      if (mark.settled !== true || Number(mark.order) !== want) changed = true
      mark.settled = true
      mark.order = want
    }
    var hint = Number(nextOrder) || 0
    if (hint > 0) {
      nextNumber = hint
    } else if (provisional === true) {
      if (want > nextNumber) nextNumber = want
    } else if (want >= nextNumber) {
      nextNumber = want + 1
    }
    paintOrderChanges(changed)
    return changed
  }

  /** 宿主顺延后直接给这一页的下一个候选号（可能比原来小，比如把 1 删掉以后）。 */
  function adoptNext(order) {
    var want = Number(order) || 0
    if (!(want > 0)) return false
    nextNumber = want
    paintOrderChanges(false)
    return true
  }

  /** 删掉一行后宿主回的顺延清单：逐条当成 order 指令用，最后把下一个号对齐。 */
  function applyRenumber(data) {
    if (!data) return 0
    var rows = Array.isArray(data.changed) ? data.changed : []
    var commands = []
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i]
      if (!row || !(Number(row.order) > 0)) continue
      commands.push({
        type: 'order',
        draftId: row.draftId || '',
        ref: row.ref || '',
        order: row.order,
        provisional: row.provisional === true,
        nextOrder: row.nextOrder,
      })
    }
    if (commands.length) applyCommands(JSON.stringify(commands))
    if (Number(data.nextOrder) > 0) adoptNext(data.nextOrder)
    return commands.length
  }
  /**
   * The page is usually on another origin (and often on https), so it cannot always reach
   * the DSH server itself. Everything destined for the host goes through this outbox: the
   * host renderer drains it over executeJavaScript and posts on the page's behalf.
   */
  var outbox = []
  var hostMode = false
  var flushTimer = null
  /**
   * Entries the sidebar has not taken yet outlive this document: sessionStorage belongs to the
   * tab, not to the page, so a reload — or a picker the orphan guard shut down — hands its queue
   * to the next instance. The host's draft route upserts by draftId, so replaying an entry twice
   * is harmless; anything older than a coffee break is not worth replaying at all.
   */
  var STASH_KEY = 'dsh-element-ref:outbox:v1'
  var STASH_TTL = 10 * 60 * 1000
  function stashRead() {
    try {
      var raw = window.sessionStorage ? window.sessionStorage.getItem(STASH_KEY) : null
      var list = raw ? JSON.parse(raw) : []
      return Array.isArray(list) ? list : []
    } catch (error) {
      return []
    }
  }
  function stashWrite(list) {
    try {
      if (!window.sessionStorage) return
      // Toolbar actions belong to the live page in front of the user. Replaying a stale "send"
      // or "leave" after a reload would surprise them, so only drafts/collects travel in storage.
      var durable = []
      if (list) for (var i = 0; i < list.length; i += 1) {
        if (list[i] && list[i].kind !== 'toolbar') durable.push(list[i])
      }
      if (durable.length) window.sessionStorage.setItem(STASH_KEY, JSON.stringify(durable))
      else window.sessionStorage.removeItem(STASH_KEY)
    } catch (error) {
      /* a storage that refuses to write must not stop the picker */
    }
  }
  /**
   * Breadcrumbs for the sidebar. Every hop of the draft pipeline (queued → drained → posted /
   * skipped) leaves a mark here, so when a chip fails to show up we can read back why instead of
   * guessing from the DOM.
   */
  var trace = []
  function note(tag, detail) {
    try {
      trace.push(tag + (detail === undefined ? '' : ':' + detail))
      if (trace.length > 24) trace.shift()
    } catch (error) {
      /* tracing must never break the picker */
    }
  }
  /** How long this script survives without hearing from the sidebar (see useHost). */
  var ORPHAN_MS = 6000
  /**
   * The heartbeat (useHost) and the drain are two different calls, and only the drain moves a
   * draft. A stopped bridge with a live heartbeat leaves the picker alive but unheard forever:
   * pins on screen, nothing in the composer. Remember when a drain last happened, so a queue that
   * nobody collects can post itself instead of waiting for a bridge that is not coming back.
   */
  var lastDrainAt = Date.now()
  var fallbackTimer = null
  var FALLBACK_MS = 2500

  function scheduleFallback() {
    if (fallbackTimer) return
    fallbackTimer = setTimeout(function () {
      fallbackTimer = null
      if (!hostMode || !outbox.length) return
      // A drain within the last couple of seconds means the bridge is fine; the next queued draft
      // arms this watchdog again, so there is nothing to do here.
      if (Date.now() - lastDrainAt < FALLBACK_MS - 300) return
      note('direct', outbox.length)
      var pending = outbox.splice(0)
      stashWrite(outbox)
      for (var i = 0; i < pending.length; i += 1) {
        if (pending[i].kind === 'draft') directDraft(pending[i].body)
        else if (pending[i].kind === 'collect') directCollect(pending[i].body)
      }
    }, FALLBACK_MS)
  }

  function queue(entry) {
    entry.at = Date.now()
    outbox.push(entry)
    if (entry.kind === 'toolbar') {
      note('q', entry.kind)
      return
    }
    if (hostMode) {
      stashWrite(outbox)
      scheduleFallback()
    }
    note('q', entry.kind)
    if (hostMode) return
    // Stand-alone usage (script tag in a normal browser): post directly after all.
    if (flushTimer) clearTimeout(flushTimer)
    flushTimer = setTimeout(function () {
      flushTimer = null
      if (hostMode) return
      var pending = outbox.splice(0)
      for (var i = 0; i < pending.length; i += 1) {
        if (pending[i].kind === 'draft') directDraft(pending[i].body)
        else if (pending[i].kind === 'collect') directCollect(pending[i].body)
      }
    }, 1500)
  }

  function drain() {
    lastDrainAt = Date.now()
    var pending = outbox.splice(0)
    stashWrite(outbox)
    if (pending.length) {
      var kinds = []
      for (var i = 0; i < pending.length; i += 1) kinds.push(pending[i].kind)
      note('drain', kinds.join(','))
    }
    return JSON.stringify(pending)
  }

  /* Whatever the last instance of this tab never got to hand over comes back before anything else. */
  ;(function restoreOutbox() {
    var saved = stashRead()
    if (!saved.length) return
    var now = Date.now()
    var kept = []
    for (var i = 0; i < saved.length; i += 1) {
      if (!saved[i] || saved[i].kind === 'toolbar') continue
      var at = Number(saved[i] && saved[i].at) || 0
      if (at > 0 && now - at > STASH_TTL) continue
      kept.push(saved[i])
    }
    if (kept.length) {
      outbox = kept
      note('restore', kept.length)
    }
    stashWrite(kept)
  })()

  // ---------------------------------------------------------------- shell bits

  var bubble = document.createElement('div')
  bubble.className = 'pill'
  var tweakButton = document.createElement('button')
  tweakButton.className = 'iconBtn'
  tweakButton.title = '调节样式'
  tweakButton.appendChild(icon([
    { d: 'M4 8h9M17 8h3M4 16h3M11 16h9' },
    { circle: ['15', '8', '2.1'] },
    { circle: ['9', '16', '2.1'] },
  ]))
  var commentInput = document.createElement('textarea')
  commentInput.className = 'cinput'
  commentInput.rows = 1
  commentInput.placeholder = '添加评论…'
  var okButton = document.createElement('button')
  okButton.className = 'ok'
  okButton.disabled = true
  okButton.style.cursor = 'default'
  okButton.title = '确认这条注释'
  okButton.appendChild(icon([{ d: 'M5 12.5l4.4 4.4L19 7.2' }], { width: '2' }))
  bubble.appendChild(tweakButton)
  bubble.appendChild(commentInput)
  bubble.appendChild(okButton)
  shadow.appendChild(bubble)

  var panel = document.createElement('div')
  panel.className = 'panel'
  var panelHead = document.createElement('div')
  panelHead.className = 'phead'
  var panelNum = document.createElement('span')
  panelNum.className = 'pnum'
  var panelTag = document.createElement('span')
  panelTag.className = 'ptag'
  var panelGrip = document.createElement('span')
  panelGrip.className = 'pgrip'
  panelGrip.innerHTML = '<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">'
    + '<circle cx="2" cy="2" r="1.2"/><circle cx="8" cy="2" r="1.2"/>'
    + '<circle cx="2" cy="7" r="1.2"/><circle cx="8" cy="7" r="1.2"/>'
    + '<circle cx="2" cy="12" r="1.2"/><circle cx="8" cy="12" r="1.2"/></svg>'
  panelHead.appendChild(panelNum)
  panelHead.appendChild(panelTag)
  panelHead.appendChild(panelGrip)
  var panelScroll = document.createElement('div')
  panelScroll.className = 'pscroll'
  // The annotation text lives here too: typing in the panel and typing in the pill are the same field.
  var panelCommentWrap = document.createElement('div')
  panelCommentWrap.className = 'pcsection'
  // 评论框左侧的滑块按钮：和气泡里那枚互为一对，点它收起调整框、回到页面上的气泡。
  var panelCommentIcon = document.createElement('button')
  panelCommentIcon.className = 'pcicon'
  panelCommentIcon.type = 'button'
  panelCommentIcon.title = '收起调整框，回到气泡'
  panelCommentIcon.setAttribute('aria-label', '收起调整框，回到气泡')
  panelCommentIcon.appendChild(icon([
    { d: 'M4 8h9M17 8h3M4 16h3M11 16h9' },
    { circle: ['15', '8', '2.1'] },
    { circle: ['9', '16', '2.1'] },
  ]))
  panelCommentWrap.appendChild(panelCommentIcon)
  panelCommentIcon.addEventListener('click', function (event) {
    event.preventDefault()
    event.stopPropagation()
    foldPanelToBubble()
  })
  var panelComment = document.createElement('textarea')
  panelComment.className = 'pcomment'
  panelComment.rows = 1
  panelComment.placeholder = '描述这一处要改什么…'
  panelCommentWrap.appendChild(panelComment)
  var panelFoot = document.createElement('div')
  panelFoot.className = 'pfoot'
  var cancelPanelButton = document.createElement('button')
  cancelPanelButton.className = 'btn'
  cancelPanelButton.textContent = '取消'
  var savePanelButton = document.createElement('button')
  savePanelButton.className = 'btn dark psave'
  savePanelButton.textContent = '✓'
  savePanelButton.title = '保存这次修改'
  panelFoot.appendChild(cancelPanelButton)
  panelFoot.appendChild(savePanelButton)
  // Codex 的顺序：评论输入框在最上，元素标识行（兼拖动把手）其次，属性列表再往下。
  panel.appendChild(panelCommentWrap)
  panel.appendChild(panelHead)
  panel.appendChild(panelScroll)
  panel.appendChild(panelFoot)
  shadow.appendChild(panel)

  // ---------------------------------------------------------------- real scrollbars
  /* 评论框和调整区域的滚动条是自己做的：浏览器那条只是换了皮肤，箭头不是按钮，鼠标移上去
     也还是输入光标。这里用真实的按钮和滑块去驱动原来那个容器滚动，滚轮和键盘照常可用。 */
  var scrollBars = []

  function inScrollBar(node) {
    for (var cur = node; cur; cur = cur.parentNode) {
      if (cur.className && String(cur.className).indexOf('xbar') !== -1) return true
    }
    return false
  }

  /* 滑块位置只用缓存里的尺寸算，滚动过程中不再量几何：滚动帧里只写一次 transform。 */
  function paintThumb(state) {
    var m = state.m
    if (!m || !m.shown) return
    var top = Number(state.scroller.scrollTop) || 0
    var y = m.range > 0 ? (top / m.range) * (m.track - m.size) : 0
    y = Math.round(y * 10) / 10
    if (m.paintedY === y) return
    m.paintedY = y
    state.thumb.style.transform = 'translate3d(0,' + y + 'px,0)'
  }

  function syncScrollBar(state) {
    try {
      if (state.host.style.display === 'none') {
        state.bar.className = state.thin ? 'xbar thin' : 'xbar'
        state.m = null
        return
      }
      var box = state.scroller
      var scroll = Number(box.scrollHeight) || 0
      var client = Number(box.clientHeight) || 0
      var rect = box.getBoundingClientRect()
      var hostRect = state.host.getBoundingClientRect()
      // 只多出一两个像素（输入框量高度时的零头）不算能滚动，不显示。
      var shown = scroll - client > 4 && rect.height > 0 && hostRect.height > 0
        && box.style.display !== 'none' && state.host.style.display !== 'none'
      var base = state.thin ? 'xbar thin' : 'xbar'
      if (!shown) {
        state.bar.className = base
        state.m = null
        return
      }
      state.bar.className = base + ' show'
    var width = state.thin ? 7 : 9
      state.bar.style.top = (rect.top - hostRect.top) + 'px'
      state.bar.style.height = rect.height + 'px'
      state.bar.style.left = (rect.left - hostRect.left + rect.width - width) + 'px'
      var range = scroll - client
      var track = Math.max(0, rect.height - 6)
      var size = Math.max(state.thin ? 16 : 20, Math.round(track * client / scroll))
      if (size > track) size = track
      var prev = state.m
      state.m = {
        shown: true,
        range: range,
        track: track,
        size: size,
        paintedY: prev && prev.size === size ? prev.paintedY : null,
      }
      if (!prev || prev.size !== size) state.thumb.style.height = size + 'px'
      paintThumb(state)
    } catch (error) {
      /* 量不到尺寸（隐藏中、冒烟的假 DOM）就先不显示 */
    }
  }

  function syncScrollBars() {
    for (var i = 0; i < scrollBars.length; i += 1) syncScrollBar(scrollBars[i])
  }

  function makeScrollBar(scroller, host, thin) {
    var bar = document.createElement('div')
    bar.className = thin ? 'xbar thin' : 'xbar'
    bar.setAttribute('aria-hidden', 'true')
    var track = document.createElement('div')
    track.className = 'xtrack'
    var thumb = document.createElement('div')
    thumb.className = 'xthumb'
    track.appendChild(thumb)
    bar.appendChild(track)
    host.appendChild(bar)

    var state = { bar: bar, track: track, thumb: thumb, scroller: scroller, host: host, thin: !!thin }
    scrollBars.push(state)

    function range() {
      return Math.max(0, (Number(scroller.scrollHeight) || 0) - (Number(scroller.clientHeight) || 0))
    }

    // 滑块可以拖着走。
    var drag = null
    thumb.addEventListener('pointerdown', function (event) {
      event.preventDefault()
      event.stopPropagation()
      drag = {
        y: event.clientY,
        top: Number(scroller.scrollTop) || 0,
        range: range(),
        travel: Math.max(1, (track.clientHeight || 0) - (thumb.offsetHeight || 0)),
      }
      if (typeof thumb.classList.add === 'function') thumb.classList.add('drag')
      if (typeof thumb.setPointerCapture === 'function') {
        try { thumb.setPointerCapture(event.pointerId) } catch (error) { /* 没有指针编号也能拖 */ }
      }
    })
    thumb.addEventListener('pointermove', function (event) {
      if (!drag) return
      scroller.scrollTop = drag.top + ((event.clientY - drag.y) / drag.travel) * drag.range
    })
    function drop() {
      drag = null
      if (typeof thumb.classList.remove === 'function') thumb.classList.remove('drag')
    }
    thumb.addEventListener('pointerup', drop)
    thumb.addEventListener('pointercancel', drop)

    // 点滑块以外的轨道：翻过一屏的方向跳过去。
    track.addEventListener('pointerdown', function (event) {
      if (event.target !== track) return
      event.preventDefault()
      var rect = track.getBoundingClientRect()
      var size = thumb.offsetHeight || 20
      var ratio = (event.clientY - rect.top - size / 2) / Math.max(1, (rect.height || 1) - size)
      scroller.scrollTop = Math.max(0, Math.min(1, ratio)) * range()
    })

    // 焦点留在评论框里：点滚动条不抢焦点，点完还能接着打字。
    bar.addEventListener('pointerdown', function (event) { event.preventDefault() })
    bar.addEventListener('wheel', function (event) {
      var m = state.m
      if (!m || m.range <= 0) return
      event.preventDefault()
      scroller.scrollTop += event.deltaY
    }, { passive: false })
    /* 滚动事件每帧可能来好几个：合并到下一帧，只按缓存尺寸重画滑块，不读几何。 */
    var paintQueued = false
    scroller.addEventListener('scroll', function () {
      if (paintQueued) return
      paintQueued = true
      nextFrame(function () {
        paintQueued = false
        var m = state.m
        if (!m) { syncScrollBar(state); return }
        // 纯滚动时布局是干净的，读这两个高度不触发重排；只有内容/容器尺寸变了才重新量一次。
        var scroll = Number(scroller.scrollHeight) || 0
        var client = Number(scroller.clientHeight) || 0
        if (scroll - client !== m.range) { syncScrollBar(state); return }
        paintThumb(state)
      })
    })
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', drop)
    return state
  }

  makeScrollBar(panelScroll, panel, false)
  makeScrollBar(panelComment, panelCommentWrap, true)
  makeScrollBar(commentInput, bubble, true)

  // ---------------------------------------------------------------- helpers

  function inOverlay(event) {
    if (typeof event.composedPath === 'function') return event.composedPath().indexOf(host) !== -1
    return event.target === host
  }

  function toast(text, bad) {
    var node = document.createElement('div')
    node.className = bad ? 'toast bad' : 'toast'
    node.textContent = text
    toasts.appendChild(node)
    setTimeout(function () {
      node.className = (bad ? 'toast bad out' : 'toast out')
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node)
      }, 140)
    }, bad ? 4000 : 2400)
  }

  function esc(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(value)
    return String(value).replace(/[^a-zA-Z0-9_-]/g, '\\$&')
  }

  function selectorFor(el) {
    if (!el || el.nodeType !== 1) return ''
    // The element may live in a same-origin frame: uniqueness and the body to stop at are its own document's.
    var doc = docOf(el)
    if (el.id) {
      var byId = '#' + esc(el.id)
      try {
        if (doc.querySelectorAll(byId).length === 1) return byId
      } catch (error) { /* an id with odd characters still falls through to the path */ }
    }
    var parts = []
    var node = el
    while (node && node.nodeType === 1 && parts.length < 7) {
      var piece = node.tagName.toLowerCase()
      var classes = Array.prototype.slice.call(node.classList || []).filter(function (name) {
        return name.length < 40 && !/^(is-|has-|active$|open$|hover)/.test(name)
      }).slice(0, 2)
      if (classes.length > 0) piece += classes.map(function (name) { return '.' + esc(name) }).join('')
      if (node.id) {
        piece = '#' + esc(node.id)
        parts.unshift(piece)
        break
      }
      var parent = node.parentElement
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (child) {
          return child.tagName === node.tagName
        })
        if (same.length > 1) piece += ':nth-of-type(' + (same.indexOf(node) + 1) + ')'
      }
      parts.unshift(piece)
      if (!parent || parent === doc.body || parent === doc.documentElement) {
        parts.unshift('body')
        break
      }
      node = parent
    }
    return parts.join(' > ')
  }

  function sourceHint(el) {
    var hints = []
    var attributes = ['data-source', 'data-inspector-relative-path', 'data-file', 'data-loc', 'data-component', 'data-testid']
    for (var i = 0; i < attributes.length; i += 1) {
      var value = el.getAttribute && el.getAttribute(attributes[i])
      if (value) hints.push(attributes[i] + '=' + value)
    }
    try {
      var fiberKey = Object.keys(el).filter(function (key) { return key.indexOf('__reactFiber$') === 0 })[0]
      if (fiberKey) {
        var fiber = el[fiberKey]
        var hops = 0
        var names = []
        while (fiber && hops < 40) {
          var source = fiber._debugSource
          if (source && source.fileName) {
            hints.push('react ' + source.fileName + ':' + source.lineNumber + ':' + source.columnNumber)
            break
          }
          var owner = fiber._debugOwner
          if (owner && owner.type && typeof owner.type.name === 'string' && names.length < 3) names.push(owner.type.name)
          fiber = fiber.return
          hops += 1
        }
        if (names.length > 0) hints.push('react-comp ' + names.join(' < '))
      }
    } catch (error) { /* production React has no dev source */ }
    try {
      var vue = el.__vueParentComponent
      if (vue && vue.type && vue.type.__file) hints.push('vue ' + vue.type.__file + (vue.type.__name ? ' (' + vue.type.__name + ')' : ''))
    } catch (error) { /* not a Vue app */ }
    try {
      var svelteKey = Object.keys(el).filter(function (key) { return /__svelte_meta|__svelte/.test(key) })[0]
      if (svelteKey) {
        var meta = el[svelteKey]
        if (meta && meta.loc && meta.loc.file) hints.push('svelte ' + meta.loc.file + ':' + meta.loc.line)
      }
    } catch (error) { /* not a Svelte app */ }
    return hints.join(' | ')
  }

  function ancestorChain(el) {
    var chain = []
    var node = el.parentElement
    while (node && node.nodeType === 1 && chain.length < 4) {
      var piece = node.tagName.toLowerCase()
      if (node.id) piece += '#' + node.id
      var cls = Array.prototype.slice.call(node.classList || []).slice(0, 3)
      if (cls.length > 0) piece += '.' + cls.join('.')
      chain.push(piece)
      node = node.parentElement
    }
    return chain.reverse().join(' > ')
  }

  function describe(el) {
    var rect = boxOf(el)
    var computed = window.getComputedStyle(el)
    var wanted = ['display', 'position', 'color', 'background-color', 'background-image', 'font-size',
      'font-weight', 'line-height', 'letter-spacing', 'padding', 'margin', 'border', 'border-radius',
      'box-shadow', 'width', 'height', 'gap', 'flex-direction', 'grid-template-columns', 'opacity', 'text-align']
    var styles = {}
    for (var i = 0; i < wanted.length; i += 1) {
      var value = computed.getPropertyValue(wanted[i])
      if (value && value !== 'none' && value !== 'normal' && value !== 'auto' && value !== '0px' && value !== 'rgba(0, 0, 0, 0)') {
        styles[wanted[i]] = value
      }
    }
    var text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240)
    return {
      page: location.href,
      pageTitle: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      selector: selectorFor(el),
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      classes: Array.prototype.slice.call(el.classList || []).join(' '),
      role: el.getAttribute ? el.getAttribute('role') || '' : '',
      text: text,
      outerHTML: String(el.outerHTML || '').slice(0, 2000),
      styles: styles,
      rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
      source: sourceHint(el),
      ancestors: ancestorChain(el),
      // Set when the element lives in a same-origin <iframe>: the selector is relative to it.
      frame: frameInfoOf(el),
      pickedAt: new Date().toISOString(),
    }
  }

  /* 整页批注：不挂在某个元素上，挂在页面上。字段与 describe() 对齐，模型看到的形状不变。 */
  function describePage() {
    return {
      scope: 'page',
      page: location.href,
      pageTitle: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      selector: '',
      tag: 'page',
      id: '',
      classes: '',
      role: '',
      text: String(document.title || '').slice(0, 240),
      outerHTML: '',
      styles: {},
      rect: { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight },
      source: '',
      ancestors: '',
      frame: null,
      pickedAt: new Date().toISOString(),
    }
  }

  /* Shift+拖拽框出来的区域：它不属于某个元素，说的是一片地方。 */
  function describeRegion(region) {
    var rect = region || { left: 0, top: 0, width: 0, height: 0 }
    var hits = regionElements(rect)
    return {
      scope: 'region',
      page: location.href,
      pageTitle: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      selector: '',
      tag: 'region',
      id: '',
      classes: '',
      role: '',
      text: regionText(hits),
      outerHTML: '',
      styles: {},
      rect: {
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        right: Math.round(rect.left + rect.width),
        bottom: Math.round(rect.top + rect.height),
      },
      source: '',
      ancestors: regionAncestors(hits),
      frame: null,
      pickedAt: new Date().toISOString(),
    }
  }

  /* 区域里到底压着哪些元素：四个角加中心取一次，去重后留前 6 个。 */
  function regionElements(rect) {
    var points = [
      [rect.left + rect.width / 2, rect.top + rect.height / 2],
      [rect.left + 2, rect.top + 2],
      [rect.left + rect.width - 2, rect.top + 2],
      [rect.left + 2, rect.top + rect.height - 2],
      [rect.left + rect.width - 2, rect.top + rect.height - 2],
    ]
    var seen = []
    for (var i = 0; i < points.length; i += 1) {
      var list = []
      try {
        list = document.elementsFromPoint(points[i][0], points[i][1]) || []
      } catch (error) {
        list = []
      }
      for (var j = 0; j < list.length; j += 1) {
        var el = list[j]
        if (!el || el.nodeType !== 1 || el === host) continue
        if (el === document.documentElement || el === document.body) continue
        // <style>/<script> text is page machinery, not what the user framed: it used to land in
        // the region summary as raw CSS ("@media (min--moz-device-pixel-ratio: ...").
        var tag = String(el.tagName || '').toLowerCase()
        if (tag === 'style' || tag === 'script' || tag === 'noscript' || tag === 'template' || tag === 'head') continue
        if (el.closest && el.closest('style,script,noscript,template')) continue
        if (el.closest && el.closest('[data-dsh-element-ref]')) continue
        if (seen.indexOf(el) === -1) seen.push(el)
      }
    }
    return seen.slice(0, 6)
  }

  function regionText(hits) {
    var parts = []
    for (var i = 0; i < hits.length; i += 1) {
      // originalCopy() is null for anything with child elements (only leaf text is editable);
      // a region nearly always contains a container, so fall back to its text instead of throwing.
      // innerText reads the way a person reads the box (spaces between siblings); textContent
      // glues sibling words together.
      var raw = originalCopy(hits[i])
      if (raw == null) raw = hits[i].innerText || hits[i].textContent || ''
      var text = String(raw).replace(/\s+/g, ' ').trim()
      if (!text || parts.indexOf(text) !== -1) continue
      parts.push(text)
      if (parts.join(' | ').length > 240) break
    }
    return parts.join(' | ').slice(0, 300)
  }

  function regionAncestors(hits) {
    var out = []
    for (var i = 0; i < hits.length; i += 1) {
      var base = hits[i].parentElement
      if (!base) continue
      var tag = base.tagName.toLowerCase()
      if (out.indexOf(tag) === -1) out.push(tag)
    }
    return out.join(' > ').slice(0, 180)
  }

  /* 点空白处（body/html）说的是「这一页」，不是 body 这个标签。 */
  function isPageTarget(el) {
    return el === document.body || el === document.documentElement
  }

  /* 框选时记下的是视口坐标；换成页面坐标，滚动时那条框才不会飘到别处去。 */
  function regionPageOf(region) {
    if (!region) return null
    return {
      left: region.left + (window.scrollX || 0),
      top: region.top + (window.scrollY || 0),
      width: region.width,
      height: region.height,
    }
  }

  /* 整页与区域批注都钉在点下去（或框出来）的位置：它们没有自己的元素框。 */
  function pinnedScope(mark) {
    return !!mark && !!mark.pin && (mark.scope === 'page' || mark.scope === 'region')
  }

  /* 高亮框此刻画的是什么。元素、框、标签、标签位置全一样就不再碰样式：
   * 指针停在原处时每帧调用 paint 也什么都不做，不产生布局和重绘。 */
  var painted = { el: null, box: '', label: '', tagLeft: 0, tagTop: 0, tagWidth: 0 }

  function paint(el) {
    if (!el || el === host || !el.isConnected || suppressOutline) {
      if (painted.el) painted = { el: null, box: '', label: '', tagLeft: 0, tagTop: 0, tagWidth: 0 }
      outline.style.display = 'none'
      tagEl.style.display = 'none'
      return
    }
    var rect = boxOf(el)
    var height = Math.max(rect.height, 0)
    var label = el.tagName.toLowerCase()
    if (el.id) label += '#' + el.id
    var cls = Array.prototype.slice.call(el.classList || []).slice(0, 2)
    if (cls.length > 0) label += '.' + cls.join('.')
    var named = annotatableOf(el)
    if (named && named.el === el && named.name) label = '「' + named.name + '」 ' + label
    var tagTop = rect.top - 22
    if (tagTop < 2) tagTop = rect.top + height + 2
    var tagLeft = Math.max(2, rect.left)
    var tagWidth = Math.max(120, window.innerWidth - rect.left - 12)
    /* 2px 的框画在元素外面：元素自己画的 border 一点都不会被盖住。 */
    var box = (rect.left - 2) + ',' + (rect.top - 2) + ',' + (Math.max(rect.width, 0) + 4) + ',' + (height + 4)
    if (painted.el === el && painted.box === box && painted.label === label
      && painted.tagLeft === tagLeft && painted.tagTop === tagTop && painted.tagWidth === tagWidth) return
    painted = { el: el, box: box, label: label, tagLeft: tagLeft, tagTop: tagTop, tagWidth: tagWidth }
    outline.style.display = 'block'
    outline.style.left = rect.left - 2 + 'px'
    outline.style.top = rect.top - 2 + 'px'
    outline.style.width = Math.max(rect.width, 0) + 4 + 'px'
    outline.style.height = height + 4 + 'px'
    tagEl.style.display = 'block'
    tagEl.textContent = label
    tagEl.style.left = tagLeft + 'px'
    tagEl.style.top = tagTop + 'px'
    tagEl.style.maxWidth = tagWidth + 'px'
  }

  /* ---------------------------------------------------------------- 站点自定义选取目标
   * 页面可以把一块区域标成容器、把里面的某些后代标成可选对象（和 Codex 的
   * oai-annotation-container / oai-annotatable 同一套语义，属性名两种都认）：
   *   <article data-dsh-annotation-container>
   *     <svg data-dsh-annotatable="销量图"></svg>
   *     <p>…</p>
   *   </article>
   * 鼠标落在 svg 里的任何 path 上，选中的都是「销量图」这一个对象，而不是 path。
   * 只有 annotatable、外面没有容器：不算（避免一个属性把整站的选择行为改掉）。
   */
  var CONTAINER_ATTRS = ['data-dsh-annotation-container', 'oai-annotation-container']
  var ANNOTATABLE_ATTRS = ['data-dsh-annotatable', 'oai-annotatable']

  function attrOf(el, names) {
    if (!el || typeof el.hasAttribute !== 'function') return ''
    for (var i = 0; i < names.length; i += 1) {
      if (el.hasAttribute(names[i])) return names[i]
    }
    return ''
  }

  function annotatableOf(el) {
    var node = el
    var found = null
    var hops = 0
    while (node && node.nodeType === 1 && hops < 24) {
      if (!found) {
        var name = attrOf(node, ANNOTATABLE_ATTRS)
        if (name) found = { el: node, name: String(node.getAttribute(name) || '').trim() }
      }
      if (attrOf(node, CONTAINER_ATTRS)) return found
      node = node.parentElement
      hops += 1
    }
    return null
  }

  /** What a click on `target` means. Shift still walks one level up from whatever was resolved. */
  function resolveTarget(target, shift) {
    var custom = annotatableOf(target)
    var el = custom ? custom.el : target
    var name = custom ? custom.name : ''
    // Shift on a named object = the object's parent, as an ordinary element again.
    if (shift && el.parentElement) {
      el = el.parentElement
      name = ''
    }
    return { el: el, name: name }
  }

  /* ---------------------------------------------------------------- 同源 iframe
   * 右栏里的页面常把真正的组件放在 <iframe> 里（Storybook 的 story、文档站的 demo）。
   * 同源框架里的元素事件不会冒到顶层文档，所以同一套监听也要挂进它的文档；坐标按框架在
   * 顶层页面里的位置换算，标号、高亮、气泡仍然画在顶层。跨域框架读不到文档，只能选到
   * <iframe> 元素本身（和浏览器一致）。
   */
  function frameElementOf(doc) {
    try { return doc && doc.defaultView && doc.defaultView.frameElement ? doc.defaultView.frameElement : null } catch (error) { return null }
  }

  function docOf(el) {
    return (el && el.ownerDocument) || document
  }

  /** Where the viewport of el's document sits in the top page (0,0 for the top page itself). */
  function offsetOf(el) {
    var x = 0
    var y = 0
    var doc = docOf(el)
    var hops = 0
    while (doc && doc !== document && hops < 4) {
      var frame = frameElementOf(doc)
      if (!frame) break
      var rect = frame.getBoundingClientRect()
      x += rect.left + (frame.clientLeft || 0)
      y += rect.top + (frame.clientTop || 0)
      doc = frame.ownerDocument
      hops += 1
    }
    return { x: x, y: y }
  }

  /** The element's box in top-page coordinates: every overlay we draw lives there. */
  function boxOf(el) {
    var rect = el.getBoundingClientRect()
    var off = offsetOf(el)
    if (!off.x && !off.y) return rect
    return {
      x: rect.x + off.x, y: rect.y + off.y,
      left: rect.left + off.x, top: rect.top + off.y,
      right: rect.right + off.x, bottom: rect.bottom + off.y,
      width: rect.width, height: rect.height,
    }
  }

  /** A click point translated into top-page coordinates (region boxes are drawn up there). */
  function topPoint(event) {
    var off = offsetOf(event.target && event.target.nodeType === 1 ? event.target : null)
    return { x: event.clientX + off.x, y: event.clientY + off.y }
  }

  /* ---------------------------------------------------------------- 悬停高亮的节奏
   * 指针位置先记下来，命中测试和重绘合到下一帧做一次：鼠标划过一串元素时不会每个
   * mousemove 都读一次布局、写一遍样式。
   *
   * 另一个麻烦是「缝隙」：两个卡片之间那 18px 里，指针下面只有它们共同的父网格。
   * 高亮要是照实画过去，就会在卡片之间闪一下整块网格。所以离开一个小元素、落到一个
   * 明显更大的祖先容器上时，先按住原来的高亮：指针停住（真在看容器）或确实走出一段
   * 距离（真在容器里穿行）才切过去。
   */
  var pointerAt = null
  var hoverFrame = 0
  var hoverTimer = 0
  var hoverPending = null
  var chaseFrame = 0
  var chaseUntil = 0
  var HOVER_HOLD_MS = 110
  var HOVER_HOLD_SPAN = 120
  var HOVER_CHASE_MS = 220

  function nowMs() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()
  }

  /* 一帧之后再算。没有 rAF 的环境（测试里的假 DOM）直接算，行为退回同步。 */
  function nextFrame(run) {
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(run)
    run()
    return 0
  }

  function cancelFrame(id) {
    if (id && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id)
  }

  function containsNode(outer, inner) {
    if (!outer || !inner) return false
    if (typeof outer.contains === 'function') return outer.contains(inner)
    var node = inner
    var hops = 0
    while (node && hops < 64) {
      if (node === outer) return true
      node = node.parentElement
      hops += 1
    }
    return false
  }

  /** 这次切换是不是「离开小元素、落到一个更大的祖先容器上」——那种切换才值得等一下。 */
  function waitingSwitch(prev, next) {
    if (!prev || !next || prev === next) return false
    if (!prev.isConnected || !next.isConnected) return false
    if (containsNode(prev, next)) return false
    if (!containsNode(next, prev)) return false
    var a = boxOf(prev)
    var b = boxOf(next)
    var areaA = Math.max(0, a.width) * Math.max(0, a.height)
    var areaB = Math.max(0, b.width) * Math.max(0, b.height)
    return areaB > areaA * 1.75 + 24
  }

  /** 指针在当前位置停了多久（毫秒）。停住才算「有意停留」，慢速滑过不算。 */
  function stillFor() {
    if (!pointerAt || typeof pointerAt.since !== 'number') return 0
    return Math.max(0, nowMs() - pointerAt.since)
  }

  function clearHoverPending() {
    hoverPending = null
    if (hoverTimer) {
      clearTimeout(hoverTimer)
      hoverTimer = 0
    }
  }

  /** 切换之后的一小段时间里继续贴着元素重画：卡片的抬升/放大过渡有 200ms，框得跟着走。 */
  function chaseOutline() {
    if (activeMark) return
    // 没有 rAF 就没有「动画帧」这回事：一次画到位就够了。
    if (typeof requestAnimationFrame !== 'function') return
    var until = nowMs() + HOVER_CHASE_MS
    if (until > chaseUntil) chaseUntil = until
    if (chaseFrame) return
    var step = function () {
      chaseFrame = 0
      if (!hovered || activeMark) return
      paint(hovered)
      if (nowMs() < chaseUntil) chaseFrame = nextFrame(step)
    }
    chaseFrame = nextFrame(step)
  }

  function commitHover(el) {
    hovered = el
    if (!activeMark) paint(el)
    chaseOutline()
  }

  function dropHover() {
    clearHoverPending()
    hovered = null
    if (!activeMark) paint(null)
  }

  /** 指针下面到底是什么，决定了亮谁；等一等还是立刻切，都在这里收口。 */
  function settleHover(target) {
    if (!target) {
      dropHover()
      return
    }
    if (target === hovered) {
      clearHoverPending()
      return
    }
    if (!waitingSwitch(hovered, target)) {
      clearHoverPending()
      commitHover(target)
      return
    }
    // 越过间隙落到外面的大容器上：先别切，等指针停住再说。慢慢划过时
    // 指针一直在动，这里会一直往后续，高亮就停在原来那个对象上不闪。
    var still = stillFor()
    if (still >= HOVER_HOLD_MS) {
      clearHoverPending()
      commitHover(target)
      return
    }
    if (!hoverPending || hoverPending.el !== target) {
      clearHoverPending()
      hoverPending = { el: target, since: nowMs(), x: pointerAt ? pointerAt.x : 0, y: pointerAt ? pointerAt.y : 0 }
    } else if (pointerAt) {
      // 真走出去了（不是两像素的缝隙）：走够一段距离就认账，别让框黏着不走。
      var dx = pointerAt.x - hoverPending.x
      var dy = pointerAt.y - hoverPending.y
      if (dx * dx + dy * dy >= HOVER_HOLD_SPAN * HOVER_HOLD_SPAN) {
        clearHoverPending()
        commitHover(target)
        return
      }
    }
    chaseOutline()
    scheduleHoverCheck(Math.max(24, HOVER_HOLD_MS - still + 16))
  }

  /* 指针停住时没有 mousemove：到点以后自己再看一眼（页面可能在这期间动过）。 */
  function scheduleHoverCheck(delay) {
    if (hoverTimer) return
    hoverTimer = setTimeout(function () {
      hoverTimer = 0
      if (!hoverPending) return
      scheduleHover()
    }, delay)
  }

  function scheduleHover() {
    if (hoverFrame || !pointerAt || !active) return
    hoverFrame = nextFrame(runHover)
  }

  function runHover() {
    hoverFrame = 0
    var pointer = pointerAt
    if (!pointer || !active) return
    var target = null
    try { target = pointer.doc.elementFromPoint(pointer.x, pointer.y) } catch (error) { target = null }
    target = coverTarget(target) || target
    if (!target || target === host) {
      dropHover()
      return
    }
    // The outline hugs the object the click would select: a whole card when the page named it.
    settleHover(resolveTarget(target, false).el || target)
  }

  /* 滚动时高亮要立刻跟住元素，80ms 的过渡只会让它晚一拍：先收起来，停手再放回去。 */
  var scrollQuietTimer = 0

  function followScroll() {
    if (outline.style.transition !== 'none') {
      outline.style.transition = 'none'
      tagEl.style.transition = 'none'
    }
    if (scrollQuietTimer) clearTimeout(scrollQuietTimer)
    scrollQuietTimer = setTimeout(function () {
      scrollQuietTimer = 0
      outline.style.transition = ''
      tagEl.style.transition = ''
    }, 160)
  }

  /** A blank click inside a frame means the frame itself, not "the whole page". */
  function frameHostOf(el) {
    var doc = docOf(el)
    if (doc === document) return null
    if (el !== doc.body && el !== doc.documentElement) return null
    return frameElementOf(doc)
  }

  /** The <iframe> an element lives in, described for the model: the inner selector is only
   *  meaningful together with it. */
  function frameInfoOf(el) {
    var doc = docOf(el)
    if (doc === document) return null
    var frame = frameElementOf(doc)
    if (!frame) return null
    var info = {
      selector: selectorFor(frame),
      page: '',
      title: doc.title || '',
      src: String(frame.getAttribute('src') || ''),
    }
    try { info.page = String(doc.location && doc.location.href || '') } catch (error) { info.page = '' }
    return info
  }

  function clamp(value, min, max) {
    if (max < min) return min
    return Math.min(Math.max(value, min), max)
  }

  // 评论框随内容长高，最多 9 行；气泡和面板共用同一条规则。
  var COMMENT_LINES = 9
  var COMMENT_FALLBACK_MAX = 180

  /** 当前输入框的字号和行高：上限按「9 × 行高 + 内边距」算，换主题也不会多出一行。 */
  function commentMetrics(box) {
    try {
      var view = box.ownerDocument && box.ownerDocument.defaultView
      var style = view && view.getComputedStyle ? view.getComputedStyle(box) : null
      if (!style) return null
      var line = parseFloat(style.lineHeight)
      if (!isFinite(line) || line <= 0) line = 20
      var pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
      return { line: line, pad: pad }
    } catch (error) {
      return null
    }
  }

  /**
   * 让多行输入框跟着内容长高：最多 9 行；`room` 是视口/容器还能给的高度。
   * 空间不够时先缩输入框（改为内部滚动），保证气泡和面板本身始终从锚点向下长，
   * 不会反过来把上边缘往上顶。量不到（冒烟假 DOM、隐藏状态）就退回 CSS 默认值。
   */
  /* 上一次量到的「内容自然高度」：文字和可用宽度都没变就直接复用。
     量高度本身要先把框放回 auto 再读 scrollHeight（两次强制重排），面板每 300ms 的
     布局、滚动事件都会走到这里；复用之后滚动时基本不再触发重排。 */
  var commentMeasures = []

  function fitCommentBox(box, room) {
    try {
      if (!box || !box.style) return 0
      var metrics = commentMetrics(box)
      var key = String(box.value == null ? '' : box.value) + '@' + (Number(box.clientWidth) || 0) + ':' + (metrics ? metrics.line : 0)
      var entry = null
      for (var i = 0; i < commentMeasures.length; i += 1) if (commentMeasures[i].box === box) entry = commentMeasures[i]
      var cached = !!entry && entry.key === key
      var scroll = cached ? entry.scroll : 0
      if (!cached) {
        /* 先把高度放回 auto 再量：输入框自己就是那个盒子，带着旧高度去量，
           scrollHeight 永远不小于当前高度，文字删短后框就回缩不了。 */
        box.style.height = 'auto'
        scroll = Number(box.scrollHeight) || 0
        if (entry) {
          entry.key = key
          entry.scroll = scroll
        } else if (commentMeasures.length < 3) {
          commentMeasures.push({ box: box, key: key, scroll: scroll })
        }
      }
      if (scroll <= 0) return 0
      var max = metrics ? Math.round(metrics.line * COMMENT_LINES + metrics.pad) : COMMENT_FALLBACK_MAX
      if (room && room > 0 && room < max) max = Math.floor(room)
      if (max < 34) max = 34
      var height = Math.min(scroll, max)
      if (box.style.height !== height + 'px') box.style.height = height + 'px'
      var overflow = scroll > height ? 'auto' : 'hidden'
      if (box.style.overflowY !== overflow) box.style.overflowY = overflow
      return height
    } catch (error) {
      return 0
    }
  }

  function fitBubbleComment(room) {
    var height = fitCommentBox(commentInput, room ? room - 52 : 0)
    if (bubble && bubble.classList && typeof bubble.classList.toggle === 'function') {
      bubble.classList.toggle('tall', height > 30)
    }
    return height
  }

  /* 评论框以外的部分（区块内边距、标题行、底部按钮、调整区域）在面板里至少占这么多。
     99 = 76 + 23，沿用评论框还不会长高时的分配：评论框最多 76px，加上下内边距。 */
  var PANEL_FIXED = 99

  /**
   * 面板里评论框长高时，面板的上限跟着加同样多：多出来的高度落在面板上，下面的
   * 调整区域保持原来的高度，不会被评论框挤没。只有视口放不下时才轮到调整区域让位。
   * 不传 `room`（输入时、打开面板时）就按面板当前的位置重新算一次。
   */
  function fitPanelComment(room, pinned) {
    var viewport = window.innerHeight || 0
    var cssLimit = Math.min((viewport || 720) * 0.48, 360)
    if (!room || room <= 0) {
      var top = parseFloat(panel && panel.style && panel.style.top) || 8
      room = Math.max(120, viewport - 8 - top)
    }
    /* 量评论框时会把它的高度临时放回 auto（fitCommentBox 里那一行），面板里的调整区域
       在这一拍会跟着长高，浏览器随之把它的滚动位置夹到新的上限；评论框量完恢复后，
       滚动位置不会自己回来，表现就是“调整区域滑不到底”。量之前记下位置，量完放回去。 */
    if (pinned == null) pinned = panelScroll ? Math.max(0, Number(panelScroll.scrollTop) || 0) : 0
    var natural = fitCommentBox(panelComment, 0)
    var limit = Math.min(cssLimit, room) + Math.max(0, natural - 36)
    limit = Math.min(limit, room)
    panel.style.maxHeight = limit + 'px'
    var reserve = cssLimit - PANEL_FIXED
    var cap = limit - reserve
    if (cap < 34) cap = Math.max(34, limit - 210)
    var height = fitCommentBox(panelComment, cap > 0 ? cap : 0)
    /* 面板自己被压扁时（内容比 max-height 还高，属性区会被页脚盖住）：评论框再收一档，
       保证调整区域始终有地方待。常规路径下这里不会触发。 */
    var squash = panel.scrollHeight - panel.offsetHeight
    if (squash > 1 && height > 34) {
      var next = Math.max(34, height - squash - 2)
      if (next < height) height = fitCommentBox(panelComment, next)
    }
    restorePanelScroll(pinned)
    return height
  }

  /** 把调整区域的滚动位置放回量评论框之前的样子（内容变短时收到新的上限）。 */
  function restorePanelScroll(pinned) {
    if (!panelScroll || !pinned) return
    var max = Math.max(0, panelScroll.scrollHeight - panelScroll.clientHeight)
    var target = Math.min(pinned, max)
    if (Math.abs((Number(panelScroll.scrollTop) || 0) - target) > 0.5) panelScroll.scrollTop = target
  }

  /* 粘贴之后输入框偶尔不回缩：input 事件里量到的高度有时还是粘贴前的排版（先贴长、
     再贴短就会留下一块空白）。稍等一拍再量一次，框的高度始终跟着当前文字走。 */
  var refitTimer = 0
  function refitCommentsSoon() {
    if (refitTimer) clearTimeout(refitTimer)
    refitTimer = setTimeout(function () {
      refitTimer = 0
      if (!activeMark) return
      if (bubble.style.display !== 'none') {
        fitBubbleComment()
        positionBubble(activeMark)
      }
      if (panelOpen) {
        fitPanelComment()
        positionPanel(activeMark)
      }
    }, 80)
  }

  // ---------------------------------------------------------------- style fields

  function cssName(prop) {
    return String(prop).replace(/[A-Z]/g, function (letter) { return '-' + letter.toLowerCase() })
  }

  /* ---------------------------------------------------------------------------
   * Runtime stylesheet.
   *
   * Writing `el.style` loses on pages whose framework owns the style attribute:
   * React/Vue re-render replaces the whole attribute and our declaration is gone,
   * which reads back as "the site locked this edge". So we stop touching the
   * element's own style and keep our declarations in a <style> keyed by a pin
   * attribute (frameworks do not remove attributes they never set).
   * ------------------------------------------------------------------------- */

  var RULE_STYLE_ID = 'element-ref-rules'
  var pinSeq = 0

  function pinOf(mark) {
    if (!mark.pin) {
      pinSeq += 1
      mark.pin = 'p' + pinSeq
    }
    return mark.pin
  }

  function ruleSheet() {
    var node = document.getElementById(RULE_STYLE_ID)
    if (!node) {
      node = document.createElement('style')
      node.id = RULE_STYLE_ID
      var host = document.head || document.documentElement
      if (host) host.appendChild(node)
    }
    return node
  }

  /**
   * 页面自己的值，不是我们的预览值。
   *
   * 撤销要回到"网页原本的样子"：已保存的标注会让预览样式一直挂在页面上，这时
   * `getComputedStyle` 读到的是我们改过的值，种子值一存错，↺ 就会把预览值当成
   * 默认值。读之前先把预览样式表摘下来，读完原样放回。
   */
  function pageStyleValue(el, prop) {
    var sheet = ruleSheet()
    var text = sheet ? sheet.textContent : null
    if (sheet) sheet.textContent = ''
    try {
      var computed = window.getComputedStyle(el)
      return String(computed.getPropertyValue(cssName(prop)) || '').trim()
    } finally {
      if (sheet && text !== null) sheet.textContent = text
    }
  }

  /**
   * Specificity has to beat whatever the page wrote, including `#id ... !important`
   * rules, so the selector repeats a pin attribute and stacks `:not(#x)` four times
   * (that contributes four ID weights without matching anything extra).
   */
  function ruleSelector(mark) {
    var base = '[data-element-ref-pin="' + pinOf(mark) + '"]'
    var boosted = ':not(#dsh-none):not(#dsh-none):not(#dsh-none):not(#dsh-none)' + base + base + base + base
    return boosted
  }

  function renderRules() {
    var lines = []
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (!mark.rules) continue
      var names = Object.keys(mark.rules)
      if (!names.length) continue
      var body = ''
      for (var j = 0; j < names.length; j += 1) {
        body += names[j] + ':' + mark.rules[names[j]] + ' !important;'
      }
      lines.push(ruleSelector(mark) + '{' + body + '}')
    }
    var node = ruleSheet()
    if (node) node.textContent = lines.join('\n')
  }

  function writeRule(mark, name, value) {
    if (!mark) return
    if (!mark.rules) mark.rules = {}
    if (value === '' || value == null) delete mark.rules[name]
    else mark.rules[name] = String(value)
    if (Object.keys(mark.rules).length) {
      try { mark.el.setAttribute('data-element-ref-pin', pinOf(mark)) } catch (error) { /* ignore */ }
    } else {
      try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) { /* ignore */ }
    }
    renderRules()
  }

  function dropRules(mark) {
    if (!mark) return
    mark.rules = {}
    try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) { /* ignore */ }
    renderRules()
  }

  /**
   * Write one inline declaration, remembering what the page itself had there first.
   *
   * "默认" means "回到页面原本的样子", and the page's original may be an inline value we are about
   * to overwrite (a hero title with `font-size:64px` written inline, say). Deleting the property
   * would be wrong there: it would drop to the stylesheet instead of the value the page chose.
   */
  function writeStyle(mark, prop, value) {
    writeRule(mark, cssName(prop), value)
  }

  /* 逐边写入：某些站点用 border-top: 0 !important 把单边锁死，
     写 shorthand 会被顶回来，所以四条边各写一次，写完再回读确认。 */
  function writeBorderSide(mark, side, prop, value) {
    writeRule(mark, cssName('border' + side + prop), value)
  }

  var SIDES = ['Top', 'Right', 'Bottom', 'Left']

  /** Undo every border declaration we forced, shorthands included. */
  function clearBorder(mark) {
    if (!mark) return
    if (!mark.rules) mark.rules = {}
    for (var i = 0; i < SIDES.length; i += 1) {
      var side = SIDES[i]
      delete mark.rules['border-' + side.toLowerCase() + '-width']
      delete mark.rules['border-' + side.toLowerCase() + '-style']
      delete mark.rules['border-' + side.toLowerCase() + '-color']
      delete mark.rules['border-' + side.toLowerCase()]
    }
    delete mark.rules['position']
    delete mark.rules['z-index']
    if (!Object.keys(mark.rules).length) {
      try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) { /* ignore */ }
    }
    renderRules()
    mark.__lockWarned = 0
    mark.previewLimits = ''
  }

  /* SVG 内部图形（path、rect、circle…）不渲染 CSS 边框：边框只会画在 <svg> 根上。
     这不是页面锁的，告诉人别等它出现，也告诉模型边框要加在容器上。 */
  function borderUnsupported(el) {
    if (!el || !el.namespaceURI || String(el.namespaceURI).indexOf('svg') === -1) return false
    return el.ownerSVGElement !== undefined && el.ownerSVGElement !== null
  }

  // Named apart from the per-side padding/margin label array below (SIDE_NAMES): two `var` of the
  // same name in one function scope would make the later one win.
  var BORDER_SIDE_NAMES = { top: '上', right: '右', bottom: '下', left: '左' }

  function forceBorder(mark, width, style, colour) {
    for (var i = 0; i < SIDES.length; i += 1) {
      if (width !== undefined) writeBorderSide(mark, SIDES[i], 'Width', width)
      if (style !== undefined) writeBorderSide(mark, SIDES[i], 'Style', style)
      if (colour !== undefined) writeBorderSide(mark, SIDES[i], 'Color', colour)
    }
    // Longhands alone are not always enough: a reset that sets the per-side shorthand
    // (`border-top: 0 !important`) keeps winning on some sites, so write that too.
    if (width !== undefined && style !== undefined) {
      /* Banner images usually carry a gradient overlay on top of them, so their border is
         painted but the top edge stays hidden. Lifting the element above its siblings is
         the only way to see it; both declarations go away with the rules. */
      writeRule(mark, 'position', 'relative')
      writeRule(mark, 'z-index', '5')
    }
    // A shorthand left behind by an earlier width change carries its own colour and, being
    // written last, would paint over the longhand we just set. Drop it so the colour wins.
    if (colour !== undefined) {
      if (!mark.rules) mark.rules = {}
      for (var k = 0; k < SIDES.length; k += 1) delete mark.rules['border' + SIDES[k].toLowerCase()]
    }
    mark.previewLimits = ''
    if (borderUnsupported(mark.el)) {
      mark.previewLimits = 'SVG 内部图形不渲染 CSS 边框：预览里看不到，边框要加在 <svg> 容器上'
      toast('SVG 内部图形不支持 CSS 边框，边框只会画在 <svg> 容器上', true)
      return
    }
    // Verify on the next frame, not synchronously: a site that rewrites the style attribute in
    // its own render pass would otherwise look fine here and still be 0 px on screen.
    if (!width) return
    var want = pxOf(width)
    var target = mark.el
    var check = function () {
      if (!target || !target.isConnected) return
      var locked = []
      var appliedStyle = ''
      try {
        var cs = window.getComputedStyle(target)
        for (var i = 0; i < SIDES.length; i += 1) {
          var side = SIDES[i]
          var applied = cs['border' + side + 'Width']
          appliedStyle = cs['border' + side + 'Style']
          if (want > 0 && pxOf(applied) === 0) locked.push(side.toLowerCase())
        }
      } catch (error) {
        locked = []
      }
      if (locked.length) {
        note('border-locked', {
          want: String(width),
          sides: locked.join(','),
          style: String(appliedStyle),
          tail: String(target.getAttribute('style') || '').slice(-90),
        })
        var names = locked.map(function (side) { return BORDER_SIDE_NAMES[side] || side }).join('、')
        var rest = SIDES.length - locked.length
        mark.previewLimits = '边框预览在' + names + '边被页面样式压住' + (rest ? '，其余 ' + rest + ' 条边已生效' : '')
        if (mark.__lockWarned !== want) {
          mark.__lockWarned = want
          toast('这个元素的' + names + '边被页面样式锁住了' + (rest ? '，其余 ' + rest + ' 条边已生效' : ''), true)
        }
      } else {
        mark.__lockWarned = 0
        mark.previewLimits = ''
      }
    }
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(check)
    else setTimeout(check, 16)
  }

  function pxOf(value) {
    var number = parseFloat(value)
    return Number.isFinite(number) ? number : 0
  }

  // ---------------------------------------------------------------- colour popover
  // The panel owns its colour UI: the OS dialog behind `<input type=color>` looks nothing like the
  // rest of this thing, and it cannot show presets next to a live saturation field.

  function byteOf(value) {
    var number = parseInt(value, 10)
    if (!Number.isFinite(number)) return 0
    return Math.min(255, Math.max(0, number))
  }

  function parseToRgb(value) {
    var raw = String(value == null ? '' : value).trim()
    if (!raw) return null
    var hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(raw)
    if (hex) {
      var body = hex[1]
      if (body.length === 3) body = body[0] + body[0] + body[1] + body[1] + body[2] + body[2]
      var alpha = body.length === 8 ? parseInt(body.slice(6, 8), 16) / 255 : 1
      return {
        r: parseInt(body.slice(0, 2), 16),
        g: parseInt(body.slice(2, 4), 16),
        b: parseInt(body.slice(4, 6), 16),
        a: Math.round(alpha * 1000) / 1000,
      }
    }
    var rgb = /^rgba?\(([^)]+)\)$/i.exec(raw.replace(/\s+/g, ' '))
    if (!rgb) return null
    var parts = rgb[1].split(/[ ,/]+/)
    var kept = []
    for (var i = 0; i < parts.length; i += 1) if (parts[i] !== '') kept.push(parts[i])
    if (kept.length < 3) return null
    var rawAlpha = kept.length > 3 ? parseFloat(kept[3]) : 1
    return {
      r: byteOf(kept[0]),
      g: byteOf(kept[1]),
      b: byteOf(kept[2]),
      a: Number.isFinite(rawAlpha) ? Math.min(1, Math.max(0, rawAlpha)) : 1,
    }
  }

  function hexOf(rgb) {
    function two(value) {
      var out = byteOf(value).toString(16)
      return out.length === 1 ? '0' + out : out
    }
    return '#' + two(rgb.r) + two(rgb.g) + two(rgb.b)
  }

  function hsvOf(rgb) {
    var r = rgb.r / 255
    var g = rgb.g / 255
    var b = rgb.b / 255
    var max = Math.max(r, g, b)
    var min = Math.min(r, g, b)
    var span = max - min
    var hue = 0
    if (span !== 0) {
      if (max === r) hue = ((g - b) / span) % 6
      else if (max === g) hue = (b - r) / span + 2
      else hue = (r - g) / span + 4
      hue *= 60
      if (hue < 0) hue += 360
    }
    return { h: hue, s: max === 0 ? 0 : span / max, v: max }
  }

  function rgbOf(hsv) {
    var hue = ((hsv.h % 360) + 360) % 360
    var s = Math.min(1, Math.max(0, hsv.s))
    var v = Math.min(1, Math.max(0, hsv.v))
    var chroma = v * s
    var part = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
    var mid = v - chroma
    var out
    if (hue < 60) out = [chroma, part, 0]
    else if (hue < 120) out = [part, chroma, 0]
    else if (hue < 180) out = [0, chroma, part]
    else if (hue < 240) out = [0, part, chroma]
    else if (hue < 300) out = [part, 0, chroma]
    else out = [chroma, 0, part]
    return {
      r: Math.round((out[0] + mid) * 255),
      g: Math.round((out[1] + mid) * 255),
      b: Math.round((out[2] + mid) * 255),
    }
  }

  /* One notation for every colour we print: opaque colours read as rgb(...) exactly like
     getComputedStyle does, translucent ones as rgba(...). Mixing hex and rgb in the same
     field made the value look like it changed format after a pick. */
  function colorText(rgb, alpha) {
    var a = alpha == null ? 1 : alpha
    if (!(a >= 0 && a < 0.999)) return 'rgb(' + Math.round(rgb.r) + ', ' + Math.round(rgb.g) + ', ' + Math.round(rgb.b) + ')'
    return 'rgba(' + Math.round(rgb.r) + ', ' + Math.round(rgb.g) + ', ' + Math.round(rgb.b) + ', ' + (Math.round(a * 1000) / 1000) + ')'
  }

  var CP_GRAYS = [
    '#ffffff', '#f7f7f8', '#efeff1', '#e6e7ea', '#d8dade', '#c6c9cf',
    '#a9aeb6', '#8b9099', '#6b7079', '#4c5057', '#2f3237', '#111827',
  ]
  var CP_ROWS = [
    { s: 0.26, v: 0.99 },
    { s: 0.44, v: 0.97 },
    { s: 0.62, v: 0.94 },
    { s: 0.78, v: 0.86 },
    { s: 0.92, v: 0.72 },
    { s: 1, v: 0.55 },
  ]
  var killColor = null
  var colorAnchor = null

  function closeColorPopover() {
    if (colorAnchor && colorAnchor.classList) colorAnchor.classList.remove('open')
    colorAnchor = null
    if (!killColor) return
    var done = killColor
    killColor = null
    done()
  }

  /** Put a floating node next to its trigger, flipping up when there is no room below. */
  function placeNear(node, anchor, gap) {
    var box = anchor && typeof anchor.getBoundingClientRect === 'function' ? anchor.getBoundingClientRect() : null
    if (!box) return
    var width = node.offsetWidth || 240
    var height = node.offsetHeight || 260
    var space = gap || 8
    var left = Math.min(Math.max(8, box.left), Math.max(8, window.innerWidth - width - 8))
    var top = box.bottom + space
    if (top + height > window.innerHeight - 8) top = Math.max(8, box.top - height - space)
    node.style.left = Math.round(left) + 'px'
    node.style.top = Math.round(top) + 'px'
  }

  /** Click outside or Esc closes any floating surface; returns the unbind. */
  function bindDismiss(root, anchor, close) {
    function onDown(event) {
      var path = event.composedPath ? event.composedPath() : []
      if (path.indexOf(root) !== -1) return
      if (path.indexOf(anchor) !== -1) return
      close()
    }
    function onKey(event) {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      close()
    }
    function bind() {
      document.addEventListener('pointerdown', onDown, true)
      document.addEventListener('keydown', onKey, true)
    }
    if (typeof setTimeout === 'function') setTimeout(bind, 0)
    else bind()
    return function () {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }

  var killMenu = null
  var menuAnchor = null

  function closeMenu() {
    if (menuAnchor && menuAnchor.classList) menuAnchor.classList.remove('open')
    menuAnchor = null
    if (!killMenu) return
    var done = killMenu
    killMenu = null
    done()
  }

  /**
   * The dropdown. `<select>` hands its list to the OS, which is the one popup we cannot round, so
   * the field and the list are drawn here — same tokens, same easing as everything else.
   */
  function openMenu(anchor, items, currentValue, onPick) {
    /* pressing the field again folds the list away */
    if (killMenu && menuAnchor === anchor) {
      closeMenu()
      return
    }
    closeMenu()
    if (!anchor || !shadow) return
    menuAnchor = anchor
    if (anchor.classList) anchor.classList.add('open')
    var root = document.createElement('div')
    root.className = 'menu in'
    root.setAttribute('data-dsher', 'menu')
    var current = String(currentValue == null ? '' : currentValue)
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i]
      var line = document.createElement('button')
      line.type = 'button'
      line.className = 'menu-item' + (item.value === current ? ' on' : '')
      var text = document.createElement('span')
      text.className = 'menu-text'
      text.textContent = item.label
      line.appendChild(text)
      if (item.value === current) {
        var tick = document.createElement('span')
        tick.className = 'menu-tick'
        tick.appendChild(icon([{ d: 'M5 12.5l4.5 4.5L19 7.5' }], { width: '2.2' }))
        line.appendChild(tick)
      }
      // 一定要用闭包把 value 固定住：`var item` 在循环里是同一个变量，
      // 否则每一行都会提交最后一行（表现成"选过一次之后就点不动了"）。
      ;(function (value) {
        line.addEventListener('click', function (event) {
          event.preventDefault()
          event.stopPropagation()
          closeMenu()
          onPick(value)
        })
      })(item.value)
      root.appendChild(line)
    }
    shadow.appendChild(root)
    placeNear(root, anchor, 6)
    var unbind = bindDismiss(root, anchor, closeMenu)
    killMenu = function () {
      unbind()
      removeWithMotion(root)
    }
  }

  /**
   * One popover for every colour field: presets first (that is what people reach for), and a
   * saturation field + hue rail + hex box for the rest.
   */
  function openColorPopover(anchor, value, onPick) {
    /* pressing the same swatch again puts it away */
    if (killColor && colorAnchor === anchor) {
      closeColorPopover()
      return
    }
    closeColorPopover()
    if (!anchor || !shadow) return
    colorAnchor = anchor
    if (anchor.classList) anchor.classList.add('open')

    var start = parseToRgb(value) || { r: 17, g: 24, b: 39, a: 1 }
    var hueState = hsvOf(start)
    /* Opening the popover must not rewrite the field: a fully transparent value stays
       rgba(0, 0, 0, 0) until the user actually picks something, at which point it turns
       opaque (otherwise the pick would be invisible). */
    var alphaNow = start.a
    var picked = colorText(start, alphaNow)

    var root = document.createElement('div')
    root.className = 'cp in'
    root.setAttribute('data-dsher', 'color')

    var tabs = document.createElement('div')
    tabs.className = 'cp-tabs'
    var tabPreset = document.createElement('div')
    tabPreset.className = 'cp-tab on'
    tabPreset.textContent = '预设'
    var tabCustom = document.createElement('div')
    tabCustom.className = 'cp-tab'
    tabCustom.textContent = '自定义'
    tabs.appendChild(tabPreset)
    tabs.appendChild(tabCustom)

    // ---- custom pane
    var custom = document.createElement('div')
    var sv = document.createElement('div')
    sv.className = 'cp-sv'
    var knob = document.createElement('div')
    knob.className = 'cp-knob'
    sv.appendChild(knob)
    var hueRail = document.createElement('div')
    hueRail.className = 'cp-hue'
    var hueKnob = document.createElement('div')
    hueKnob.className = 'cp-hk'
    hueRail.appendChild(hueKnob)
    var hexInput = document.createElement('input')
    hexInput.className = 'cp-hex'
    hexInput.setAttribute('spellcheck', 'false')
    hexInput.title = '颜色值：rgb()、rgba() 或 #hex 都认'
    hexInput.placeholder = 'rgb(255, 255, 255)'
    var eye = document.createElement('button')
    eye.type = 'button'
    eye.className = 'cp-eye'
    eye.title = '从屏幕上取色'
    eye.appendChild(icon([{ d: 'M4 20l4.5-1 9-9a2.1 2.1 0 0 0-3-3l-9 9L4 20Z' }, { d: 'M13.5 6.5l4 4' }]))
    var hexRow = document.createElement('div')
    hexRow.className = 'cp-row'
    hexRow.appendChild(hexInput)
    hexRow.appendChild(eye)
    custom.appendChild(sv)
    custom.appendChild(hueRail)
    custom.appendChild(hexRow)
    custom.style.display = 'none'

    // ---- presets pane
    var presets = document.createElement('div')
    function section(name) {
      var block = document.createElement('div')
      block.className = 'cp-sec'
      var title = document.createElement('div')
      title.className = 'cp-secname'
      title.textContent = name
      block.appendChild(title)
      return block
    }
    // "Default" and "no background" are one click, above the neutrals: they are not colours, so
    // they never belong in the grid — the panel simply drops the override or paints it away.
    var baseBlock = section('基础')
    var baseGrid = document.createElement('div')
    baseGrid.className = 'cp-grid base'
    function baseCell(className, title, value) {
      var cell = document.createElement('button')
      cell.type = 'button'
      cell.className = 'cp-cell ' + className
      cell.title = title
      cell.setAttribute('aria-label', title)
      cell.addEventListener('mouseenter', function () { cell.classList.add('hot') })
      cell.addEventListener('mouseleave', function () { cell.classList.remove('hot') })
      cell.addEventListener('click', function () {
        onPick(value)
        closeColorPopover()
      })
      baseGrid.appendChild(cell)
      return cell
    }
    baseCell('none', '默认（去掉这处的颜色设置）', '')
    baseCell('trans', '纯透明 / 无背景', 'rgba(0, 0, 0, 0)')
    baseBlock.appendChild(baseGrid)

    var grayBlock = section('中性')
    var grayGrid = document.createElement('div')
    grayGrid.className = 'cp-grid g6'
    grayBlock.appendChild(grayGrid)
    var paletteBlock = section('色板')
    var paletteGrid = document.createElement('div')
    paletteGrid.className = 'cp-grid'
    paletteBlock.appendChild(paletteGrid)
    presets.appendChild(baseBlock)
    presets.appendChild(grayBlock)
    presets.appendChild(paletteBlock)

    var cells = []
    function addCell(grid, color) {
      var cell = document.createElement('button')
      cell.type = 'button'
      cell.className = 'cp-cell'
      cell.title = color
      cell.style.background = color
      cell.setAttribute('data-color', color)
      cell.addEventListener('mouseenter', function () { cell.classList.add('hot') })
      cell.addEventListener('mouseleave', function () { cell.classList.remove('hot') })
      cell.addEventListener('click', function () {
        var rgb = parseToRgb(color)
        if (!rgb) return
        hueState = hsvOf(rgb)
        paint()
      })
      grid.appendChild(cell)
      cells.push(cell)
      return cell
    }
    for (var g = 0; g < CP_GRAYS.length; g += 1) addCell(grayGrid, CP_GRAYS[g])
    for (var r = 0; r < CP_ROWS.length; r += 1) {
      for (var c = 0; c < 10; c += 1) {
        var hueStep = (c / 10) * 360
        addCell(paletteGrid, hexOf(rgbOf({ h: hueStep, s: CP_ROWS[r].s, v: CP_ROWS[r].v })))
      }
    }

    root.appendChild(tabs)
    root.appendChild(presets)
    root.appendChild(custom)
    shadow.appendChild(root)

    var skipHexEvent = false
    var editingColor = false

    function paint(commit) {
      if (commit !== false && !(alphaNow > 0)) alphaNow = 1
      var rgb = rgbOf(hueState)
      picked = colorText(rgb, alphaNow)
      sv.style.backgroundColor = 'hsl(' + Math.round(((hueState.h % 360) + 360) % 360) + ', 100%, 50%)'
      knob.style.left = (hueState.s * 100) + '%'
      knob.style.top = ((1 - hueState.v) * 100) + '%'
      hueKnob.style.left = (hueState.h / 360 * 100) + '%'
      /* While the user is typing we leave their text alone; it snaps to the canonical
         notation on blur or Enter. */
      if (!editingColor) {
        skipHexEvent = true
        hexInput.value = picked
        skipHexEvent = false
      }
      var current = hexOf(rgb).toLowerCase()
      for (var i = 0; i < cells.length; i += 1) {
        var same = String(cells[i].getAttribute('data-color') || '').toLowerCase() === current
        cells[i].classList.toggle('on', same)
      }
      if (commit !== false) onPick(picked)
    }

    function trackDrag(el, handler) {
      el.addEventListener('pointerdown', function (event) {
        event.preventDefault()
        event.stopPropagation()
        try { el.setPointerCapture(event.pointerId) } catch (error) { /* older engines */ }
        function run(moveEvent) {
          var box = el.getBoundingClientRect()
          if (!box || !box.width || !box.height) return
          var x = Math.min(1, Math.max(0, (moveEvent.clientX - box.left) / box.width))
          var y = Math.min(1, Math.max(0, (moveEvent.clientY - box.top) / box.height))
          handler(x, y)
        }
        run(event)
        function move(moveEvent) { run(moveEvent) }
        function stop() {
          el.removeEventListener('pointermove', move)
          el.removeEventListener('pointerup', stop)
          el.removeEventListener('pointercancel', stop)
        }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', stop)
        el.addEventListener('pointercancel', stop)
      })
    }

    trackDrag(sv, function (x, y) {
      hueState.s = x
      hueState.v = 1 - y
      paint()
    })
    trackDrag(hueRail, function (x) {
      hueState.h = x * 360
      paint()
    })

    hexInput.addEventListener('input', function () {
      if (skipHexEvent) return
      var rgb = parseToRgb(hexInput.value)
      if (!rgb) return
      editingColor = true
      hueState = hsvOf(rgb)
      paint()
    })

    function settleColorText() {
      editingColor = false
      hexInput.value = picked
    }
    hexInput.addEventListener('blur', settleColorText)
    hexInput.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return
      event.preventDefault()
      event.stopPropagation()
      settleColorText()
      hexInput.blur()
    })

    eye.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      var Picker = window.EyeDropper
      if (typeof Picker !== 'function') {
        toast('这个浏览器不支持屏幕取色', true)
        return
      }
      var opener = new Picker()
      var done = opener.open()
      if (!done || typeof done.then !== 'function') return
      done.then(function (result) {
        var rgb = parseToRgb(result && result.sRGBHex)
        if (!rgb) return
        hueState = hsvOf(rgb)
        paint()
      }).catch(function () { /* the user pressed Esc */ })
    })

    function showPane(which) {
      var isCustom = which === 'custom'
      tabCustom.className = isCustom ? 'cp-tab on' : 'cp-tab'
      tabPreset.className = isCustom ? 'cp-tab' : 'cp-tab on'
      custom.style.display = isCustom ? '' : 'none'
      presets.style.display = isCustom ? 'none' : ''
    }
    tabPreset.addEventListener('click', function () { showPane('preset') })
    tabCustom.addEventListener('click', function () { showPane('custom') })

    // ---- position next to the swatch, flipping up when the panel is near the bottom
    placeNear(root, anchor, 8)
    var unbind = bindDismiss(root, anchor, closeColorPopover)

    killColor = function () {
      unbind()
      removeWithMotion(root)
    }

    paint(false)
  }

  function sidesOf(value) {
    var parts = String(value || '').trim().split(/\s+/)
    if (parts.length === 1) return [parts[0], parts[0], parts[0], parts[0]]
    if (parts.length === 2) return [parts[0], parts[1], parts[0], parts[1]]
    if (parts.length === 3) return [parts[0], parts[1], parts[2], parts[1]]
    if (parts.length >= 4) return [parts[0], parts[1], parts[2], parts[3]]
    return ['0px', '0px', '0px', '0px']
  }

  var FONTS = [
    ['system-ui', '系统默认'],
    ['-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif', '无衬线 UI'],
    ['"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif', '中文黑体'],
    ['"Songti SC", SimSun, serif', '衬线'],
    ['"SFMono-Regular", Menlo, Consolas, monospace', '等宽'],
    ['Georgia, "Times New Roman", serif', 'Georgia'],
    ['Inter, "Helvetica Neue", Arial, sans-serif', 'Inter'],
  ]

  var WEIGHTS = [['300', '300 细'], ['400', '400 常规'], ['500', '500 中等'], ['600', '600 半粗'], ['700', '700 粗'], ['800', '800 特粗']]

  /**
   * A pair of step arrows for one number field. The browser spinner is gone (it paints a white box
   * on the dark card); these are ours, follow the theme and turn blue on hover. `input` must already
   * sit in its final parent, which becomes the positioning host.
   */
  var stepHoldTimer = null
  var stepRepeatTimer = null
  var stepHeldButton = null
  var stepLastAt = 0
  /**
   * One press steps once; holding keeps stepping after a short pause, the way a native spinner
   * does. Stopping is owned by document-level pointerup, so letting go outside the button still
   * ends it.
   */
  function endStepHold() {
    if (stepHoldTimer) { clearTimeout(stepHoldTimer); stepHoldTimer = null }
    if (stepRepeatTimer) { clearInterval(stepRepeatTimer); stepRepeatTimer = null }
    if (stepHeldButton) {
      stepHeldButton.className = 'stepBtn'
      stepHeldButton = null
    }
    if (document.removeEventListener) {
      document.removeEventListener('pointerup', endStepHold, true)
      document.removeEventListener('pointercancel', endStepHold, true)
    }
    if (window.removeEventListener) window.removeEventListener('blur', endStepHold)
  }

  function withSteps(input) {
    if (!input || input.__stepped || !input.parentNode) return
    var host = input.parentNode
    input.__stepped = true
    // No unit chip means the arrows are the only thing on the right; pull them in a little.
    var withUnit = !!host.querySelector('.unitIn')
    host.className = (host.className ? host.className + ' ' : '') + 'stepHost' + (withUnit ? '' : ' noUnit')
    function arrow(delta, label, path) {
      var btn = document.createElement('button')
      btn.setAttribute('type', 'button')
      btn.className = 'stepBtn'
      btn.setAttribute('aria-label', label)
      var glyph = icon([{ d: path }], { width: '2' })
      glyph.setAttribute('width', '12')
      glyph.setAttribute('height', '12')
      btn.appendChild(glyph)
      // Every tick publishes: the page preview has to move with the number, and the panel's
      // input listener only writes styles and repositions floats — it never rebuilds this button.
      function stepBy() {
        var step = parseFloat(input.getAttribute('step')) || 1
        var next = Math.round(((parseFloat(input.value) || 0) + delta * step) * 100) / 100
        input.value = String(next)
        stepLastAt = Date.now()
        try { input.dispatchEvent(new Event('input', { bubbles: true })) } catch (error) { /* ignore */ }
      }
      btn.addEventListener('mousedown', function (event) {
        try { event.preventDefault() } catch (error) { /* keep the caret where it was */ }
      })
      btn.addEventListener('pointerdown', function (event) {
        try { event.preventDefault() } catch (error) { /* ignore */ }
        if (event && event.button !== undefined && event.button !== 0) return
        endStepHold()
        stepHeldButton = btn
        btn.className = 'stepBtn holding'
        // Listeners live exactly as long as the hold: a previous picker instance must never leave
        // a stale listener behind (its closure would stop its own timers, not this one).
        if (document.addEventListener) {
          document.addEventListener('pointerup', endStepHold, true)
          document.addEventListener('pointercancel', endStepHold, true)
          // Mouse events are the fallback when a pointerup is swallowed by whatever the page does
          // between press and release; without a release we would keep stepping forever.
          document.addEventListener('mouseup', endStepHold, true)
        }
        if (window.addEventListener) window.addEventListener('blur', endStepHold)
        stepBy()
        var holdUntil = Date.now() + 60000
        stepHoldTimer = setTimeout(function () {
          stepRepeatTimer = setInterval(function () {
            if (Date.now() > holdUntil) { endStepHold(); return }
            stepBy()
          }, 70)
        }, 380)
      })
      btn.addEventListener('click', function (event) {
        try { event.preventDefault() } catch (error) { /* ignore */ }
        try { event.stopPropagation() } catch (error) { /* ignore */ }
        // The pointer already stepped on press; this is only the keyboard and old-browser path.
        if (Date.now() - stepLastAt < 400) return
        stepBy()
      })
      return btn
    }
    var ctl = document.createElement('div')
    ctl.className = 'stepCtl'
    // The chevrons sit on the box centre line: a 24-unit viewBox drawn at 12px, so the arms
    // are 10.5..14.5 rather than the old 3..7.5 (which floated high inside a 12px hit box).
    // Centred in the 24-unit viewBox on both axes and a touch larger than the first pass:
    // the chevron spans x 7..17, y 9.5..14.5 (centre 12 / 12).
    ctl.appendChild(arrow(1, '增加', 'M7 14.5l5-5 5 5'))
    ctl.appendChild(arrow(-1, '减少', 'M7 9.5l5 5 5-5'))
    host.appendChild(ctl)
  }

  function makeInput(type, value, attrs) {
    var input = document.createElement('input')
    input.className = 'inp'
    input.type = type
    if (value !== undefined && value !== null) input.value = String(value)
    if (attrs) for (var key in attrs) if (Object.prototype.hasOwnProperty.call(attrs, key)) input.setAttribute(key, attrs[key])
    return input
  }

  function row(label, control) {
    var wrap = document.createElement('div')
    wrap.className = 'row'
    var lbl = document.createElement('span')
    lbl.className = 'lbl'
    lbl.textContent = label
    // Fields that need their own 宽度/grid hand over a ready `.ctl`; everything else gets one.
    var ctl = control && String(control.className || '').indexOf('ctl') !== -1 ? control : document.createElement('div')
    if (ctl !== control) {
      ctl.className = 'ctl'
      if (control) ctl.appendChild(control)
    }
    wrap.appendChild(lbl)
    wrap.appendChild(ctl)
    // 只有真的在改边框/圆角时才把高亮框收起来（它会压住元素自己的边框），
    // 鼠标划过不算——平时一律常亮。
    if (/^(边框|圆角)/.test(String(label))) {
      wrap.addEventListener('input', peekWhileEditing, true)
    }
    return wrap
  }

  /* 改过一次边框之后就一直收着高亮，直到保存/收起面板——中途不再自己弹回来。 */
  function peekWhileEditing() {
    hideOutlineForPeek()
  }

  function hideOutlineForPeek() {
    suppressOutline = true
    outline.style.display = 'none'
    tagEl.style.display = 'none'
  }

  /* One undo button per row. It hangs just left of the control so the row keeps its
     two-column grid, and it only shows up once that field actually changed. */
  /**
   * One little hover hint, in the same dark pill as the toasts: it appears above the reset icon
   * and disappears with the pointer. Kept out of the panel flow so nothing reflows.
   */
  var hintNode = null
  function dropHint() {
    if (hintNode && hintNode.parentNode) hintNode.parentNode.removeChild(hintNode)
    hintNode = null
  }
  function showHint(button, text) {
    dropHint()
    if (!document.body || !text) return
    var box = button.getBoundingClientRect()
    var node = document.createElement('div')
    node.className = 'hint'
    node.textContent = text
    node.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;' +
      'left:' + Math.max(8, Math.round(box.left) - 2) + 'px;top:' + Math.round(box.top) + 'px;' +
      'transform:translateY(-100%) translateY(-7px);padding:5px 10px;border-radius:9px;' +
      'background:#16181d;color:#fff;font:500 11.5px/16px ' + UI_FONT + ';' +
      'box-shadow:0 8px 20px -8px rgba(0,0,0,.6);white-space:nowrap'
    document.body.appendChild(node)
    hintNode = node
  }
  function wireHint(button, text) {
    button.addEventListener('mouseenter', function () { showHint(button, text) })
    button.addEventListener('mouseleave', dropHint)
    button.addEventListener('click', dropHint)
  }

  function attachUndo(wrap, mark, label, revert) {
    var ctl = wrap && wrap.children && wrap.children[1]
    if (!ctl) return
    var btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'undoBtn'
    btn.title = ''
    btn.setAttribute('aria-label', label + ' 重置')
    wireHint(btn, '重置' + label)
    btn.appendChild(icon([{ d: 'M4 10a8 8 0 1 1 2 6M4 4v6h6' }], { width: '2' }))
    ctl.appendChild(btn)
    if (!mark.__undo) mark.__undo = []
    mark.__undo.push({ btn: btn, label: label })
    btn.addEventListener('click', function (event) {
      try { event.preventDefault() } catch (error) { /* ignore */ }
      try { event.stopPropagation() } catch (error) { /* ignore */ }
      /* A revert must never leave the row looking dirty: if one field's closure throws,
         the button and the adjustment stay behind and every later click looks broken. */
      try { revert() } catch (error) { dropHint() }
      layout()
      syncSaveButton()
      refreshUndo(mark)
    })
  }

  function refreshUndo(mark) {
    var list = (mark && mark.__undo) || []
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i]
      var dirty = Object.prototype.hasOwnProperty.call(mark.adjustments || {}, item.label)
      item.btn.style.display = dirty ? 'flex' : 'none'
    }
  }

  /* 每个属性第一次出现时的页面原值。保存后再打开面板时 computed 已经是我们改过的值，
     撤销必须回到这里记下的原值，否则"撤销"看起来像没反应。 */
  function seedOf(mark, prop, computed) {
    if (!mark.seed) mark.seed = {}
    if (!(prop in mark.seed)) {
      // 预览样式会被保存的标注一直挂在页面上：种子值必须读页面自己的值，不能读成我们的。
      var page = pageStyleValue(mark.el, prop)
      mark.seed[prop] = page !== '' ? page : String(computed == null ? '' : computed).trim()
    }
    return mark.seed[prop]
  }

  function lengthField(mark, label, prop, computedValue, opts) {
    var box = document.createElement('div')
    box.className = 'numBox'
    var input = makeInput('number', Math.round(pxOf(computedValue)), { step: '1', min: '0' })
    var unit = document.createElement('span')
    unit.className = 'unitIn'
    unit.textContent = 'px'
    box.appendChild(input)
    box.appendChild(unit)
    withSteps(input)
    var ctl = document.createElement('div')
    ctl.className = 'ctl short'
    ctl.appendChild(box)
    input.addEventListener('input', function () {
      var raw = input.value.trim()
      if (raw === '') {
        writeStyle(mark, prop, '')
        /* A border with no width is no border: drop everything we forced on. */
        if (opts && opts.solid) clearBorder(mark)
        delete mark.adjustments[label]
      } else {
        var next = raw + 'px'
        /* border-width alone paints nothing while border-style is still none. */
        if (opts && opts.solid) forceBorder(mark, next, 'solid')
        else writeStyle(mark, prop, next)
        mark.adjustments[label] = next
      }
      layout()
    })
    var wrap = row(label, ctl)
    wrap._ctl = input
    var original = Math.round(pxOf(seedOf(mark, prop, computedValue)))
    attachUndo(wrap, mark, label, function () {
      input.value = String(original)
      writeStyle(mark, prop, '')
      if (opts && opts.solid) clearBorder(mark)
      delete mark.adjustments[label]
    })
    return wrap
  }

  function colorField(mark, label, prop, computedValue) {
    var seedRgb = parseToRgb(computedValue)
    var text = makeInput('text', seedRgb ? colorText(seedRgb, seedRgb.a) : String(computedValue || '').trim())
    var swatch = document.createElement('button')
    swatch.type = 'button'
    swatch.className = 'swatch'
    swatch.title = '取色'
    var dot = document.createElement('span')
    dot.className = 'swatchdot'
    swatch.appendChild(dot)
    var box = document.createElement('div')
    box.className = 'colorBox'
    box.appendChild(swatch)
    box.appendChild(text)
    var ctl = document.createElement('div')
    ctl.className = 'ctl short wide'
    ctl.appendChild(box)

    function paintSwatch() {
      var rgb = parseToRgb(text.value)
      if (!rgb || rgb.a === 0) {
        dot.className = 'swatchdot empty'
        dot.style.background = ''
        return
      }
      dot.className = 'swatchdot'
      dot.style.background = colorText(rgb, rgb.a)
    }

    function apply(value) {
      var next = String(value || '').trim()
      if (next === '') {
        writeStyle(mark, prop, '')
        delete mark.adjustments[label]
      } else {
        /* Colour only: forcing `border-style: solid` here would paint an edge on elements whose
           width is 0 (the browser then uses the default 3px), which is not what the user asked for. */
        writeStyle(mark, prop, next)
        mark.adjustments[label] = next
      }
      if (prop === 'borderColor') peekWhileEditing()
      paintSwatch()
      layout()
    }

    text.addEventListener('input', function () { apply(text.value) })
    swatch.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      openColorPopover(swatch, text.value, function (next) {
        text.value = next
        apply(next)
      })
    })

    var wrap = row(label, ctl)
    wrap._ctl = text
    paintSwatch()
    // 页面自己的颜色，不是我们预览里的：↺ 要回到网页原本的样子。
    var seedText = String(seedOf(mark, prop, text.value) || '')
    attachUndo(wrap, mark, label, function () {
      text.value = seedText
      paintSwatch()
      writeStyle(mark, prop, '')
      delete mark.adjustments[label]
    })
    return wrap
  }

  var SIDE_NAMES = ['上', '底部', '左', '右']

  /* Bracket glyph for a pair of sides: 上/底部 share the vertical one, 左/右 the horizontal. */
  function pairGlyph(vertical) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 44 58')
    svg.setAttribute('width', '44')
    svg.setAttribute('height', '58')
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    /* One continuous spine with an arm at each end, like the reference: a ] for the
       vertical pair, a [ for the horizontal pair. The chain badge sits on the spine. */
    /* Both pairs use the same shape; only the labels change. */
    var spine = 'M31 3V55'
    var arms = ['M31 3H8', 'M31 55H8']
    var paths = [spine].concat(arms)
    for (var i = 0; i < paths.length; i += 1) {
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', paths[i])
      path.setAttribute('stroke', '#b9c3d0')
      path.setAttribute('stroke-width', '2')
      svg.appendChild(path)
    }
    return svg
  }

  /* The little chain in the middle of a pair: editing one side also moves the other. */
  function lockButton(title) {
    var btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'sideLock'
    btn.title = title
    btn.setAttribute('aria-label', title)
    btn.setAttribute('aria-pressed', 'false')
    var glyph = icon([{ d: 'M9.2 14.8l5.6-5.6M8.4 11.6l-1.1 1.1a3.4 3.4 0 0 0 4.8 4.8l1.1-1.1M15.6 12.4l1.1-1.1a3.4 3.4 0 0 0-4.8-4.8l-1.1 1.1' }], {
      width: '2.6',
    })
    glyph.setAttribute('width', '11')
    glyph.setAttribute('height', '11')
    btn.appendChild(glyph)
    return btn
  }

  function sidesField(mark, label, prop, computedValue, startClosed) {
    /* seed 记的是页面原值（撤销要回到这里），values 显示的是当前值。 */
    var seed = sidesOf(seedOf(mark, prop, computedValue))
    var shown = sidesOf(computedValue)
    var values = [0, 1, 2, 3].map(function (index) {
      return String(Math.round(pxOf(shown[index])))
    })
    var group = document.createElement('div')
    group.className = 'sidesGroup' + (startClosed ? ' closed' : '')

    var head = document.createElement('div')
    head.className = 'sidesHead'
    var name = document.createElement('span')
    name.textContent = label
    var caret = icon([{ d: 'M7 10l5 5 5-5' }], { width: '2' })
    caret.setAttribute('width', '14')
    caret.setAttribute('height', '14')
    head.appendChild(name)
    head.appendChild(caret)

    var body = document.createElement('div')
    body.className = 'sidesBody'
    var collapsed = document.createElement('div')
    collapsed.className = 'sidesCollapsed'

    var inputs = []
    var minis = []
    var sideUndos = []

    function pair(from, to, vertical) {
      var wrap = document.createElement('div')
      wrap.className = 'sidePair'
      var names = document.createElement('div')
      names.className = 'names'
      var fields = document.createElement('div')
      fields.className = 'fields'
      for (var rowIndex = 0; rowIndex < 2; rowIndex += 1) {
        var index = rowIndex === 0 ? from : to
        var sideName = document.createElement('span')
        sideName.textContent = SIDE_NAMES[index]
        names.appendChild(sideName)

        var numBox = document.createElement('div')
        numBox.className = 'numBox'
        var input = makeInput('number', values[index], { step: '1', min: '0' })
        input.setAttribute('data-side', String(index))
        numBox.appendChild(input)
        var unit = document.createElement('span')
        unit.className = 'unitIn'
        unit.textContent = 'px'
        numBox.appendChild(unit)
        fields.appendChild(numBox)
        withSteps(input)
        inputs.push(input)
        var undo = document.createElement('button')
        undo.type = 'button'
        undo.className = 'undoBtn'
        undo.title = ''
        undo.setAttribute('aria-label', SIDE_NAMES[index] + '边距 重置')
        wireHint(undo, '重置' + SIDE_NAMES[index] + '边距')
        undo.appendChild(icon([{ d: 'M4 10a8 8 0 1 1 2 6M4 4v6h6' }], { width: '2' }))
        numBox.appendChild(undo)
        undo.style.display = 'none'
        ;(function (side) {
          undo.addEventListener('click', function (event) {
            try { event.preventDefault() } catch (error) { /* ignore */ }
            try { event.stopPropagation() } catch (error) { /* ignore */ }
            values[side] = String(Math.round(pxOf(seed[side])))
            write()
            paint()
            layout()
            syncSaveButton()
          })
        })(index)
        sideUndos.push({ btn: undo, index: index })
      }
      var glyphCol = document.createElement('div')
      glyphCol.className = 'glyphCol'
      glyphCol.appendChild(pairGlyph(vertical))
      var lock = lockButton('锁定' + label + (vertical ? '垂直值' : '水平值'))
      glyphCol.appendChild(lock)
      wrap.appendChild(names)
      wrap.appendChild(glyphCol)
      wrap.appendChild(fields)
      return { wrap: wrap, lock: lock, from: from, to: to }
    }

    var verticalPair = pair(0, 1, true)
    var horizontalPair = pair(2, 3, false)
    body.appendChild(verticalPair.wrap)
    body.appendChild(horizontalPair.wrap)


    var cells = document.createElement('div')
    cells.className = 'sideCells'
    for (var miniIndex = 0; miniIndex < 4; miniIndex += 1) {
      var cell = document.createElement('div')
      cell.className = 'sideCell'
      var mini = makeInput('number', values[miniIndex], { step: '1', min: '0' })
      mini.setAttribute('data-side', String(miniIndex))
      cell.appendChild(mini)
      withSteps(mini)
      cells.appendChild(cell)
      minis.push(mini)
    }
    collapsed.appendChild(cells)

    function paint() {
      for (var index = 0; index < 4; index += 1) {
        if (inputs[index].value !== values[index]) inputs[index].value = values[index]
        if (minis[index].value !== values[index]) minis[index].value = values[index]
      }
      for (var u = 0; u < sideUndos.length; u += 1) {
        var item = sideUndos[u]
        var original = String(Math.round(pxOf(seed[item.index])))
        item.btn.style.display = values[item.index] === original ? 'none' : 'flex'
      }
    }

    function write() {
      var filled = values.some(function (value) {
        return value !== ''
      })
      // 四个值都回到页面原本的数值时，这一处等于没改：把 shorthand 整个去掉，
      // 而不是写回一个 "0px 0px 0px 0px"。
      var backToPage = true
      for (var probe = 0; probe < 4; probe += 1) {
        if (String(Math.round(pxOf(seed[probe]))) !== String(values[probe])) {
          backToPage = false
          break
        }
      }
      if (!filled || backToPage) {
        writeStyle(mark, prop, '')
        delete mark.adjustments[label]
      } else {
        var text = values
          .map(function (value) {
            return (value === '' ? '0' : value) + 'px'
          })
          .join(' ')
        writeStyle(mark, prop, text)
        mark.adjustments[label] = text
      }
      syncSaveButton()
      layout()
    }

    function bind(list) {
      for (var index = 0; index < list.length; index += 1) {
        list[index].addEventListener('input', function (event) {
          var input = event.target
          var slot = Number(input.getAttribute('data-side'))
          values[slot] = input.value.trim()
          var partner = -1
          if (verticalPair.lock.getAttribute('aria-pressed') === 'true' && (slot === 0 || slot === 1)) {
            partner = slot === 0 ? 1 : 0
          }
          if (horizontalPair.lock.getAttribute('aria-pressed') === 'true' && (slot === 2 || slot === 3)) {
            partner = slot === 2 ? 3 : 2
          }
          if (partner !== -1) values[partner] = values[slot]
          paint()
          write()
        })
      }
    }
    bind(inputs)
    bind(minis)

    function toggleLock(target) {
      var next = target.lock.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'
      target.lock.setAttribute('aria-pressed', next)
      target.lock.className = next === 'true' ? 'sideLock on' : 'sideLock'
      if (next === 'true') {
        values[target.to] = values[target.from]
        paint()
        write()
      }
    }
    verticalPair.lock.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      toggleLock(verticalPair)
    })
    horizontalPair.lock.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      toggleLock(horizontalPair)
    })

    head.addEventListener('click', function () {
      group.className = group.className.indexOf('closed') === -1 ? 'sidesGroup closed' : 'sidesGroup'
    })

    var line = document.createElement('div')
    line.className = 'sidesLine'
    line.appendChild(head)
    line.appendChild(collapsed)

    group.appendChild(line)
    group.appendChild(body)
    group._ctl = inputs[0]
    return group
  }

  function textField(mark, label) {
    var el = mark.el
    var form = !!FORM_TAGS[String(el.tagName || '').toLowerCase()]
    var hasChildren = el.children.length > 0
    var seed = form
      ? String(el.value == null ? '' : el.value)
      : hasChildren
        ? ''
        : String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200)
    var input = makeInput('text', seed)
    if (hasChildren && !form) {
      input.disabled = true
      input.placeholder = '含子元素，请在源码里改'
      input.title = '这个元素里还有子元素，直接改文本会拆掉结构'
    }
    input.addEventListener('input', function () {
      if (hasChildren && !form) return
      var raw = input.value
      if (form) el.value = raw
      else el.textContent = raw
      // Clearing the copy is a real edit ("把这句话删掉"), so it must survive as an adjustment even
      // though the value is empty. Only a return to the original wording drops the key again.
      if (typeof mark.originText === 'string' && raw === mark.originText) delete mark.adjustments[label]
      else mark.adjustments[label] = raw
      syncSaveButton()
      layout()
    })
    var wrap = row(label, input)
    wrap._ctl = input
    attachUndo(wrap, mark, label, function () {
      input.value = seed
      if (hasChildren && !form) return
      if (form) el.value = seed
      else el.textContent = seed
      delete mark.adjustments[label]
    })
    return wrap
  }

  function selectField(mark, label, prop, computedValue, options, unitText, narrow) {
    var current = String(computedValue || '').trim()
    var items = []
    var known = false
    for (var i = 0; i < options.length; i += 1) {
      items.push({ value: options[i][0], label: options[i][1] + (unitText ? ' ' + unitText(options[i][0]) : '') })
      if (options[i][0] === current) known = true
    }
    if (!known && current) items.push({ value: current, label: '当前（' + current + '）' })

    var trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'inp pick'
    var text = document.createElement('span')
    text.className = 'pick-text'
    var caret = document.createElement('span')
    caret.className = 'pick-caret'
    caret.appendChild(icon([{ d: 'M7 10l5 5 5-5' }], { width: '2' }))
    trigger.appendChild(text)
    trigger.appendChild(caret)

    var chosen = current || options[0][0] || ''
    function labelOf(value) {
      for (var j = 0; j < items.length; j += 1) if (items[j].value === value) return items[j].label
      return value || '默认'
    }
    function paint() { text.textContent = labelOf(chosen) }
    paint()

    function commit(next) {
      chosen = next
      paint()
      if (!next) {
        writeStyle(mark, prop, '')
        delete mark.adjustments[label]
      } else {
        writeStyle(mark, prop, next)
        mark.adjustments[label] = next
      }
      layout()
    }

    trigger.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      openMenu(trigger, items, chosen, commit)
    })

    var ctl = document.createElement('div')
    ctl.className = narrow ? 'ctl short pickShort' : 'ctl'
    ctl.appendChild(trigger)
    var wrap = row(label, ctl)
    wrap._ctl = trigger
    attachUndo(wrap, mark, label, function () {
      chosen = String(seedOf(mark, prop, current) || '') || options[0][0] || ''
      paint()
      writeStyle(mark, prop, '')
      delete mark.adjustments[label]
    })
    return wrap
  }

  /**
   * 字体：能直接打字（自由写整段 font-family），右侧小箭头只提供常用字体。
   * 输入框里放的就是生效值，不写「当前（…）」这种内部状态说明。
   */
  function fontField(mark, label, prop, computedValue) {
    var adjusted = mark.adjustments && mark.adjustments[label]
    var value = String(adjusted != null ? adjusted : (computedValue || '')).trim()
    var input = document.createElement('input')
    input.type = 'text'
    input.className = 'inp fontInp'
    input.spellcheck = false
    input.placeholder = '字体名，或整段 font-family'
    input.title = '直接输入字体名；右侧箭头是常用字体'
    input.value = value

    function apply(raw) {
      var next = String(raw || '').trim()
      if (next) {
        writeStyle(mark, prop, next)
        mark.adjustments[label] = next
      } else {
        writeStyle(mark, prop, '')
        delete mark.adjustments[label]
      }
      syncSaveButton()
      layout()
    }
    input.addEventListener('input', function () { apply(input.value) })
    input.addEventListener('change', function () { apply(input.value) })
    input.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return
      event.preventDefault()
      apply(input.value)
      input.blur()
    })

    var caret = document.createElement('button')
    caret.type = 'button'
    caret.className = 'fontCaret'
    caret.title = '常用字体'
    caret.appendChild(icon([{ d: 'M7 10l5 5 5-5' }], { width: '2' }))

    var ctl = document.createElement('div')
    ctl.className = 'ctl short fontCtl'
    ctl.appendChild(input)
    ctl.appendChild(caret)
    caret.addEventListener('click', function (event) {
      event.preventDefault()
      event.stopPropagation()
      var items = []
      for (var i = 0; i < FONTS.length; i += 1) items.push({ value: FONTS[i][0], label: FONTS[i][1] })
      openMenu(ctl, items, String(input.value || '').trim(), function (next) {
        input.value = next
        apply(next)
      })
    })
    var wrap = row(label, ctl)
    wrap._ctl = input
    attachUndo(wrap, mark, label, function () {
      input.value = String(seedOf(mark, prop, computedValue) || '')
      writeStyle(mark, prop, '')
      delete mark.adjustments[label]
    })
    return wrap
  }

  function opacityField(mark, label, prop, computedValue) {
    var input = makeInput('number', Math.round(pxOf(computedValue) * 100) / 100, { step: '0.01', min: '0', max: '1' })
    input.addEventListener('input', function () {
      var raw = input.value.trim()
      if (raw === '') {
        writeStyle(mark, prop, '')
        delete mark.adjustments[label]
      } else {
        var next = String(Math.max(0, Math.min(1, parseFloat(raw))))
        writeStyle(mark, prop, next)
        mark.adjustments[label] = next
      }
      layout()
    })
    var ctl = document.createElement('div')
    ctl.className = 'ctl short'
    ctl.appendChild(input)
    withSteps(input)
    var wrap = row(label, ctl)
    wrap._ctl = input
    // 页面默认的透明度（不是我们预览里的值），保留两位小数：0.6 不能被取整成 1。
    var original = Math.round(pxOf(seedOf(mark, prop, computedValue)) * 100) / 100
    attachUndo(wrap, mark, label, function () {
      input.value = String(original)
      writeStyle(mark, prop, '')
      delete mark.adjustments[label]
    })
    return wrap
  }

  function radiusField(mark, label, prop, computedValue) {
    var first = String(computedValue || '').trim().split(/\s+/)[0] || '0px'
    return lengthField(mark, label, prop, first)
  }

  /** Elements whose content is not text: nothing in the type panel can be edited. */
  var MEDIA_TAGS = { img: 1, svg: 1, canvas: 1, video: 1, picture: 1, iframe: 1, embed: 1, object: 1 }
  // 表单控件的文字住在 value 里，读 textContent 永远是空 —— textarea 那种「有字却改不了」就是这么来的。
  var FORM_TAGS = { input: 1, textarea: 1 }
  /** Tags that read as a run of type even before the DOM is asked. */
  var TEXT_TAGS = {
    h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, p: 1, span: 1, a: 1, li: 1, dt: 1, dd: 1,
    strong: 1, em: 1, b: 1, i: 1, u: 1, s: 1, small: 1, mark: 1, label: 1, button: 1,
    td: 1, th: 1, caption: 1, blockquote: 1, figcaption: 1, code: 1, pre: 1, time: 1,
  }

  /**
   * What this element can honestly be edited as.
   *
   * A picture has no copy, so offering 文本 / 文本颜色 / 字号 there is noise the user has to skip
   * past every time; a container that only holds other nodes has no text of its own either. The
   * panel shows the box fields everywhere and narrows the type ones to elements that carry text.
   */
  function elementProfile(el) {
    var tag = String((el && el.tagName) || '').toLowerCase()
    var media = !!MEDIA_TAGS[tag]
    var form = !!FORM_TAGS[tag]
    var hasChildren = !!(el && el.children && el.children.length > 0)
    // 表单控件的文字在 value 里，不在 textContent 里 —— 少了这一步，textarea 永远被判成「没有文字」。
    var content = form
      ? String((el && el.value) == null ? '' : el.value).trim()
      : String((el && el.textContent) || '').trim()
    var hasText = content !== ''
    return {
      media: media,
      form: form,
      // 文本：表单控件改 value；普通元素只给「自己就是一段文字」的（无子元素、有字）
      text: form ? !media : !media && !hasChildren && hasText,
      // 字体类：媒体元素不给；有字的容器（如 p 里套 span）仍可整体调字体
      type: !media && (form || hasText || !!TEXT_TAGS[tag]),
    }
  }

  function renderFields(mark) {
    var computed = window.getComputedStyle(mark.el)
    var profile = elementProfile(mark.el)
    while (panelScroll.firstChild) panelScroll.removeChild(panelScroll.firstChild)
    var groups = []
    function group() {
      var list = []
      groups.push(list)
      return list
    }
    var gText = group()
    if (profile.text) gText.push(textField(mark, '文本'))
    var gPaint = group()
    if (profile.type) gPaint.push(colorField(mark, '文本颜色', 'color', computed.color))
    gPaint.push(colorField(mark, '背景', 'backgroundColor', computed.backgroundColor))
    gPaint.push(opacityField(mark, 'Opacity', 'opacity', computed.opacity))
    var gType = group()
    if (profile.type) {
      gType.push(fontField(mark, '字体', 'fontFamily', computed.fontFamily))
      gType.push(lengthField(mark, '字号', 'fontSize', computed.fontSize))
      gType.push(selectField(mark, '字重', 'fontWeight', computed.fontWeight, WEIGHTS, null, true))
    }
    var gEdge = group()
    gEdge.push(radiusField(mark, '边框圆角', 'borderRadius', computed.borderRadius))
    gEdge.push(colorField(mark, '边框颜色', 'borderColor', computed.borderTopColor))
    gEdge.push(lengthField(mark, '边框宽度', 'borderWidth', computed.borderTopWidth, { solid: true }))
    var gBox = group()
    gBox.push(lengthField(mark, '宽度', 'width', computed.width))
    gBox.push(lengthField(mark, '高度', 'height', computed.height))
    gBox.push(sidesField(mark, '内边距', 'padding', computed.padding))
    gBox.push(sidesField(mark, '外边距', 'margin', computed.margin, true))
    var fields = []
    for (var gi = 0; gi < groups.length; gi += 1) {
      for (var fi = 0; fi < groups[gi].length; fi += 1) {
        var node = groups[gi][fi]
        // One hairline per section: 文本 | 颜色 | 字体 | 边框 | 盒子
        if (fi === 0 && fields.length > 0) node.className = node.className + ' sep'
        fields.push(node)
      }
    }
    for (var i = 0; i < fields.length; i += 1) panelScroll.appendChild(fields[i])
    return fields
  }

  // ---------------------------------------------------------------- marks

  /**
   * Repaint the numbers already assigned. Orders are batch-wide and contiguous: when a pin is
   * removed the host closes the gap and pushes new orders down, so this repaints both the pins
   * and the active panel with whatever number each mark now carries.
   */
  function renumber() {
    if (orderBatchDepth > 0) {
      orderPaintDirty = true
      return
    }
    for (var i = 0; i < marks.length; i += 1) {
      marks[i].marker.textContent = String(marks[i].order)
      marks[i].marker.title = '第 ' + marks[i].order + ' 处' + (marks[i].saved ? '（已保存）' : '')
    }
    if (activeMark) {
      panelNum.textContent = String(activeMark.order)
    }
    refreshToolbar()
  }

  /** Pins are display-only: one colour, never clickable, saved or not. */
  function setSaved(mark, on) {
    if (!mark) return
    mark.saved = !!on
    // Saving is what publishes this annotation to the composer; reopening it for edits does not
    // take the row away again, so only ever set the flag, never clear it here.
    if (on) mark.committed = true
    if (!mark.marker) return
    mark.marker.className = 'mark'
    mark.marker.title = '第 ' + mark.order + ' 处' + (on ? '（已保存）' : '')
    if (mark.__laid) mark.__laid.title = null
  }

  function addMark(el, options) {
    var opts = options || {}
    var scope = opts.scope === 'page' ? 'page' : (opts.scope === 'region' ? 'region' : 'element')
    // 整页/区域批注可以有多条：它们说的是同一页、同一片地方的不同事，不能互相顶掉。
    if (scope === 'element') for (var i = 0; i < marks.length; i += 1) {
      if (marks[i].el === el) {
        openEditor(marks[i])
        return marks[i]
      }
    }
    var mark = {
      el: el,
      scope: scope,
      pin: opts.pin || null,
      // The object name the page gave this target (data-dsh-annotatable), if any.
      name: opts.name || '',
      region: opts.region || null,
      regionPage: regionPageOf(opts.region),
      order: Number(opts.order) > 0 ? Number(opts.order) : takeNextOrder(),
      // 只有宿主确认过的针（恢复出来的、收到正式序号的）才是正式号；新点出来的是本地预排。
      settled: opts.settled === true,
      draftId: typeof opts.draftId === 'string' ? opts.draftId : '',
      comment: '',
      adjustments: {},
      // A pin becomes an annotation when the user confirms it (✓). An empty comment still
      // counts — the pin/box itself already says where — but an unconfirmed pick stays local.
      committed: opts.committed === true,
      baseline: el.getAttribute('style') || '',
      origin: el.getAttribute('style') || '',
      panelBaseline: '',
      // The wording this element had before anyone touched it: the only copy worth restoring to,
      // so it is captured once when the pin is created and never re-read afterwards.
      originText: originalCopy(el),
    }
    var marker = document.createElement('div')
    marker.className = 'mark'
    marker.textContent = String(mark.order)
    marker.title = '第 ' + mark.order + ' 处'
    // Restored pins are a read-only drawing of the chips: let clicks pass through to the page.
    if (!INTERACTIVE) marker.style.pointerEvents = 'none'
    mark.marker = marker
    pins.appendChild(marker)
    if (scope === 'region') {
      var box = document.createElement('div')
      box.className = 'regionBox'
      mark.box = box
      boxes.appendChild(box)
    }
    marks.push(mark)
    if (marksHidden) setMarksHidden(false)
    numberPending()
    renumber()
    // Cmd/Ctrl+click already knows where it goes: no bubble to fill in.
    if (!opts.quiet) openEditor(mark)
    layout()
    maybeSyncDrafts()
    return mark
  }

  function openEditor(mark) {
    if (marksHidden) setMarksHidden(false)
    // Keep whatever was half-typed on the previous pin instead of dropping it.
    if (activeMark && activeMark !== mark && bubble.style.display !== 'none') {
      activeMark.comment = commentInput.value.replace(/\s+$/, '')
    }
    activeMark = mark
    setSaved(mark, false)
    // A region/page has no element styling to tweak: hide the wrench instead of offering a
    // button that only answers with a toast.
    tweakButton.style.display = mark.scope === 'element' ? '' : 'none'
    panelOpen = false
    hideSurface(panel)
    showSurface(bubble)
    commentInput.value = mark.comment
    fitBubbleComment()
    syncSaveButton()
    positionBubble(mark)
    paint(pinnedScope(mark) ? null : mark.el)
    try { commentInput.focus() } catch (error) { /* focus is best effort */ }
    try { commentInput.setSelectionRange(mark.comment.length, mark.comment.length) } catch (error) { /* ignore */ }
  }

  /* 点保存前的样式改动只是预览：再次点标号收起面板时把它们退回去。 */
  function restorePreview(mark) {
    if (!mark || mark.committed === true) return
    if (!mark.adjustments || !Object.keys(mark.adjustments).length) return
    /* Every preview lives in our own stylesheet now, so folding is just "drop the rules". */
    dropRules(mark)
    mark.originInline = {}
    mark.adjustments = {}
  }

  /* Motion is a luxury: tests and reduced-motion users get the same states, just instantly. */
  var MOTION = (function () {
    try {
      if (!window || typeof window.requestAnimationFrame !== 'function') return false
      if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      return true
    } catch (error) { return false }
  })()
  var SURFACE_MS = 150

  function classNamesOf(node) {
    return String(node.className || '').split(/\s+/).filter(Boolean)
  }

  function addClass(node, name) {
    var list = classNamesOf(node)
    if (list.indexOf(name) === -1) list.push(name)
    node.className = list.join(' ')
  }

  function dropClass(node, name) {
    node.className = classNamesOf(node).filter(function (entry) { return entry !== name }).join(' ')
  }

  function showSurface(node) {
    if (!node) return
    var pending = node.__refHideTimer
    if (pending) { clearTimeout(pending); node.__refHideTimer = null }
    node.style.display = 'flex'
    if (!MOTION) return
    dropClass(node, 'out')
    dropClass(node, 'in')
    void node.offsetWidth
    addClass(node, 'in')
  }

  /* Popovers and menus are thrown away instead of hidden, so they leave the same way the card
     does: a short fade before the node is detached. */
  function removeWithMotion(node) {
    if (!node || !node.parentNode) return
    if (!MOTION) { node.parentNode.removeChild(node); return }
    if (node.className.indexOf(' out') === -1) node.className = node.className + ' out'
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node)
    }, 130)
  }

  function hideSurface(node) {
    if (!node) return
    if (!MOTION) {
      node.style.display = 'none'
      dropClass(node, 'in')
      dropClass(node, 'out')
      return
    }
    if (node.style.display === 'none') return
    var pending = node.__refHideTimer
    if (pending) clearTimeout(pending)
    dropClass(node, 'in')
    addClass(node, 'out')
    node.__refHideTimer = setTimeout(function () {
      node.__refHideTimer = null
      node.style.display = 'none'
      dropClass(node, 'out')
    }, SURFACE_MS)
  }

  function closeEditor() {
    suppressOutline = false
    activeMark = null
    panelOpen = false
    hideSurface(bubble)
    hideSurface(panel)
    paint(null)
  }

  function commitComment(mark) {
    mark.comment = commentInput.value.replace(/\s+$/, '')
    panelComment.value = mark.comment
    fitPanelComment()
    // ✓ always publishes, even with no comment at all: confirming is the user's "this one".
    setSaved(mark, true)
    syncSaveButton()
    closeEditor()
    // ✓ publishes the annotation, so the composer picks it up right now.
    maybeSyncDrafts()
  }

  /**
   * Both ✓s are always clickable: confirming is the user's "this one", even when nothing was
   * written or restyled — the chip still tells the model which element the user is talking about.
   */
  function syncSaveButton() {
    if (
      okButton.className === 'ok ready' && okButton.disabled === false &&
      savePanelButton.className === 'btn dark psave ready' && savePanelButton.disabled === false &&
      savePanelButton.style.display === ''
    ) return
    savePanelButton.disabled = false
    savePanelButton.style.display = ''
    savePanelButton.className = 'btn dark psave ready'
    okButton.className = 'ok ready'
    okButton.disabled = false
    okButton.style.cursor = 'pointer'
  }

  function openPanel(mark) {
    if (!mark) return
    if (mark.scope === 'page' || mark.scope === 'region') {
      toast(mark.scope === 'page' ? '整页批注只写说明，不能逐项调样式' : '区域批注只写说明，不能逐项调样式')
      return
    }
    activeMark = mark
    panelOpen = true
    hideSurface(bubble)
    mark.panelBaseline = mark.el.getAttribute('style') || ''
    panelNum.textContent = String(mark.order)
    panelTag.textContent = mark.el.tagName.toLowerCase() + ' · ' + selectorFor(mark.el)
    panelComment.value = mark.comment || ''
    renderFields(mark)
    panel.style.display = 'flex'
    panel.style.visibility = 'hidden'
    // 面板先显示出来才量得到 scrollHeight：量完再决定高度和位置。
    fitPanelComment()
    positionPanel(mark)
    panel.style.visibility = 'visible'
    showSurface(panel)
    paint(pinnedScope(mark) ? null : mark.el)
    syncSaveButton()
    layout()
  }

  /* 面板左上角的滑块按钮：收起调整框，回到页面上的气泡。已填的说明和调过的样式都原样保留，
     再点气泡上的滑块还能接着调。 */
  function foldPanelToBubble() {
    var mark = activeMark
    if (!mark || !panelOpen) return
    mark.comment = panelComment.value.replace(/\s+$/, '')
    openEditor(mark)
  }

  function savePanel(mark) {
    if (!mark) return
    // 保存 already is the confirmation, empty or not: "this element" is a real message of its own.
    mark.baseline = mark.el.getAttribute('style') || ''
    panelOpen = false
    hideSurface(panel)
    setSaved(mark, true)
    closeEditor()
    maybeSyncDrafts()
    toast('已保存这一处（继续点下一个元素）')
  }

  function cancelPanel(mark) {
    if (!mark) return
    // 取消 means "throw this draft away": styles go back to the pick, the pin disappears
    // and the remaining pins close ranks — nothing half-done is left behind.
    removeMark(mark)
    toast('已丢弃这一处批注')
  }

  /**
   * The element's own copy, before we touch it. `null` means "this element is not a run of text"
   * (it holds children), so there is nothing to restore.
   */
  function originalCopy(el) {
    if (!el) return null
    var tag = String(el.tagName || '').toLowerCase()
    if (FORM_TAGS[tag]) return String(el.value == null ? '' : el.value)
    return el.children.length ? null : String(el.textContent || '')
  }

  /**
   * Undo a text edit. The panel writes straight into the live element, so dropping the pin has to
   * put the original wording back — otherwise "cancel" leaves the page permanently mutilated.
   */
  function restoreText(mark) {
    if (!mark || typeof mark.originText !== 'string') return
    var el = mark.el
    var form = !!FORM_TAGS[String(el.tagName || '').toLowerCase()]
    if (form) {
      if (String(el.value == null ? '' : el.value) !== mark.originText) el.value = mark.originText
      return
    }
    if (el.textContent === mark.originText) return
    el.textContent = mark.originText
  }

  function removeMark(mark) {
    if (!mark) return
    dropDraft(mark)
    restoreText(mark)
    dropRules(mark)
    if (mark.scope !== 'page' && mark.origin) mark.el.setAttribute('style', mark.origin)
    else if (mark.scope !== 'page') mark.el.removeAttribute('style')
    if (mark.marker.parentNode) mark.marker.parentNode.removeChild(mark.marker)
    if (mark.box && mark.box.parentNode) mark.box.parentNode.removeChild(mark.box)
    var index = marks.indexOf(mark)
    if (index !== -1) marks.splice(index, 1)
    if (activeMark === mark) closeEditor()
    numberPending()
    renumber()
    layout()
  }

  function findElement(command) {
    if (!command) return null
    if (command.ref && sent[command.ref] && sent[command.ref].el && sent[command.ref].el.isConnected) {
      return sent[command.ref].el
    }
    if (command.ref) {
      for (var i = 0; i < marks.length; i += 1) {
        if (marks[i].ref === command.ref || 'draft-' + marks[i].draftId === command.ref) return marks[i].el
      }
    }
    if (command.selector) {
      try { return document.querySelector(command.selector) } catch (error) { return null }
    }
    return null
  }

  /** Commands come from the right sidebar: keep a comment in sync, or open one's panel. */
  function applyCommand(command) {
    if (!command || !command.type) return
    var commandSession = command.session ? String(command.session) : ''
    var ownSession = BOOT && BOOT.session ? String(BOOT.session) : ''
    if (commandSession && ownSession && commandSession !== ownSession) return
    if (command.type === 'order') {
      // 右栏收到宿主分配的正式序号（或未确认候选号的顺延）后转告页面：只改号码，不动批注内容。
      adoptOrder(command.draftId || '', command.ref || '', command.order, command.provisional === true, command.nextOrder)
      return
    }
    if (command.type === 'next') {
      adoptNext(command.order)
      return
    }
    if (command.type === 'comment') {
      if (command.ref && sent[command.ref]) sent[command.ref].comment = command.text || ''
      for (var i = 0; i < marks.length; i += 1) {
        if (!command.ref) continue
        if (marks[i].ref !== command.ref && 'draft-' + marks[i].draftId !== command.ref) continue
        marks[i].comment = command.text || ''
        if (activeMark === marks[i]) {
          commentInput.value = marks[i].comment
          panelComment.value = marks[i].comment
          fitBubbleComment()
          fitPanelComment()
        }
      }
      return
    }
    if (command.type === 'delete') {
      // 右栏某条 chip 上点了 ×：只撤这一处。标号连同它预览过的样式一起还原，
      // 其余标号重新编号，草稿也跟着撤掉。
      for (var d = 0; d < marks.length; d += 1) {
        var victim = marks[d]
        var sameRef = command.ref && victim.ref === command.ref
        var sameDraft = command.ref && victim.draftId && 'draft-' + victim.draftId === command.ref
        if (!sameRef && !sameDraft) continue
        removeMark(victim)
        return
      }
      if (Number(command.nextOrder) > 0) adoptNext(command.nextOrder)
      return
    }
    if (command.type === 'cancel') {
      // 右栏点了 ×：这一轮整体作废。标记、批注、预览过的样式全部还原，
      // 页面回到用户没动过之前的样子。
      var droppedMarks = marks.length
      dropAllDrafts()
      clearMarks(false)
      // 没标号可撤就别弹提示：右栏已经直接清过一次，命令随后才会到。
      if (droppedMarks > 0) toast('已取消这次改动')
      return
    }
    if (command.type === 'focus') {
      var el = findElement(command)
      if (!el) {
        toast('页面上找不到这个元素了', true)
        return
      }
      var mark = null
      for (var j = 0; j < marks.length; j += 1) if (marks[j].el === el) mark = marks[j]
      if (!mark) mark = addMark(el)
      if (command.ref && !mark.ref) mark.ref = command.ref
      openPanel(mark)
    }
  }

  function pollCommands() {
    if (!active || hostMode) return
    fetch(API + '/commands?since=' + pollSince, { cache: 'no-store' })
      .then(function (response) { return response.json() })
      .then(function (data) {
        var list = (data && data.commands) || []
        if (list.length) applyCommandList(list)
      })
      .catch(function () { /* the host may be restarting */ })
  }

  function clearMarks(keepStyles) {
    if (peeking) endPeek()
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      restoreText(mark)
      if (!keepStyles) {
        dropRules(mark)
        if (mark.origin) mark.el.setAttribute('style', mark.origin)
        else mark.el.removeAttribute('style')
      } else if (mark.origin !== (mark.el.getAttribute('style') || '')) {
        // The preview stays on screen after sending, but the page belongs to the user: destroy restores it.
        kept.push({ el: mark.el, baseline: mark.origin })
      }
      if (mark.marker.parentNode) mark.marker.parentNode.removeChild(mark.marker)
      if (mark.box && mark.box.parentNode) mark.box.parentNode.removeChild(mark.box)
    }
    for (var b = boxes.children.length - 1; b >= 0; b -= 1) boxes.removeChild(boxes.children[b])
    marks = []
    closeEditor()
    paint(null)
    refreshToolbar()
  }

  // ---------------------------------------------------------------- live drafts

  var draftSeq = 0
  var draftTimer = null
  var draftSignature = ''
  var warnedDraft = false
  // Draft ids are the host's row keys, so they must be unique across page loads and across
  // tabs: a recycled "d1" from a previous round collided with a spent row and the new chip
  // never showed up. A per-instance token fixes that.
  var draftToken = 'p' + Math.random().toString(36).slice(2, 7)

  function ensureDraftIds() {
    for (var i = 0; i < marks.length; i += 1) {
      // Rows restored from an older ledger entry that never was a draft (ref `el-…`, e.g. a
      // whole-page or region pick collected before this version) must not be turned into new
      // drafts: that would mint a second chip with a fresh number. They keep their original ref.
      if (!marks[i].draftId && !marks[i].restoredOnly) {
        draftSeq += 1
        marks[i].draftId = draftToken + '-' + draftSeq
      }
    }
  }

  /** Which conversation is asking. The host writes this in before injecting the picker. */
  function sessionNow() {
    try {
      return String(window.__DSH_ELEMENT_REF_SESSION__ || '')
    } catch (error) {
      return ''
    }
  }

  /** One row per pin, so the composer can list the annotations while they are still drafted. */
  function cssAdjustmentsOf(mark) {
    var out = {}
    var rules = mark.rules || {}
    var names = Object.keys(rules)
    for (var i = 0; i < names.length; i += 1) {
      var name = names[i]
      if (name === 'position' || name === 'z-index' || /^border-(top|right|bottom|left)$/.test(name)) continue
      out[name] = rules[name]
    }
    return out
  }

  function draftPayload(mark) {
    var regionBox = mark.region || (mark.regionPage ? regionViewportBox(mark) : null)
    var described = mark.scope === 'page' ? describePage() : (mark.scope === 'region' ? describeRegion(regionBox) : describe(mark.el))
    var el = mark.el
    var tag = String(el.tagName || '').toLowerCase()
    // 输入框里的字在 value 里；textContent 是空的，模型会以为这一处没有文字。
    var copy = FORM_TAGS[tag]
      ? String(el.value == null ? '' : el.value)
      : String(el.textContent || '')
    return {
      draftId: mark.draftId,
      order: mark.order,
      // The page named this object (data-dsh-annotatable="销量图"): the card and the model both
      // read it, so "the chart" and "the svg path under the cursor" stop being two things.
      name: mark.name || '',
      // Cmd/Ctrl+click marks ask the composer to send them the moment they land.
      send: mark.send === true,
      scope: described.scope || 'element',
      page: described.page,
      pageTitle: described.pageTitle,
      viewport: described.viewport,
      selector: described.selector,
      tag: described.tag,
      id: described.id,
      classes: described.classes,
      role: described.role,
      // 整页批注没有元素文字：用标题当一句话，模型才知道是哪一页。
      // 区域批注同理：必须用 describeRegion() 算出的框内文字。el 这时是 documentElement，
      // 取 el.textContent 给的就是整页前 240 字，和框住的那块毫无关系。
      text: (mark.scope === 'page' || mark.scope === 'region')
        ? String(described.text || '')
        : copy.replace(/\s+/g, ' ').trim().slice(0, 240),
      outerHTML: described.outerHTML,
      styles: described.styles,
      rect: described.rect,
      // 同源 iframe 里的元素：选择器是框架内文档里的，告诉模型去哪个框架里找。
      frame: described.frame || null,
      // 边框预览被页面压住 / SVG 图形不画边框：模型得知道预览和真机为什么不一样。
      previewLimits: mark.previewLimits || '',
      source: described.source,
      ancestors: described.ancestors,
      comment: mark.comment || '',
      adjustments: mark.adjustments,
      // The same tweaks as CSS declarations (`color: #a25757`), lifted from the preview sheet: the
      // host's verify tool compares them with what the page computes after the model's edit.
      // position/z-index and the per-side border shorthands are preview scaffolding, not asks.
      cssAdjustments: cssAdjustmentsOf(mark),
      // Where the badge was planted (page / region notes are not tied to a single box) and the
      // page-coordinate rectangle of a dragged region: enough to redraw the pin after reopening.
      anchor: pinnedScope(mark) ? mark.pin : null,
      regionPage: mark.regionPage || null,
      // 新宿主看到它就先发候选号，等 chip 真出现在输入框（宿主 /chip 确认）才定号；
      // 旧宿主不认识这个字段，照旧在落库时定号。
      hold: true,
      // The chip only shows up in the conversation the pick happened in.
      session: sessionNow(),
    }
  }

  function postDraft(body) {
    queue({ kind: 'draft', body: body })
    return null
  }

  /** Only used when the picker runs outside DSH (plain browser). */
  function directDraft(body) {
    return fetch(API + '/draft', {
      method: 'POST',
      mode: 'cors',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body),
    }).then(function (response) {
      if (!response.ok && !warnedDraft) {
        warnedDraft = true
        toast('右栏没收到这条批注（' + response.status + '）', true)
      } else if (response.ok) {
        warnedDraft = false
        // 直连兜底也要认宿主给的正式序号，页面上这一针才和 chip 对上。
        return response.json().then(function (data) {
          if (!data || !body) return
          if (body.remove) {
            // 删掉这一条以后，同轮后面的号由宿主往前顺延，回执里带着新号。
            applyRenumber(data)
            return
          }
          if (data.shown === true) {
            if (data.order) adoptOrder(body.draftId, data.ref || (body.draftId ? 'draft-' + body.draftId : ''), data.order)
            return
          }
          if (!body.draftId) return
          // 没有右栏替它往输入框里放 chip（独立浏览器直连）：这条草稿交上来就算定稿，直接向宿主确认。
          return fetch(API + '/chip', {
            method: 'POST',
            mode: 'cors',
            headers: { 'content-type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ draftId: body.draftId }),
          }).then(function (reply) {
            return reply && reply.ok ? reply.json() : null
          }).then(function (done) {
            if (done && done.ok && done.order) adoptOrder(body.draftId, done.ref || data.ref || '', done.order)
          }).catch(function () { /* 确认没送到：号码留在候选位 */ })
        }).catch(function () { /* 没有回执也不影响批注已落库 */ })
      }
    }).catch(function () {
      if (!warnedDraft) {
        warnedDraft = true
        toast('连不上 DSH（批注只留在这个页面里）', true)
      }
    })
  }

  function directCollect(descriptor) {
    return fetch(API + '/collect', {
      method: 'POST',
      mode: 'cors',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(descriptor),
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status)
      return response.json().then(function (data) {
        if (data && data.order) adoptOrder('', data.ref || '', data.order)
        return data
      })
    })
  }

  function flushDrafts() {
    draftTimer = null
    for (var i = 0; i < marks.length; i += 1) {
      // One bad row must not silence the rest: describe/serialise each mark behind its own guard.
      try {
        var mark = marks[i]
        if (!mark.draftId) continue
        // Every pin is listed right away, comment or not: the box/pin itself is already the
        // annotation, and whatever the user types afterwards updates the same row. Only a mark that
        // was explicitly withdrawn ( Esc before anything was picked ) stays out of the composer.
        if (!mark.committed) {
          if (mark.posted) {
            mark.posted = false
            mark.sentSignature = ''
            postDraft({ draftId: mark.draftId, remove: true })
          }
          continue
        }
        // 只发这一条真的变了的：确认/顺延只动号，不该把整轮草稿重新提交一遍。
        var signature = draftSignatureOf(mark)
        if (mark.posted && mark.sentSignature === signature) continue
        mark.posted = true
        mark.sentSignature = signature
        postDraft(draftPayload(mark))
      } catch (error) {
        note('flusherr', String((error && error.message) || error))
      }
    }
  }

  /** Debounced: the composer should follow the page, not every keystroke. */
  function syncDrafts() {
    if (draftTimer) clearTimeout(draftTimer)
    draftTimer = setTimeout(flushDrafts, 300)
  }

  function draftSignatureOf(mark) {
    return (
      (mark.draftId || '') + '|' + (mark.comment || '') + '|' + JSON.stringify(mark.adjustments) +
      '|' + (mark.committed ? '1' : '0') + '|' + (mark.send ? 'send' : '')
    )
  }

  function signatureOf() {
    var parts = []
    for (var i = 0; i < marks.length; i += 1) parts.push(draftSignatureOf(marks[i]))
    return parts.join(';')
  }

  /** Called from layout() and the pick paths: only talk to the host when something changed. */
  function maybeSyncDrafts() {
    // The read-only pin layer only mirrors rows the host already owns; it never writes them back.
    if (!INTERACTIVE) return
    try {
      ensureDraftIds()
      var next = signatureOf()
      if (next === draftSignature) return
      draftSignature = next
      syncDrafts()
    } catch (error) {
      note('syncerr', String((error && error.message) || error))
    }
  }

  function dropDraft(mark) {
    if (!mark || !mark.draftId) return
    draftSignature = ''
    mark.sentSignature = ''
    // 还没发出去过的草稿宿主那边没有行，不必再发一条撤回。
    if (!mark.posted) return
    mark.posted = false
    postDraft({ draftId: mark.draftId, remove: true })
  }

  function dropAllDrafts() {
    for (var i = 0; i < marks.length; i += 1) {
      marks[i].sentSignature = ''
      if (marks[i].posted && marks[i].draftId) postDraft({ draftId: marks[i].draftId, remove: true })
      marks[i].posted = false
    }
    draftSignature = ''
  }

  // ---------------------------------------------------------------- restoring from chips

  /**
   * Redraw one pin from the row the host kept for its chip. Only the selector and the stored
   * annotation are needed: the wording, the CSS preview and the order all come back from the
   * ledger, so reopening the page (or the whole app) shows the same numbers the chips carry.
   * Returns false when the element cannot be found any more (the chip itself stays untouched).
   */
  function restoreMark(row) {
    if (!row || typeof row !== 'object') return false
    var scope = row.scope === 'page' ? 'page' : (row.scope === 'region' ? 'region' : 'element')
    var order = Number(row.order) || 0
    if (!(order > 0)) return false
    for (var m = 0; m < marks.length; m += 1) if (Number(marks[m].order) === order) return false
    var el = null
    if (scope === 'element') {
      var selector = typeof row.selector === 'string' ? row.selector : ''
      if (!selector) {
        restoreMissing.push({ order: order, selector: '', why: 'no-selector' })
        return false
      }
      try { el = document.querySelector(selector) } catch (error) { el = null }
      if (!el) {
        restoreMissing.push({ order: order, selector: selector, why: 'not-found' })
        return false
      }
    } else {
      el = document.documentElement
    }
    var anchor = null
    if (row.anchor && typeof row.anchor.x === 'number' && typeof row.anchor.y === 'number') {
      anchor = { x: Number(row.anchor.x), y: Number(row.anchor.y) }
    } else if (row.pin && typeof row.pin === 'object' && typeof row.pin.x === 'number' && typeof row.pin.y === 'number') {
      anchor = { x: Number(row.pin.x), y: Number(row.pin.y) }
    }
    var regionPage = null
    if (scope === 'region') {
      var stored = row.regionPage || row.region || null
      if (stored && typeof stored.left === 'number' && typeof stored.top === 'number') {
        regionPage = {
          left: Number(stored.left),
          top: Number(stored.top),
          width: Number(stored.width) || 0,
          height: Number(stored.height) || 0,
        }
      } else if (row.rect && typeof row.rect.left === 'number' && typeof row.rect.top === 'number') {
        regionPage = {
          left: Number(row.rect.left) + (window.scrollX || 0),
          top: Number(row.rect.top) + (window.scrollY || 0),
          width: Number(row.rect.width) || 0,
          height: Number(row.rect.height) || 0,
        }
      }
      if (!regionPage) return false
      if (!anchor) anchor = { x: regionPage.left - (window.scrollX || 0), y: regionPage.top - (window.scrollY || 0) }
    }
    if (scope === 'page' && !anchor) {
      anchor = { x: Math.max(12, (window.innerWidth || 1024) - 32), y: 16 }
    }
    var draftId = typeof row.draftId === 'string' && row.draftId !== ''
      ? row.draftId
      : (typeof row.ref === 'string' && row.ref.indexOf('draft-') === 0 ? row.ref.slice(6) : '')
    var mark = addMark(el, {
      scope: scope,
      pin: scope === 'element' ? null : anchor,
      region: null,
      quiet: true,
      committed: true,
      order: order,
      settled: true,
      draftId: draftId,
    })
    if (!mark) return false
    if (scope === 'region') {
      mark.region = null
      mark.regionPage = regionPage
    }
    mark.name = typeof row.name === 'string' ? row.name : ''
    mark.ref = typeof row.ref === 'string' ? row.ref : ''
    mark.comment = typeof row.requirement === 'string'
      ? row.requirement
      : (typeof row.comment === 'string' ? row.comment : '')
    var adjustments = row.adjustments && typeof row.adjustments === 'object' ? row.adjustments : {}
    try { mark.adjustments = JSON.parse(JSON.stringify(adjustments)) } catch (error) { mark.adjustments = {} }
    // Put the text preview back exactly as the user left it. originText still holds the wording
    // the page was born with, so leaving picking mode again restores the real copy.
    if (scope === 'element' && typeof mark.adjustments['文本'] === 'string' && typeof mark.originText === 'string') {
      var copy = mark.adjustments['文本']
      if (FORM_TAGS[String(el.tagName || '').toLowerCase()]) el.value = copy
      else el.textContent = copy
    }
    var rules = row.cssAdjustments && typeof row.cssAdjustments === 'object' ? row.cssAdjustments : {}
    var names = Object.keys(rules)
    for (var r = 0; r < names.length; r += 1) {
      var value = rules[names[r]]
      if (typeof value !== 'string' || value === '') continue
      try { writeRule(mark, names[r], value) } catch (error) { /* one bad declaration must not lose the pin */ }
    }
    setSaved(mark, true)
    mark.committed = true
    mark.posted = true
    mark.restored = true
    mark.restoredOnly = !draftId
    restoredRows += 1
    if (Number(mark.order) >= nextNumber) nextNumber = Number(mark.order) + 1
    return true
  }

  function restoreBoot() {
    var rows = BOOT && Array.isArray(BOOT.rows) ? BOOT.rows : []
    for (var i = 0; i < rows.length; i += 1) {
      try { restoreMark(rows[i]) } catch (error) { note('restoreerr', String((error && error.message) || error)) }
    }
    // The rows already exist on the host: restoring is not an edit, so do not repost them.
    if (draftTimer) { clearTimeout(draftTimer); draftTimer = null }
    try { ensureDraftIds() } catch (error) { /* ignore */ }
    for (var r = 0; r < marks.length; r += 1) marks[r].sentSignature = draftSignatureOf(marks[r])
    draftSignature = signatureOf()
    layout()
    return restoredRows
  }

  // ---------------------------------------------------------------- layout

  /* 区域框此刻在视口里的位置（框记的是页面坐标，滚动时要减掉滚动量）。 */
  function regionViewportBox(mark) {
    var page = mark && mark.regionPage
    if (page) {
      var left = page.left - (window.scrollX || 0)
      var top = page.top - (window.scrollY || 0)
      return { left: left, top: top, width: page.width, height: page.height, bottom: top + page.height }
    }
    var region = mark && mark.region
    if (!region) return null
    return {
      left: region.left,
      top: region.top,
      width: region.width,
      height: region.height,
      bottom: region.top + region.height,
    }
  }

  function positionBubble(mark) {
    if (!mark) return
    var width = bubble.offsetWidth || 380
    var viewport = window.innerHeight || 0
    var left
    var top
    var area = mark.scope === 'region' ? regionViewportBox(mark) : null
    if (area) {
      /* 评论写在框外面：优先贴在框的上方，上方真没地方了才落到框的下方。 */
      left = clamp(area.left, 8, Math.max(8, window.innerWidth - width - 8))
      top = area.bottom + 10
      if (viewport - 8 - top < 150) top = Math.max(8, area.top - 10 - (bubble.offsetHeight || 44))
    } else if (pinnedScope(mark)) {
      /* 整页批注没有元素框：气泡就落在点下去的位置旁边。 */
      left = clamp(mark.pin.x - 8, 8, Math.max(8, window.innerWidth - width - 8))
      top = mark.pin.y + 16
    } else {
      var rect = boxOf(mark.el)
      left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8))
      // 始终挂在元素下方：内容变多时向下长，不会反过来把气泡上边缘往上顶。
      top = rect.bottom + 6
    }
    top = clamp(top, 8, Math.max(8, viewport - 96))
    fitBubbleComment(Math.max(96, viewport - 8 - top))
    bubble.style.left = left + 'px'
    bubble.style.top = top + 'px'
    syncScrollBars()
  }

  /* 面板放得下整块（含评论框长出来的那部分）时挂在元素下方；下方放不下、上方放得下时
     改挂上方——评论框一长高就往上方挪，属性区不会被视口底边压成一截。两边都放不下时
     选空间大的一边，交给 fitPanelComment 去缩。 */
  function panelIdeal() {
    var viewport = window.innerHeight || 0
    var cssLimit = Math.min((viewport || 720) * 0.48, 360)
    var natural = fitCommentBox(panelComment, 0)
    return Math.min(cssLimit + Math.max(0, natural - 36), Math.max(240, (viewport || 720) - 16))
  }

  function panelTop(mark) {
    var viewport = window.innerHeight || 0
    var below
    var above
    if (pinnedScope(mark)) {
      below = mark.pin.y + 16
      above = mark.pin.y - 8 - (panel.offsetHeight || 320)
    } else {
      var rect = boxOf(mark.el)
      below = rect.bottom + 10
      above = rect.top - 10 - (panel.offsetHeight || 320)
    }
    var roomBelow = viewport - 8 - below
    var roomAbove = viewport - 8 - above
    var ideal = panelIdeal()
    if (roomBelow >= ideal) return below
    if (roomAbove >= ideal) return above
    return roomAbove > roomBelow ? above : below
  }

  function positionPanel(mark) {
    if (!mark) return
    var width = panel.offsetWidth || 300
    var viewport = window.innerHeight || 0
    var left
    var top
    /* panelTop → panelIdeal 也会量一次评论框（同样的瞬态夹取），整趟摆放从头记到尾。 */
    var pinned = panelScroll ? Math.max(0, Number(panelScroll.scrollTop) || 0) : 0
    if (panelPos) {
      left = clamp(panelPos.left, 8, Math.max(8, window.innerWidth - width - 8))
      top = clamp(panelPos.top, 8, Math.max(8, viewport - 8 - 200))
    } else if (pinnedScope(mark)) {
      left = clamp(mark.pin.x - 8, 8, Math.max(8, window.innerWidth - width - 8))
      top = panelTop(mark)
    } else {
      var rect = boxOf(mark.el)
      left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8))
      top = panelTop(mark)
    }
    top = clamp(top, 8, Math.max(8, viewport - 8 - 120))
    // 视口放不下时缩面板（内部滚动），而不是把面板顶到屏幕外。
    var room = Math.max(120, viewport - 8 - top)
    fitPanelComment(room, pinned)
    restorePanelScroll(pinned)
    panel.style.left = left + 'px'
    panel.style.top = top + 'px'
    syncScrollBars()
  }

  /** Write a layout style only when its value changed: stable pins then cost no DOM mutations. */
  function styleOnce(cache, key, node, prop, value) {
    if (cache[key] === value) return
    cache[key] = value
    node.style[prop] = value
  }

  function layout() {
    /* 滚动条跟着容器走：框长高、内容变多、面板换位置之后都要重新量一次。 */
    syncScrollBars()
    /* Whether the save button is offered depends only on the annotation, not on whether the
       picker is still armed — editing a text value while the panel is open must reveal it. */
    syncSaveButton()
    /* Undo buttons follow the same rule: shown once that field has a value of its own. */
    if (activeMark) refreshUndo(activeMark)
    /* Pins are fixed-position: once they exist they must keep tracking the page even after
       picking is switched off, or a scroll leaves them frozen over unrelated content. */
    if (!active && marks.length === 0) return
    // Frames inserted after arming never fired a load at us: look again every few ticks.
    frameTicks += 1
    if (frameTicks % 4 === 0) {
      try { bindFrames() } catch (error) { /* ignore */ }
    }
    // Read every box before writing any pin style: reading after a write forces a fresh layout.
    var rects = []
    for (var r = 0; r < marks.length; r += 1) {
      var probe = marks[r]
      rects[r] = probe.el.isConnected ? boxOf(probe.el) : null
      if (!rects[r]) styleOnce(probe.__laid || (probe.__laid = {}), 'display', probe.marker, 'display', 'none')
    }
    var stacks = new Map()
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      var rect = rects[i]
      if (!rect) continue
      var laid = mark.__laid || (mark.__laid = {})
      var stacked = stacks.get(mark.el) || 0
      stacks.set(mark.el, stacked + 1)
      var left = clamp(rect.left - 11 + stacked * 24, 2, Math.max(2, window.innerWidth - 24))
      var top = clamp(rect.top - 11, 2, Math.max(2, window.innerHeight - 24))
      if (pinnedScope(mark)) {
        /* 整页的标号钉在点下去的地方，不跟着 html 的整块框跑到页面顶上去。 */
        left = clamp(mark.pin.x - 11, 2, Math.max(2, window.innerWidth - 24))
        top = clamp(mark.pin.y - 11, 2, Math.max(2, window.innerHeight - 24))
      }
      styleOnce(laid, 'left', mark.marker, 'left', left + 'px')
      styleOnce(laid, 'top', mark.marker, 'top', top + 'px')
      styleOnce(laid, 'display', mark.marker, 'display', 'grid')
      if (mark.scope === 'region' && mark.box) {
        var pageBox = mark.regionPage
        if (pageBox) {
          styleOnce(laid, 'bl', mark.box, 'left', pageBox.left - (window.scrollX || 0) + 'px')
          styleOnce(laid, 'bt', mark.box, 'top', pageBox.top - (window.scrollY || 0) + 'px')
          styleOnce(laid, 'bw', mark.box, 'width', pageBox.width + 'px')
          styleOnce(laid, 'bh', mark.box, 'height', pageBox.height + 'px')
          styleOnce(laid, 'bd', mark.box, 'display', 'block')
          var boxClass = activeMark === mark ? 'regionBox on' : 'regionBox'
          if (laid.boxClass !== boxClass) {
            laid.boxClass = boxClass
            mark.box.className = boxClass
          }
        }
      }
      // A pin whose element collapsed (its text was cleared, so it has no box left) becomes the
      // only handle on that element: let it take clicks, so the panel can be reopened.
      var openable = rect.width < 2 || rect.height < 2
      var pinClass = openable ? 'mark reopen' : 'mark'
      if (laid.className !== pinClass) {
        laid.className = pinClass
        mark.marker.className = pinClass
      }
      var pinTitle = openable
        ? '第 ' + mark.order + ' 处（元素已无可见内容，点这里继续编辑）'
        : '第 ' + mark.order + ' 处'
      if (laid.title !== pinTitle) {
        laid.title = pinTitle
        mark.marker.title = pinTitle
      }
    }
    if (activeMark) {
      paint(pinnedScope(activeMark) ? null : activeMark.el)
      if (panelOpen) positionPanel(activeMark)
      else positionBubble(activeMark)
    } else if (hovered) {
      paint(hovered)
    }
    maybeSyncDrafts()
  }

    // ---------------------------------------------------------------- events  // ---------------------------------------------------------------- events

  var regionStart = null
  var regionLive = null
  var suppressClick = false
  var REGION_MIN = 8

  function onPointerDown(event) {
    if (inOverlay(event)) return
    event.preventDefault()
    event.stopPropagation()
    // Shift+拖拽框选区域（Codex 的 area annotation）；Shift+点击不拖 = 框住这个元素，
    // Alt+点击 = 选父元素。
    if (event.shiftKey) {
      var point = topPoint(event)
      regionStart = { x: point.x, y: point.y }
      regionLive = null
    }
  }

  function onMouseMove(event) {
    if (inOverlay(event)) return
    if (regionStart) return
    // 跨域框架的透明罩子先摆到眼前：滚动之后它必须还盖在框架上，否则鼠标会落进框架里。
    if (frameCovers && frameCovers.length > 0) syncCovers()
    // The listener also runs inside same-origin frames: ask the document the pointer is over.
    // 位置变了才算重新开始计时：零位移的 mousemove 不该被当成「刚动过」。
    var was = pointerAt
    var moved = !was || Math.abs(was.x - event.clientX) > 0.5 || Math.abs(was.y - event.clientY) > 0.5
    pointerAt = {
      x: event.clientX,
      y: event.clientY,
      doc: docOf(event.target),
      since: moved ? nowMs() : was.since,
    }
    scheduleHover()
  }

  /* 指针离开整个窗口（切标签页、移到别的屏幕）时把框收起来，回来再跟着鼠标亮。 */
  function onMouseLeave(event) {
    if (event.relatedTarget) return
    cancelFrame(hoverFrame)
    hoverFrame = 0
    dropHover()
  }

  function onRegionMove(event) {
    if (!regionStart) return
    var point = topPoint(event)
    var dx = point.x - regionStart.x
    var dy = point.y - regionStart.y
    if (!regionLive && Math.abs(dx) < 6 && Math.abs(dy) < 6) return
    event.preventDefault()
    regionLive = {
      left: Math.min(regionStart.x, point.x),
      top: Math.min(regionStart.y, point.y),
      width: Math.abs(dx),
      height: Math.abs(dy),
    }
    band.style.display = 'block'
    band.style.left = regionLive.left + 'px'
    band.style.top = regionLive.top + 'px'
    band.style.width = regionLive.width + 'px'
    band.style.height = regionLive.height + 'px'
    paint(null)
  }

  function onRegionUp() {
    var start = regionStart
    var region = regionLive
    regionStart = null
    regionLive = null
    band.style.display = 'none'
    if (!start || !region) return
    if (region.width < REGION_MIN || region.height < REGION_MIN) return
    selectRegion(region, true)
  }

  /* 框完了就直接开气泡写说明：区域批注和元素批注走同一套编辑器。 */
  function selectRegion(region, fromDrag) {
    // Only a drag leaves a trailing click to swallow. Shift+click reaches here from onClick
    // itself, and suppressing the next click there would eat the user's next pick.
    if (fromDrag) suppressClick = true
    var mark = addMark(document.documentElement, {
      scope: 'region',
      pin: { x: region.left, y: region.top },
      region: region,
      // 框出来先开气泡，点 ✓ 才进 composer（空备注也能确认）。
    })
    if (mark) toast('框住了 ' + Math.round(region.width) + '×' + Math.round(region.height) + ' 的区域')
    return mark
  }

  function isEmptyMark(mark) {
    return !!mark && !mark.comment && Object.keys(mark.adjustments).length === 0
  }

  function retarget(mark, el, scope, pin, name) {
    // An untouched pin is just a placeholder: it follows the next click instead of piling up.
    mark.el = el
    mark.name = name || ''
    mark.scope = scope === 'page' ? 'page' : (scope === 'region' ? 'region' : 'element')
    mark.pin = pin || null
    mark.region = null
    mark.origin = el.getAttribute('style') || ''
    mark.baseline = mark.origin
    mark.panelBaseline = ''
    mark.originText = mark.scope === 'element' ? originalCopy(el) : ''
    mark.seed = null
    mark.adjustments = {}
    mark.comment = ''
    mark.committed = false
    commentInput.value = ''
    fitBubbleComment()
    okButton.className = 'ok'
    okButton.disabled = true
    okButton.style.cursor = 'default'
    setSaved(mark, false)
    layout()
    openEditor(mark)
    maybeSyncDrafts()
  }

  /** The badge that was clicked, if any: emptied elements can only be reopened through it. */
  function badgeMark(event) {
    var path = []
    if (typeof event.composedPath === 'function') path = event.composedPath()
    else if (event.target) path = [event.target]
    for (var i = 0; i < path.length; i += 1) {
      var node = path[i]
      if (!node || node.nodeType !== 1) continue
      if (String(node.className || '').indexOf('mark') === -1) continue
      for (var j = 0; j < marks.length; j += 1) {
        if (marks[j].marker === node) return marks[j]
      }
    }
    return null
  }

  function onClick(event) {
    if (suppressClick) {
      suppressClick = false
      event.preventDefault()
      event.stopPropagation()
      return
    }
    var badge = badgeMark(event)
    if (badge) {
      event.preventDefault()
      event.stopPropagation()
      // Same badge again = fold the panel away; another one = switch to it.
      if (panelOpen && activeMark === badge) {
        restorePreview(badge)
        closeEditor()
        return
      }
      if (activeMark && activeMark !== badge) restorePreview(activeMark)
      openEditor(badge)
      return
    }
    if (inOverlay(event)) return
    // Double-clicking an element is still "one click" for this picker: the second click must
    // not cancel the mark the first click just made.
    if (event.detail === 2) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    var raw = coverTarget(event.target) || event.target
    if (!raw || raw === host || raw.nodeType !== 1) return
    var resolved = resolveTarget(raw, event.altKey)
    var target = resolved.el
    if (!target || !target.isConnected) return
    var name = resolved.name || ''
    // Blank space inside a frame is the frame, not the page: the whole page is a top-page idea.
    var frameHost = frameHostOf(target)
    if (frameHost) {
      target = frameHost
      name = ''
    }
    var scope = isPageTarget(target) ? 'page' : 'element'
    if (scope === 'page') {
      target = document.documentElement
      name = ''
    }
    // 点下去就按点到的对象画，把悬停那套「等一下再切」清掉。
    clearHoverPending()
    hovered = target
    var pin = topPoint(event)

    // Shift+点击 = 把这一整块框成区域批注（Codex 的 area 手势），Shift+拖拽仍是自由框选；
    // 「选父元素」挪到 Alt+点击。以前 Shift+点击只是选父元素，加上元素批注要保存才上报，
    // 用户看到的就是「Shift 框选完什么都没有」。
    if (event.shiftKey) {
      var picked = boxOf(target)
      selectRegion({ left: picked.left, top: picked.top, width: picked.width, height: picked.height })
      return
    }

    // Cmd/Ctrl+click sends this annotation right away (the Codex shortcut): no bubble, no
    // confirmation, one chip in the composer and the round goes out by itself.
    if (event.metaKey || event.ctrlKey) {
      var instant = null
      for (var k = 0; k < marks.length; k += 1) {
        if (marks[k].el === target && (marks[k].scope || 'element') === scope) {
          instant = marks[k]
          break
        }
      }
      if (!instant) instant = addMark(target, { scope: scope, pin: pin, quiet: true, name: name })
      instant.send = true
      instant.committed = true
      if (activeMark && activeMark !== instant) restorePreview(activeMark)
      closeEditor()
      // Publish now, and hand the debounce the signature of what was just published: otherwise
      // the 300ms timer would post the same row again right after the composer consumed it.
      if (draftTimer) {
        clearTimeout(draftTimer)
        draftTimer = null
      }
      ensureDraftIds()
      draftSignature = signatureOf()
      flushDrafts()
      toast('已发送这一处')
      return
    }

    for (var i = 0; i < marks.length; i += 1) {
      if (marks[i].el === target && (marks[i].scope || 'element') === scope) {
        // Clicking the very same element again (nothing written, nothing changed) = cancel it.
        // Only while it is unconfirmed, though: a confirmed pin with an empty comment is a real
        // annotation now, and clicking it again must reopen it, not throw it away.
        if (!marks[i].committed && isEmptyMark(marks[i]) && !commentInput.value.trim()) {
          removeMark(marks[i])
          toast('已取消这一处批注')
          return
        }
        openEditor(marks[i])
        return
      }
    }

    if (panelOpen) {
      toast('先保存或取消这一处的调节，再加下一个')
      return
    }

    if (activeMark && bubble.style.display !== 'none') {
      var typed = commentInput.value.trim()
      if (typed || activeMark.comment || Object.keys(activeMark.adjustments).length > 0) {
        toast('先点 ✓ 确认这一处，再加下一个')
        return
      }
      // An untouched pick is just a placeholder that follows the next click. A confirmed pin is
      // not: ✓ published it, so it stays where it is and this click starts the next pin.
      if (!activeMark.committed) {
        retarget(activeMark, target, scope, pin, name)
        return
      }
    }

    // Only an unconfirmed placeholder may be retargeted: a pin confirmed with an empty comment
    // is a real annotation ("this spot"), and swallowing it silently loses the user's pick.
    var blank = null
    for (var j = 0; j < marks.length; j += 1) if (!marks[j].committed && isEmptyMark(marks[j])) blank = marks[j]
    if (blank) {
      retarget(blank, target, scope, pin, name)
      return
    }

    addMark(target, { scope: scope, pin: pin, name: name })
  }

  /**
   * Events from inside our Shadow DOM arrive retargeted at the host, so `event.target` is the host
   * element — never the field itself. Reading the composed path is the only way to tell which
   * input actually has focus.
   */
  function inNode(node, event) {
    if (!node || !event) return false
    if (event.target === node) return true
    var path = typeof event.composedPath === 'function' ? event.composedPath() : null
    if (path) for (var i = 0; i < path.length; i += 1) if (path[i] === node) return true
    return false
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (panelOpen && activeMark) savePanel(activeMark)
      else if (activeMark) commitComment(activeMark)
      else destroy()
      return
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !panelOpen && activeMark && inNode(commentInput, event)) {
      event.preventDefault()
      event.stopPropagation()
      commitComment(activeMark)
      return
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && panelOpen && activeMark) {
      event.preventDefault()
      event.stopPropagation()
      savePanel(activeMark)
    }
  }

  /* 页面滚动的重排合并到下一帧：一次滚动可能连发好几个事件，每个都跑整趟 layout 会卡。 */
  var scrollFrame = 0

  function onScroll(event) {
    /* 我们自己的滚动（面板属性区、评论框）不需要重排：面板是固定定位的，内部滚动
       不改变任何引脚/气泡的位置。以前这些事件也会触发一整趟 layout，滚起来就卡。 */
    var path = event && typeof event.composedPath === 'function' ? event.composedPath() : null
    if (path && path.indexOf(host) !== -1) return
    if (scrollFrame) return
    scrollFrame = nextFrame(function () {
      scrollFrame = 0
      followScroll()
      if (frameCovers && frameCovers.length > 0) syncCovers()
      layout()
      // 指针没动，页面动了：指针下面换了个对象也要重新算，不然框会停在滚过去的元素上。
      if (pointerAt && active && !regionStart) scheduleHover()
    })
  }

  commentInput.addEventListener('input', function () {
    if (activeMark && bubble.style.display !== 'none') {
      activeMark.comment = commentInput.value.replace(/\s+$/, '')
      maybeSyncDrafts()
    }
    syncSaveButton()
    fitBubbleComment()
    if (activeMark) positionBubble(activeMark)
    refitCommentsSoon()
  })
  panelComment.addEventListener('input', function () {
    if (!activeMark) return
    // Same field, two places: the panel and the pill stay in step.
    activeMark.comment = panelComment.value.replace(/\s+$/, '')
    commentInput.value = panelComment.value
    maybeSyncDrafts()
    syncSaveButton()
    fitPanelComment()
    if (panelOpen) positionPanel(activeMark)
    refitCommentsSoon()
  })

  // Drag the panel by its frame; inputs keep their own cursor and never start a drag.
  var dragOrigin = null

  function onPanelDown(event) {
    if (!panelOpen || !inOverlay(event)) return
    var tag = event.target && event.target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
    // 滚动条上的按下是点箭头、拖滑块，不是拖动面板。
    if (inScrollBar(event.target)) return
    var box = panel.getBoundingClientRect()
    dragOrigin = { x: event.clientX, y: event.clientY, left: box.left, top: box.top }
    panel.classList.add('dragging')
    event.preventDefault()
  }

  function onDragMove(event) {
    if (!dragOrigin) return
    var width = panel.offsetWidth || 300
    var height = panel.offsetHeight || 380
    panelPos = {
      left: clamp(dragOrigin.left + event.clientX - dragOrigin.x, 8, Math.max(8, window.innerWidth - width - 8)),
      top: clamp(dragOrigin.top + event.clientY - dragOrigin.y, 8, Math.max(8, window.innerHeight - height - 8)),
    }
    positionPanel(activeMark)
  }

  function onDragUp() {
    if (!dragOrigin) return
    dragOrigin = null
    panel.classList.remove('dragging')
  }

  panel.addEventListener('pointerdown', onPanelDown)
  /* 滚轮先交给浏览器自己滚：原生滚动在合成线程上跑，最丝滑。早先担心侧栏 webview
     把滚轮吃掉，才一直用 preventDefault + scrollTop 接管，但那样每一格都是硬跳，手感很糙。
     这里改成「先看浏览器滚不滚」：连续两次滚轮之间内容没动，才判定这层滚动被外层吃掉，
     之后由我们自己滚。 */
  /* 浏览器滚过这一层就会派发 scroll 事件；这一串滚轮期间一次 scroll 都没有，才说明被外层吃掉了。 */
  var wheelWatch = { manual: false, stamps: [], scrolls: 0, left: 0 }
  if (panelScroll) {
    panelScroll.addEventListener('scroll', function () {
      wheelWatch.scrolls += 1
    }, { passive: true })
  }
  panel.addEventListener('wheel', function (event) {
    if (!panelScroll || event.target === panelComment) return
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    var range = panelScroll.scrollHeight - panelScroll.clientHeight
    if (range <= 0) return
    var step = event.deltaY
    if (event.deltaMode === 1) step *= 20
    else if (event.deltaMode === 2) step *= panelScroll.clientHeight
    if (!step) return
    var before = panelScroll.scrollTop
    if ((step < 0 && before <= 0) || (step > 0 && before >= range)) return
    if (!wheelWatch.manual) {
      var now = Date.now()
      wheelWatch.stamps.push(now)
      while (wheelWatch.stamps.length && now - wheelWatch.stamps[0] > 400) wheelWatch.stamps.shift()
      if (wheelWatch.stamps.length === 1) wheelWatch.left = wheelWatch.scrolls
      /* 400ms 内滚了三下，这一段里一个 scroll 都没派发：认定原生滚动不可用，之后自己滚。 */
      if (wheelWatch.stamps.length >= 3 && wheelWatch.scrolls === wheelWatch.left) wheelWatch.manual = true
      else return
    }
    panelScroll.scrollTop = clamp(before + step, 0, range)
    event.preventDefault()
    event.stopPropagation()
  }, { passive: false })
  okButton.addEventListener('click', function (event) {
    event.preventDefault()
    event.stopPropagation()
    if (activeMark) commitComment(activeMark)
  })
  tweakButton.addEventListener('click', function (event) {
    event.preventDefault()
    event.stopPropagation()
    if (activeMark) openPanel(activeMark)
  })
  cancelPanelButton.addEventListener('click', function (event) {
    event.preventDefault()
    event.stopPropagation()
    if (activeMark) cancelPanel(activeMark)
  })
  savePanelButton.addEventListener('click', function (event) {
    event.preventDefault()
    event.stopPropagation()
    if (activeMark && !savePanelButton.disabled) savePanel(activeMark)
  })

  /**
   * Leave picking mode. Must be safe to call twice and must never stop halfway: it used to set
   * `active = false` first and then do the cleanup, so one throw left a picker that kept
   * highlighting while every later destroy() returned early — the page looked impossible to stop.
   */
  function destroy(options) {
    endStepHold()
    if (!active && !host.parentNode && !window[KEY]) return
    active = false
    var safe = function (step) { try { step() } catch (error) { /* one bad step must not stop the rest */ } }
    safe(function () { endPeek() })
    safe(function () { cancelBarDrag() })
    // Leaving picking mode never withdraws chips: they belong to the conversation until the user
    // sends or discards them. Publish whatever the debounce was still holding, then just let go
    // of the page (pins and live previews are restored by clearMarks below).
    safe(function () {
      if (!draftTimer) return
      clearTimeout(draftTimer)
      draftTimer = null
      flushDrafts()
      draftSignature = signatureOf()
    })
    safe(function () { if (draftTimer) clearTimeout(draftTimer) })
    safe(function () { if (fallbackTimer) clearTimeout(fallbackTimer) })
    safe(function () { if (flushTimer) clearTimeout(flushTimer) })
    safe(function () { cancelFrame(hoverFrame) })
    safe(function () { cancelFrame(chaseFrame) })
    safe(function () { cancelFrame(scrollFrame) })
    safe(function () { clearHoverPending() })
    safe(function () { if (scrollQuietTimer) clearTimeout(scrollQuietTimer) })
    safe(function () { scrollQuietTimer = 0 })
    safe(function () { pointerAt = null })
    safe(function () { window.removeEventListener('pointerdown', onPointerDown, true) })
    safe(function () { window.removeEventListener('mousemove', onMouseMove, true) })
    safe(function () { window.removeEventListener('mouseleave', onMouseLeave, true) })
    safe(function () { window.removeEventListener('pointermove', onDragMove, true) })
    safe(function () { window.removeEventListener('pointermove', onRegionMove, true) })
    safe(function () { window.removeEventListener('pointerup', onDragUp, true) })
    safe(function () { window.removeEventListener('pointerup', onRegionUp, true) })
    safe(function () { window.removeEventListener('click', onClick, true) })
    safe(function () { window.removeEventListener('keydown', onKeyDown, true) })
    safe(function () { window.removeEventListener('scroll', onScroll, true) })
    safe(function () { window.removeEventListener('load', bindFrames, true) })
    safe(function () { window.removeEventListener('pointermove', onBarDragMove, true) })
    safe(function () { window.removeEventListener('pointerup', onBarRelease, true) })
    safe(function () { window.removeEventListener('pointercancel', onBarRelease, true) })
    safe(function () { window.removeEventListener('blur', onBarWindowBlur, true) })
    safe(unbindFrames)
    safe(function () { if (layoutTimer) clearInterval(layoutTimer) })
    safe(function () { if (pollTimer) clearInterval(pollTimer) })
    safe(function () { if (orphanTimer) clearInterval(orphanTimer) })
    safe(function () { clearMarks(false) })
    safe(function () {
      for (var i = 0; i < kept.length; i += 1) {
        if (!kept[i].el.isConnected) continue
        if (kept[i].baseline) kept[i].el.setAttribute('style', kept[i].baseline)
        else kept[i].el.removeAttribute('style')
      }
      kept = []
    })
    safe(function () { if (host.parentNode) host.parentNode.removeChild(host) })
    safe(function () { if (window[KEY]) delete window[KEY] })
  }

  if (INTERACTIVE) {
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('mousemove', onMouseMove, true)
    window.addEventListener('mouseleave', onMouseLeave, true)
    window.addEventListener('pointermove', onDragMove, true)
    window.addEventListener('pointermove', onRegionMove, true)
    window.addEventListener('pointerup', onDragUp, true)
    window.addEventListener('pointerup', onRegionUp, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKeyDown, true)
  }
  // Scrolling is layout, not picking: a read-only pin has to stay glued to its element too.
  window.addEventListener('scroll', onScroll, true)

  /* 同源 iframe 的文档也挂同一套监听（见「同源 iframe」一节）。跨域框架读 contentDocument
   * 会抛错，跳过：它只能选到 <iframe> 本身。 */
  var FRAME_HANDLERS = {
    pointerdown: [onPointerDown],
    mousemove: [onMouseMove],
    pointermove: [onDragMove, onRegionMove],
    pointerup: [onDragUp, onRegionUp],
    click: [onClick],
    keydown: [onKeyDown],
  }
  var boundDocs = []

  function listenIn(doc, on) {
    for (var type in FRAME_HANDLERS) {
      if (!Object.prototype.hasOwnProperty.call(FRAME_HANDLERS, type)) continue
      var handlers = FRAME_HANDLERS[type]
      for (var j = 0; j < handlers.length; j += 1) {
        if (on) doc.addEventListener(type, handlers[j], true)
        else doc.removeEventListener(type, handlers[j], true)
      }
    }
  }

  /* 跨域 iframe 不把鼠标事件交给上层文档：选的时候在它上面盖一层透明的东西，
     指到、点到的是这层，再换回 <iframe> 元素本身。同源框架不需要，里面的内容直接能选。 */
  var FRAME_COVER_ATTR = 'data-element-ref-frame-cover'
  var frameCovers = []

  function coverTarget(node) {
    if (!node || node.nodeType !== 1 || typeof node.hasAttribute !== 'function') return null
    return node.hasAttribute(FRAME_COVER_ATTR) ? node.__frame || null : null
  }

  /**
   * 罩子用 position:fixed，坐标就是视口坐标：每次滚动/缩放/悬停前按框架现在的盒子摆一遍。
   * 不摆就会像之前那样——页面一滚，罩子还留在原来的地方，鼠标直接落进跨域框架里，
   * 顶层根本收不到 mousemove，只能眼睁睁看着整个 iframe 选不中。
   */
  function placeCover(cover) {
    var frame = cover.__frame
    if (!frame || !frame.isConnected) return false
    var box = boxOf(frame)
    if (!box.width || !box.height) return false
    cover.style.cssText = 'position:fixed;left:' + box.left + 'px;top:' + box.top + 'px;width:' + box.width +
      'px;height:' + box.height + 'px;z-index:2147483645;pointer-events:auto;cursor:crosshair;background:transparent'
    return true
  }

  function syncCovers() {
    if (!frameCovers.length) return
    for (var i = frameCovers.length - 1; i >= 0; i -= 1) {
      if (placeCover(frameCovers[i])) continue
      var gone = frameCovers[i]
      if (gone.__frame) gone.__frame.__dshElementRefCover = null
      if (gone.parentNode) gone.parentNode.removeChild(gone)
      frameCovers.splice(i, 1)
    }
  }

  function coverFrames() {
    var docs = [document].concat(boundDocs)
    var kept = []
    for (var d = 0; d < docs.length; d += 1) {
      var frames = []
      try { frames = Array.prototype.slice.call(docs[d].querySelectorAll('iframe')) } catch (error) { frames = [] }
      for (var i = 0; i < frames.length; i += 1) {
        var frame = frames[i]
        if (sameOriginDocOf(frame) || !frame.isConnected) continue
        var box = boxOf(frame)
        if (!box.width || !box.height) continue
        var cover = frame.__dshElementRefCover
        if (!cover || !cover.isConnected) {
          cover = document.createElement('div')
          cover.setAttribute(FRAME_COVER_ATTR, '')
          cover.title = '跨域 iframe：只能整个选'
          cover.__frame = frame
          frame.__dshElementRefCover = cover
          frameCovers.push(cover)
          document.documentElement.appendChild(cover)
        }
        placeCover(cover)
        kept.push(cover)
      }
    }
    for (var c = frameCovers.length - 1; c >= 0; c -= 1) {
      if (kept.indexOf(frameCovers[c]) !== -1) continue
      var gone = frameCovers[c]
      if (gone.__frame) gone.__frame.__dshElementRefCover = null
      if (gone.parentNode) gone.parentNode.removeChild(gone)
      frameCovers.splice(c, 1)
    }
  }

  function clearFrameCovers() {
    for (var i = 0; i < frameCovers.length; i += 1) {
      var cover = frameCovers[i]
      if (cover.__frame) cover.__frame.__dshElementRefCover = null
      if (cover.parentNode) cover.parentNode.removeChild(cover)
    }
    frameCovers = []
  }

  function sameOriginDocOf(frame) {
    var doc = null
    try { doc = frame.contentDocument } catch (error) { doc = null }
    // A document we may read belongs to exactly this frame; anything else is not ours.
    if (!doc || doc === document || frameElementOf(doc) !== frame) return null
    return doc
  }

  /** Listen inside every same-origin frame document reachable from the top (nested two deep). */
  function bindFrames() {
    var queue = [{ doc: document, depth: 0 }]
    var visited = 0
    while (queue.length && visited < 40) {
      var item = queue.shift()
      visited += 1
      var frames = []
      try { frames = Array.prototype.slice.call(item.doc.querySelectorAll('iframe')) } catch (error) { frames = [] }
      for (var i = 0; i < frames.length; i += 1) {
        var doc = sameOriginDocOf(frames[i])
        if (!doc || boundDocs.indexOf(doc) !== -1) continue
        listenIn(doc, true)
        boundDocs.push(doc)
        if (item.depth < 2) queue.push({ doc: doc, depth: item.depth + 1 })
      }
    }
    coverFrames()
  }

  function unbindFrames() {
    clearFrameCovers()
    for (var i = 0; i < boundDocs.length; i += 1) {
      try { listenIn(boundDocs[i], false) } catch (error) { /* a frame that went away */ }
    }
    boundDocs = []
  }

  if (INTERACTIVE) bindFrames()
  // A frame that loads later (or is inserted later) gets its listeners when it fires load, and
  // the layout pass re-checks every few ticks for frames that never fired one at the top.
  if (INTERACTIVE) window.addEventListener('load', bindFrames, true)
  var frameTicks = 0

  layoutTimer = setInterval(layout, 300)
  if (INTERACTIVE) {
    pollTimer = setInterval(pollCommands, 900)
    pollCommands()
  }
  // A restore boot brings the pins back from the chips the sidebar handed over. A pick boot may
  // carry rows too (turning picking back on while chips are waiting): redraw those, then continue
  // adding new pins with the batch's next number.
  if (BOOT) restoreBoot()
  /** The host renderer calls this right after injecting: no direct network from the page. */
  function useHost(flag) {
    hostMode = flag !== false
    if (hostMode) {
      lastHostCall = Date.now()
      if (pollTimer) {
        clearInterval(pollTimer)
        pollTimer = null
      }
    } else if (INTERACTIVE && active && !pollTimer) {
      pollTimer = setInterval(pollCommands, 900)
      pollCommands()
    }
    if (hostMode && flushTimer) {
      clearTimeout(flushTimer)
      flushTimer = null
    }
    return hostMode
  }

  /**
   * Stay only while the sidebar keeps talking to us.
   *
   * The sidebar can reload (hot update, reopening the panel) and leave this script running with
   * nothing on the other end — the page then highlights elements for a session that no longer
   * exists, which reads as "picking switched itself on". The host pings on every bridge tick, so
   * a few seconds of silence is proof nobody is listening: pack up.
   */
  var lastHostCall = Date.now()
  // 只读回放层不跟侧栏保活，也不需要定时器空转。
  var orphanTimer = INTERACTIVE ? setInterval(function () {
    if (!active) return
    if (Date.now() - lastHostCall < ORPHAN_MS) return
    try { destroy({ keepDrafts: true }) } catch (error) { /* already gone */ }
  }, 1500) : null
  if (orphanTimer && typeof orphanTimer.unref === 'function') orphanTimer.unref()

  /** Host pulls the queue (a JSON string, so it survives executeJavaScript). */
  function drainPublic() {
    return drain()
  }

  /** Host pushes sidebar commands in (also JSON). */
  function applyCommands(json) {
    var list = []
    try { list = JSON.parse(json) } catch (error) { return 0 }
    if (!list || !list.length) return 0
    applyCommandList(list)
    return list.length
  }

  /** One sidebar batch: shared lookup index and one repaint for all order changes. */
  function applyCommandList(list) {
    var previousIndex = orderIndex
    orderIndex = buildMarkIndex()
    orderBatchDepth += 1
    try {
      for (var i = 0; i < list.length; i += 1) {
        pollSince = Math.max(pollSince, Number(list[i].id) || 0)
        applyCommand(list[i])
      }
    } finally {
      orderBatchDepth -= 1
      orderIndex = previousIndex
      if (orderBatchDepth === 0) paintOrderChanges(false)
    }
    return list.length
  }

  /**
   * Sidebar's ✕ / a finished send: throw the whole round away — pins, previews and drafts.
   * Clearing ends the round, so the picker also stands down: nothing stays highlighted, and
   * picking resumes only when the address-row button is pressed again.
   */
  function clearAllPublic() {
    var dropped = marks.length
    clearMarks(false)
    if (!marks.length) standDown()
    return dropped
  }

  /**
   * Leave picking mode from the inside. The host may not know which frame holds the picker, so
   * a finished round has to be able to end itself here instead of waiting to be told.
   */
  function standDown() {
    try {
      destroy()
    } catch (error) {
      /* leaving is best effort; a reload always wins */
    }
  }

  /**
   * Where a pin's element sits on screen right now, in viewport pixels. The host needs this to
   * crop a screenshot of it: an <img>/<svg>/<canvas> carries no pixels of its own in the markup
   * we send, so the only honest way to show the model what it looks like is to photograph it.
   */
  /**
   * Which pin a host row means. The row's ref is minted by the host (`draft-<id>` while the note is
   * still being written), so an exact match is not enough: the draft id and the selector are the
   * other two names the same element travels under.
   */
  function markFor(ref, selector) {
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (ref && mark.ref === ref) return mark
      if (ref && 'draft-' + mark.draftId === ref) return mark
    }
    if (selector) {
      for (var j = 0; j < marks.length; j += 1) {
        if (marks[j].el && selectorFor(marks[j].el) === selector) return marks[j]
      }
    }
    return null
  }

  var shotFrameNodes = []

  function clearShotFrames() {
    for (var k = 0; k < shotFrameNodes.length; k += 1) {
      var old = shotFrameNodes[k]
      if (old && old.parentNode) old.parentNode.removeChild(old)
    }
    shotFrameNodes = []
  }

  /**
   * A full-page shot has to carry the annotation itself: keep a dashed frame around every pinned
   * element (a region or a page already owns its box / its pin) and let the hover chrome step
   * aside. Frames are clamped to the viewport — a screenshot can only photograph what is on
   * screen — and an element that is scrolled away simply gets no frame, the pin stays put.
   *
   * When the caller names the annotation being photographed, only that element is framed. Older
   * clients say nothing about which one they want, so they keep the old every-pin behaviour.
   */
  function drawShotFrames(onlyRef) {
    clearShotFrames()
    var single = typeof onlyRef === 'string' && onlyRef !== ''
    var chosen = single ? markFor(onlyRef) : null
    if (single && !chosen) return
    for (var i = 0; i < marks.length; i += 1) {
      var mark = marks[i]
      if (!mark || mark.scope !== 'element') continue
      if (single && mark !== chosen) continue
      var rect = mark.el && mark.el.getBoundingClientRect ? boxOf(mark.el) : null
      if (!rect) continue
      var left = Math.max(0, Math.round(rect.left - 2))
      var top = Math.max(0, Math.round(rect.top - 2))
      var right = Math.min(window.innerWidth, Math.round(rect.right + 2))
      var bottom = Math.min(window.innerHeight, Math.round(rect.bottom + 2))
      if (right - left < 2 || bottom - top < 2) continue
      var frame = document.createElement('div')
      frame.className = 'shotFrame'
      frame.style.left = left + 'px'
      frame.style.top = top + 'px'
      frame.style.width = right - left + 'px'
      frame.style.height = bottom - top + 'px'
      shadow.appendChild(frame)
      shotFrameNodes.push(frame)
    }
  }

  /**
   * Hide our own decorations (pin badges, hover box, panel) while a screenshot is taken — an
   * element's portrait should not have our blue number baked into the corner. A full-page shot
   * keeps the annotation itself: the pins, the region boxes and a dashed frame around the element
   * being photographed stay in the picture while the pointer-following chrome steps aside. Resolves
   * after two frames, so the compositor has actually painted the version without them.
   */
  function overlayHidden(hidden, keepMarks, onlyRef) {
    if (hidden && keepMarks) {
      host.classList.add('shot-marks')
      host.style.visibility = ''
      drawShotFrames(onlyRef)
    } else {
      host.classList.remove('shot-marks')
      host.style.visibility = hidden ? 'hidden' : ''
      clearShotFrames()
    }
    if (!hidden) return Promise.resolve(true)
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { resolve(true) })
      })
    })
  }

  function rectOf(ref, selector) {
    var mark = markFor(ref, selector)
    if (!mark) return null
    // A region is the rectangle the user drew, not the element behind it (that element is the
    // whole document, so cropping it would photograph the entire page). The box already lives in
    // viewport coordinates, which is exactly what capturePage wants.
    if (mark.region) {
      var box = mark.region
      var rl = Math.max(0, Math.round(box.left))
      var rt = Math.max(0, Math.round(box.top))
      var rr = Math.min(window.innerWidth, Math.round(box.left + box.width))
      var rb = Math.min(window.innerHeight, Math.round(box.top + box.height))
      if (rr - rl < 1 || rb - rt < 1) return null
      return { x: rl, y: rt, width: rr - rl, height: rb - rt, tag: 'region' }
    }
    var el = mark.el
    if (!el || !el.getBoundingClientRect) return null
    // The screenshot is of the top page, so an element inside a frame is cropped where the
    // frame shows it.
    var rect = boxOf(el)
    // A screenshot can only capture what is on screen: scroll a scrolled-away element back into
    // view first, otherwise the crop would photograph whatever happens to be there instead.
    var off = rect.bottom <= 0 || rect.right <= 0
      || rect.top >= window.innerHeight || rect.left >= window.innerWidth
    if (off && el.scrollIntoView) {
      try { el.scrollIntoView({ block: 'center', inline: 'center' }) } catch (error) { el.scrollIntoView() }
      rect = boxOf(el)
    }
    if (rect.width < 1 || rect.height < 1) return null
    // Clamp to the viewport, so a half-visible element still yields a sane crop.
    var left = Math.max(0, Math.round(rect.left))
    var top = Math.max(0, Math.round(rect.top))
    var right = Math.min(window.innerWidth, Math.round(rect.right))
    var bottom = Math.min(window.innerHeight, Math.round(rect.bottom))
    if (right - left < 1 || bottom - top < 1) return null
    return {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
      tag: String(el.tagName || '').toLowerCase(),
    }
  }

  window[KEY] = {
    destroy: destroy,
    describe: describe,
    api: API,
    borderReport: function () {
      return marks.map(function (mark) {
        var cs = null
        try { cs = window.getComputedStyle(mark.el) } catch (error) { cs = null }
        var rect = null
        try { rect = mark.el.getBoundingClientRect() } catch (error) { rect = null }
        /* Whose pixels win two px below the top edge? If that is not our element, the
           border is painted but covered by a sibling overlay (Baidu does this on banners). */
        var onTop = ''
        var covered = null
        if (rect) {
          try {
            var hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 2)
            if (hit) {
              onTop = String(hit.tagName || '').toLowerCase() + '.' + String(hit.className || '').slice(0, 40)
              covered = hit !== mark.el && !mark.el.contains(hit)
            }
          } catch (error) { onTop = '' }
        }
        return {
          ref: mark.ref,
          tag: String(mark.el.tagName || '').toLowerCase(),
          width: String(mark.adjustments['边框宽度'] || ''),
          top: cs ? String(cs.borderTopWidth) : '',
          topStyle: cs ? String(cs.borderTopStyle) : '',
          bottom: cs ? String(cs.borderBottomWidth) : '',
          radius: cs ? String(cs.borderTopLeftRadius) : '',
          pos: cs ? String(cs.position) : '',
          z: cs ? String(cs.zIndex) : '',
          y: rect ? Math.round(rect.top) : null,
          h: rect ? Math.round(rect.height) : null,
          onTop: onTop,
          covered: covered,
          inline: String(mark.el.getAttribute('style') || '').slice(-120),
        }
      })
    },
    version: 155,
    // 面板按元素能力裁剪字段（图片没有文本类控件）；对外暴露一份，测试与排查不用点页面。
    profile: elementProfile,
    resolveTarget: resolveTarget,
    clearAll: clearAllPublic,
    rectOf: rectOf,
    overlayHidden: overlayHidden,
    state: function () {
      return {
        installed: active,
        marks: marks.length,
        active: !!activeMark,
        panel: panelOpen,
        saved: marks.filter(function (m) { return m.saved }).length,
        // Which host row each pin belongs to — the sidebar's × deletes by ref.
        refs: marks.map(function (m) { return m.ref || '' }),
        // Diagnostics for "the pin is there but no chip shows up": what each mark is, whether it
        // was ever posted, and the last hops of the outbox (q / drain / direct / syncerr).
        scopes: marks.map(function (m) { return m.scope || '' }),
        committed: marks.map(function (m) { return m.committed ? 1 : 0 }),
        posted: marks.map(function (m) { return m.posted ? 1 : 0 }),
        outbox: outbox.length,
        host: !!hostMode,
        drainAge: Date.now() - lastDrainAt,
        trace: trace.slice(-14),
        api: API,
        mode: INTERACTIVE ? 'pick' : 'restore',
        restored: restoredRows,
        missing: restoreMissing.slice(),
        nextOrder: nextNumber,
        orders: marks.map(function (m) { return m.order }),
        settled: marks.map(function (m) { return m.settled === true ? 1 : 0 }),
        toolbar: !!refbar,
        barHidden: marksHidden,
        peeking: peeking,
        barPos: barPos ? { left: barPos.left, top: barPos.top } : null,
      }
    },
    useHost: useHost,
    drain: drainPublic,
    applyCommands: applyCommands,
  }
  if (INTERACTIVE) toast('点选已开启：点选或拖框加批注，Esc 退出')
})()
