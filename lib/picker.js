(function () {
  var API = '%%ENDPOINT%%'
  var KEY = '__DSH_ELEMENT_REF__'
  var previous = window[KEY]
  if (previous && typeof previous.destroy === 'function') {
    try { previous.destroy({ keepDrafts: true }) } catch (error) {   }
  }
  try {
    var strays = document.querySelectorAll('[data-dsh-element-ref]')
    for (var stray = 0; stray < strays.length; stray += 1) {
      if (strays[stray].parentNode) strays[stray].parentNode.removeChild(strays[stray])
    }
  } catch (error) {   }
  if (window[KEY]) {
    try { delete window[KEY] } catch (error) {   }
  }
  if (window.__DSH_ELEMENT_REF_GO__ !== true) return
  try { delete window.__DSH_ELEMENT_REF_GO__ } catch (error) {   }
  var BOOT = null
  try {
    if (window.__DSH_ELEMENT_REF_BOOT__ && typeof window.__DSH_ELEMENT_REF_BOOT__ === 'object') {
      BOOT = window.__DSH_ELEMENT_REF_BOOT__
    }
  } catch (error) { BOOT = null }
  try { delete window.__DSH_ELEMENT_REF_BOOT__ } catch (error) {   }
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
    '.outline{position:fixed;border:2px solid #2f6bff;background:rgba(47,107,255,.08);border-radius:0;',
    'transition:left 80ms cubic-bezier(.2,.7,.2,1),top 80ms cubic-bezier(.2,.7,.2,1),',
    'width 80ms cubic-bezier(.2,.7,.2,1),height 80ms cubic-bezier(.2,.7,.2,1);',
    'box-shadow:0 0 0 1px rgba(255,255,255,.6) inset,0 0 0 3px rgba(47,107,255,.1);pointer-events:none}',
    '.tag{position:fixed;max-width:60vw;padding:5px 11px;border-radius:999px;background:#2f6bff;color:#fff;',
    'font:500 12.5px/17px ' + MONO_FONT + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;',
    'transition:left 80ms cubic-bezier(.2,.7,.2,1),top 80ms cubic-bezier(.2,.7,.2,1);',
    'box-shadow:0 8px 22px -6px rgba(47,107,255,.85);pointer-events:none}',
    '.band{position:fixed;display:none;border:1.5px dashed #2f6bff;background:rgba(47,107,255,.12);',
    'border-radius:0;pointer-events:none;z-index:2147483642}',
    '.regionBox{position:fixed;display:none;border:2px dashed #2f6bff;background:rgba(47,107,255,.07);',
    'border-radius:0;pointer-events:none;z-index:2147483641}',
    '.regionBox.on{box-shadow:0 0 0 3px rgba(47,107,255,.16),0 0 0 1px rgba(255,255,255,.65) inset}',
    ':host(.shot-marks) .pill,:host(.shot-marks) .panel,:host(.shot-marks) .toasts,',
    ':host(.shot-marks) .outline,:host(.shot-marks) .tag,:host(.shot-marks) .band{display:none!important}',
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
    'z-index:2147483643}',
    '.mark:hover{transform:scale(1.08)}',
    '.mark.on{box-shadow:0 4px 10px rgba(15,23,42,.32),0 0 0 2px rgba(47,107,255,.35)}',
    '.mark.reopen{pointer-events:auto;cursor:pointer}',
    '.pill,.panel{z-index:2147483644}',
    '.pill{position:fixed;display:none;align-items:center;gap:7px;width:min(352px,84vw);padding:5px 7px 5px 5px;',
    'border-radius:999px;background:var(--dsh-bg);border:1px solid var(--dsh-line);pointer-events:auto;',
    'box-shadow:var(--dsh-shadow-pop)}',
    '.pill.tall{border-radius:22px;align-items:flex-start}',
    '.pill.tall .ok{align-self:flex-end}',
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
    '.ok.ready{background:#fff;color:#2f6bff;box-shadow:0 6px 16px -6px rgba(15,23,42,.35),0 0 0 1px rgba(15,23,42,.08) inset}',
    '.ok.ready:hover{background:#2f6bff;color:#fff;box-shadow:0 8px 18px -8px rgba(47,107,255,.9)}',
    '.ok.ready:active{transform:scale(.94)}',
    '.panel{position:fixed;display:none;flex-direction:column;width:min(352px,86vw);max-height:min(46vh,330px);',
    'border-radius:22px;background:var(--dsh-bg);color:var(--dsh-ink);pointer-events:auto;overflow:hidden;cursor:grab;',
    'border:1px solid var(--dsh-line);font:13px/20px ' + UI_FONT + ';',
    'box-shadow:var(--dsh-shadow-panel)}',
    '.panel.dragging{cursor:grabbing}',
    '.panel .pscroll,.panel .pfoot,.panel .pcsection{cursor:auto}',
    '.panel .phead{cursor:grab}',
    '.panel.dragging .phead{cursor:grabbing}',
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
    '.menu::-webkit-scrollbar{width:8px;height:8px}',
    '.menu::-webkit-scrollbar-track{background:transparent}',
    '.menu::-webkit-scrollbar-thumb{background:rgba(148,163,184,.45);border-radius:999px;border:2px solid transparent;',
    'background-clip:content-box}',
    '.menu::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.72);background-clip:content-box}',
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
    '.row{display:grid;grid-template-columns:76px 1fr;gap:9px;align-items:center;padding:6px 12px}',
    '.row.sep{position:relative;padding-top:12px;margin-top:4px}',
    '.row.sep::before{content:\'\';position:absolute;left:12px;right:12px;top:0;height:1px;background:transparent}',
    '.lbl{color:var(--dsh-ink-2);font-size:12.5px;line-height:18px}',
    '.undoBtn{flex:none;display:none;align-items:center;justify-content:center;width:24px;height:24px;border:0;border-radius:8px;background:transparent;color:var(--dsh-ink-3);',
    'cursor:pointer;padding:0;line-height:0;transition:background .12s ease,color .12s ease,transform .12s ease}',
    '.undoBtn:hover{color:var(--dsh-ink);background:var(--dsh-fill-2)}',
    '.undoBtn:active{transform:scale(.9)}',
    '.undoBtn svg{display:block;transform:translate(.5px,1px)}',
    '.ctl{position:relative;display:flex;align-items:center;gap:6px;min-width:0}',
    '.numBox{position:relative}',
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
    '.btn.dark.psave{display:grid;place-items:center;width:32px;height:32px;padding:0;font:500 15px/1 ' + UI_FONT + '}',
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
    '@keyframes dshRise{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.panel.in .pcsection,.panel.in .pinfo,.panel.in .pscroll,.panel.in .pfoot{animation:dshRise .18s var(--dsh-ease) backwards}',
    '.panel.in .pinfo{animation-delay:.02s}',
    '.panel.in .pscroll{animation-delay:.04s}',
    '.panel.in .pfoot{animation-delay:.06s}',
    '.pgroup.open .gbody{animation:dshRise .16s var(--dsh-ease) backwards}',
    '@media (prefers-reduced-motion: reduce){.pill.in,.pill.out,.panel.in,.panel.out,.toast,.cp.in,.sidesBody,.panel.in .pcsection,.panel.in .pinfo,.panel.in .pscroll,.panel.in .pfoot,.pgroup.open .gbody{animation:none!important}.outline,.tag{transition:none!important}}',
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
    '.cp-cell.none{background:var(--dsh-bg)}',
    '.cp-cell.none::after{content:"";position:absolute;left:50%;top:50%;width:64%;height:2px;border-radius:2px;',
    'background:linear-gradient(90deg,rgba(229,72,77,.55),#e5484d,rgba(229,72,77,.55));',
    'box-shadow:0 0 0 .5px rgba(255,255,255,.9);transform:translate(-50%,-50%) rotate(-45deg)}',
    '.cp-cell.trans{background-color:#fff;background-image:linear-gradient(45deg,#eceef2 25%,transparent 25%,transparent 75%,#eceef2 75%),',
    'linear-gradient(45deg,#eceef2 25%,transparent 25%,transparent 75%,#eceef2 75%);background-size:6px 6px;background-position:0 0,3px 3px}',
    '.cp-cell{position:relative;aspect-ratio:1/1;padding:0;border:1px solid rgba(17,24,39,.08);border-radius:6px;cursor:pointer;',
    'transition:transform var(--dsh-dur) var(--dsh-ease),box-shadow var(--dsh-dur) var(--dsh-ease)}',
    '.cp-cell.hot,.cp-cell:hover{transform:scale(1.14);box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(17,24,39,.22),0 8px 16px -8px rgba(15,23,42,.45);z-index:2}',
    '.cp-cell.on{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #2f6bff}',
    '.cp-cell.on.hot,.cp-cell.on:hover{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #2f6bff,0 8px 16px -8px rgba(47,107,255,.5)}',
    '.inp.pick{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;cursor:pointer;',
    'color:var(--dsh-ink);font:400 13px/20px ' + UI_FONT + ';border:1px solid var(--dsh-line);background:var(--dsh-fill);',
    'border-radius:11px;padding:5px 10px;transition:background var(--dsh-dur) var(--dsh-ease),box-shadow var(--dsh-dur) var(--dsh-ease)}',
    '.inp.pick:hover{background:var(--dsh-fill-2)}',
    '.inp.pick:focus-visible{outline:none;background:var(--dsh-bg);box-shadow:0 0 0 3px rgba(47,107,255,.12)}',
    '.pick-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pick-caret{flex:none;display:grid;place-items:center;color:var(--dsh-ink-3);',
    'transition:transform var(--dsh-dur) var(--dsh-ease)}',
    '.inp.pick.open .pick-caret{transform:rotate(180deg)}',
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
  var active = true
  var hovered = null
  var marks = []
  var kept = []
  var activeMark = null
  var panelOpen = false
  var layoutTimer = null
  var panelPos = null
  var sent = {}
  var pollSince = 0
  var pollTimer = null
  var nextNumber = BOOT && Number(BOOT.nextOrder) > 0 ? Number(BOOT.nextOrder) : 1
  var restoredRows = 0
  var restoreMissing = []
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
    } catch (error) {   }
    if (marksHidden) hideBarTip()
    refreshToolbar()
  }
  function refreshToolbar() {
    if (!refbar) return
    var count = marks.length
    if (!count && marksHidden) {
      marksHidden = false
      try { if (host.classList) host.classList.remove('tb-marks-hidden') } catch (error) {   }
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
  function beginPeek() {
    if (peeking) return
    peeking = true
    hideBarTip()
    try { if (host.classList) host.classList.add('tb-peek') } catch (error) {   }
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
    try { if (host.classList) host.classList.remove('tb-peek') } catch (error) {   }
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
    } catch (error) {   }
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
    try { if (typeof barGrip.setPointerCapture === 'function' && pointerId != null) barGrip.setPointerCapture(pointerId) } catch (error) {   }
    hideBarTip()
    if (event && event.currentTarget && event.currentTarget.classList) {
      try { event.currentTarget.classList.add('dragging') } catch (error) {   }
    } else {
      try { if (refbar.classList) refbar.classList.add('dragging') } catch (error) {   }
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
    try { if (refbar && refbar.classList) refbar.classList.remove('dragging') } catch (error) {   }
  }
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
    try { if (typeof barPeek.setPointerCapture === 'function' && pointerId != null) barPeek.setPointerCapture(pointerId) } catch (error) {   }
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
  function takeNextOrder() {
    return nextNumber
  }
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
  function adoptNext(order) {
    var want = Number(order) || 0
    if (!(want > 0)) return false
    nextNumber = want
    paintOrderChanges(false)
    return true
  }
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
  var outbox = []
  var hostMode = false
  var flushTimer = null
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
      var durable = []
      if (list) for (var i = 0; i < list.length; i += 1) {
        if (list[i] && list[i].kind !== 'toolbar') durable.push(list[i])
      }
      if (durable.length) window.sessionStorage.setItem(STASH_KEY, JSON.stringify(durable))
      else window.sessionStorage.removeItem(STASH_KEY)
    } catch (error) {
    }
  }
  var trace = []
  function note(tag, detail) {
    try {
      trace.push(tag + (detail === undefined ? '' : ':' + detail))
      if (trace.length > 24) trace.shift()
    } catch (error) {
    }
  }
  var ORPHAN_MS = 6000
  var lastDrainAt = Date.now()
  var fallbackTimer = null
  var FALLBACK_MS = 2500
  function scheduleFallback() {
    if (fallbackTimer) return
    fallbackTimer = setTimeout(function () {
      fallbackTimer = null
      if (!hostMode || !outbox.length) return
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
  var panelCommentWrap = document.createElement('div')
  panelCommentWrap.className = 'pcsection'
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
  panel.appendChild(panelCommentWrap)
  panel.appendChild(panelHead)
  panel.appendChild(panelScroll)
  panel.appendChild(panelFoot)
  shadow.appendChild(panel)
  var scrollBars = []
  function inScrollBar(node) {
    for (var cur = node; cur; cur = cur.parentNode) {
      if (cur.className && String(cur.className).indexOf('xbar') !== -1) return true
    }
    return false
  }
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
        try { thumb.setPointerCapture(event.pointerId) } catch (error) {   }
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
    track.addEventListener('pointerdown', function (event) {
      if (event.target !== track) return
      event.preventDefault()
      var rect = track.getBoundingClientRect()
      var size = thumb.offsetHeight || 20
      var ratio = (event.clientY - rect.top - size / 2) / Math.max(1, (rect.height || 1) - size)
      scroller.scrollTop = Math.max(0, Math.min(1, ratio)) * range()
    })
    bar.addEventListener('pointerdown', function (event) { event.preventDefault() })
    bar.addEventListener('wheel', function (event) {
      var m = state.m
      if (!m || m.range <= 0) return
      event.preventDefault()
      scroller.scrollTop += event.deltaY
    }, { passive: false })
    var paintQueued = false
    scroller.addEventListener('scroll', function () {
      if (paintQueued) return
      paintQueued = true
      nextFrame(function () {
        paintQueued = false
        var m = state.m
        if (!m) { syncScrollBar(state); return }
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
    var doc = docOf(el)
    if (el.id) {
      var byId = '#' + esc(el.id)
      try {
        if (doc.querySelectorAll(byId).length === 1) return byId
      } catch (error) {   }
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
    } catch (error) {   }
    try {
      var vue = el.__vueParentComponent
      if (vue && vue.type && vue.type.__file) hints.push('vue ' + vue.type.__file + (vue.type.__name ? ' (' + vue.type.__name + ')' : ''))
    } catch (error) {   }
    try {
      var svelteKey = Object.keys(el).filter(function (key) { return /__svelte_meta|__svelte/.test(key) })[0]
      if (svelteKey) {
        var meta = el[svelteKey]
        if (meta && meta.loc && meta.loc.file) hints.push('svelte ' + meta.loc.file + ':' + meta.loc.line)
      }
    } catch (error) {   }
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
      frame: frameInfoOf(el),
      pickedAt: new Date().toISOString(),
    }
  }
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
  function isPageTarget(el) {
    return el === document.body || el === document.documentElement
  }
  function regionPageOf(region) {
    if (!region) return null
    return {
      left: region.left + (window.scrollX || 0),
      top: region.top + (window.scrollY || 0),
      width: region.width,
      height: region.height,
    }
  }
  function pinnedScope(mark) {
    return !!mark && !!mark.pin && (mark.scope === 'page' || mark.scope === 'region')
  }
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
  function resolveTarget(target, shift) {
    var custom = annotatableOf(target)
    var el = custom ? custom.el : target
    var name = custom ? custom.name : ''
    if (shift && el.parentElement) {
      el = el.parentElement
      name = ''
    }
    return { el: el, name: name }
  }
  function frameElementOf(doc) {
    try { return doc && doc.defaultView && doc.defaultView.frameElement ? doc.defaultView.frameElement : null } catch (error) { return null }
  }
  function docOf(el) {
    return (el && el.ownerDocument) || document
  }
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
  function topPoint(event) {
    var off = offsetOf(event.target && event.target.nodeType === 1 ? event.target : null)
    return { x: event.clientX + off.x, y: event.clientY + off.y }
  }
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
  function chaseOutline() {
    if (activeMark) return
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
    settleHover(resolveTarget(target, false).el || target)
  }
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
  function frameHostOf(el) {
    var doc = docOf(el)
    if (doc === document) return null
    if (el !== doc.body && el !== doc.documentElement) return null
    return frameElementOf(doc)
  }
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
  var COMMENT_LINES = 9
  var COMMENT_FALLBACK_MAX = 180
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
  var PANEL_FIXED = 99
  function fitPanelComment(room, pinned) {
    var viewport = window.innerHeight || 0
    var cssLimit = Math.min((viewport || 720) * 0.48, 360)
    if (!room || room <= 0) {
      var top = parseFloat(panel && panel.style && panel.style.top) || 8
      room = Math.max(120, viewport - 8 - top)
    }
    if (pinned == null) pinned = panelScroll ? Math.max(0, Number(panelScroll.scrollTop) || 0) : 0
    var natural = fitCommentBox(panelComment, 0)
    var limit = Math.min(cssLimit, room) + Math.max(0, natural - 36)
    limit = Math.min(limit, room)
    panel.style.maxHeight = limit + 'px'
    var reserve = cssLimit - PANEL_FIXED
    var cap = limit - reserve
    if (cap < 34) cap = Math.max(34, limit - 210)
    var height = fitCommentBox(panelComment, cap > 0 ? cap : 0)
    var squash = panel.scrollHeight - panel.offsetHeight
    if (squash > 1 && height > 34) {
      var next = Math.max(34, height - squash - 2)
      if (next < height) height = fitCommentBox(panelComment, next)
    }
    restorePanelScroll(pinned)
    return height
  }
  function restorePanelScroll(pinned) {
    if (!panelScroll || !pinned) return
    var max = Math.max(0, panelScroll.scrollHeight - panelScroll.clientHeight)
    var target = Math.min(pinned, max)
    if (Math.abs((Number(panelScroll.scrollTop) || 0) - target) > 0.5) panelScroll.scrollTop = target
  }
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
  function cssName(prop) {
    return String(prop).replace(/[A-Z]/g, function (letter) { return '-' + letter.toLowerCase() })
  }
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
      try { mark.el.setAttribute('data-element-ref-pin', pinOf(mark)) } catch (error) {   }
    } else {
      try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) {   }
    }
    renderRules()
  }
  function dropRules(mark) {
    if (!mark) return
    mark.rules = {}
    try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) {   }
    renderRules()
  }
  function writeStyle(mark, prop, value) {
    writeRule(mark, cssName(prop), value)
  }
  function writeBorderSide(mark, side, prop, value) {
    writeRule(mark, cssName('border' + side + prop), value)
  }
  var SIDES = ['Top', 'Right', 'Bottom', 'Left']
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
      try { mark.el.removeAttribute('data-element-ref-pin') } catch (error) {   }
    }
    renderRules()
    mark.__lockWarned = 0
    mark.previewLimits = ''
  }
  function borderUnsupported(el) {
    if (!el || !el.namespaceURI || String(el.namespaceURI).indexOf('svg') === -1) return false
    return el.ownerSVGElement !== undefined && el.ownerSVGElement !== null
  }
  var BORDER_SIDE_NAMES = { top: '上', right: '右', bottom: '下', left: '左' }
  function forceBorder(mark, width, style, colour) {
    for (var i = 0; i < SIDES.length; i += 1) {
      if (width !== undefined) writeBorderSide(mark, SIDES[i], 'Width', width)
      if (style !== undefined) writeBorderSide(mark, SIDES[i], 'Style', style)
      if (colour !== undefined) writeBorderSide(mark, SIDES[i], 'Color', colour)
    }
    if (width !== undefined && style !== undefined) {
      writeRule(mark, 'position', 'relative')
      writeRule(mark, 'z-index', '5')
    }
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
  function openMenu(anchor, items, currentValue, onPick) {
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
  function openColorPopover(anchor, value, onPick) {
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
        try { el.setPointerCapture(event.pointerId) } catch (error) {   }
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
      }).catch(function () {   })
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
  var stepHoldTimer = null
  var stepRepeatTimer = null
  var stepHeldButton = null
  var stepLastAt = 0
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
      function stepBy() {
        var step = parseFloat(input.getAttribute('step')) || 1
        var next = Math.round(((parseFloat(input.value) || 0) + delta * step) * 100) / 100
        input.value = String(next)
        stepLastAt = Date.now()
        try { input.dispatchEvent(new Event('input', { bubbles: true })) } catch (error) {   }
      }
      btn.addEventListener('mousedown', function (event) {
        try { event.preventDefault() } catch (error) {   }
      })
      btn.addEventListener('pointerdown', function (event) {
        try { event.preventDefault() } catch (error) {   }
        if (event && event.button !== undefined && event.button !== 0) return
        endStepHold()
        stepHeldButton = btn
        btn.className = 'stepBtn holding'
        if (document.addEventListener) {
          document.addEventListener('pointerup', endStepHold, true)
          document.addEventListener('pointercancel', endStepHold, true)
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
        try { event.preventDefault() } catch (error) {   }
        try { event.stopPropagation() } catch (error) {   }
        if (Date.now() - stepLastAt < 400) return
        stepBy()
      })
      return btn
    }
    var ctl = document.createElement('div')
    ctl.className = 'stepCtl'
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
    var ctl = control && String(control.className || '').indexOf('ctl') !== -1 ? control : document.createElement('div')
    if (ctl !== control) {
      ctl.className = 'ctl'
      if (control) ctl.appendChild(control)
    }
    wrap.appendChild(lbl)
    wrap.appendChild(ctl)
    if (/^(边框|圆角)/.test(String(label))) {
      wrap.addEventListener('input', peekWhileEditing, true)
    }
    return wrap
  }
  function peekWhileEditing() {
    hideOutlineForPeek()
  }
  function hideOutlineForPeek() {
    suppressOutline = true
    outline.style.display = 'none'
    tagEl.style.display = 'none'
  }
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
      try { event.preventDefault() } catch (error) {   }
      try { event.stopPropagation() } catch (error) {   }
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
  function seedOf(mark, prop, computed) {
    if (!mark.seed) mark.seed = {}
    if (!(prop in mark.seed)) {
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
        if (opts && opts.solid) clearBorder(mark)
        delete mark.adjustments[label]
      } else {
        var next = raw + 'px'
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
  function pairGlyph(vertical) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 44 58')
    svg.setAttribute('width', '44')
    svg.setAttribute('height', '58')
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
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
            try { event.preventDefault() } catch (error) {   }
            try { event.stopPropagation() } catch (error) {   }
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
  var MEDIA_TAGS = { img: 1, svg: 1, canvas: 1, video: 1, picture: 1, iframe: 1, embed: 1, object: 1 }
  var FORM_TAGS = { input: 1, textarea: 1 }
  var TEXT_TAGS = {
    h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, p: 1, span: 1, a: 1, li: 1, dt: 1, dd: 1,
    strong: 1, em: 1, b: 1, i: 1, u: 1, s: 1, small: 1, mark: 1, label: 1, button: 1,
    td: 1, th: 1, caption: 1, blockquote: 1, figcaption: 1, code: 1, pre: 1, time: 1,
  }
  function elementProfile(el) {
    var tag = String((el && el.tagName) || '').toLowerCase()
    var media = !!MEDIA_TAGS[tag]
    var form = !!FORM_TAGS[tag]
    var hasChildren = !!(el && el.children && el.children.length > 0)
    var content = form
      ? String((el && el.value) == null ? '' : el.value).trim()
      : String((el && el.textContent) || '').trim()
    var hasText = content !== ''
    return {
      media: media,
      form: form,
      text: form ? !media : !media && !hasChildren && hasText,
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
        if (fi === 0 && fields.length > 0) node.className = node.className + ' sep'
        fields.push(node)
      }
    }
    for (var i = 0; i < fields.length; i += 1) panelScroll.appendChild(fields[i])
    return fields
  }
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
  function setSaved(mark, on) {
    if (!mark) return
    mark.saved = !!on
    if (on) mark.committed = true
    if (!mark.marker) return
    mark.marker.className = 'mark'
    mark.marker.title = '第 ' + mark.order + ' 处' + (on ? '（已保存）' : '')
    if (mark.__laid) mark.__laid.title = null
  }
  function addMark(el, options) {
    var opts = options || {}
    var scope = opts.scope === 'page' ? 'page' : (opts.scope === 'region' ? 'region' : 'element')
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
      name: opts.name || '',
      region: opts.region || null,
      regionPage: regionPageOf(opts.region),
      order: Number(opts.order) > 0 ? Number(opts.order) : takeNextOrder(),
      settled: opts.settled === true,
      draftId: typeof opts.draftId === 'string' ? opts.draftId : '',
      comment: '',
      adjustments: {},
      committed: opts.committed === true,
      baseline: el.getAttribute('style') || '',
      origin: el.getAttribute('style') || '',
      panelBaseline: '',
      originText: originalCopy(el),
    }
    var marker = document.createElement('div')
    marker.className = 'mark'
    marker.textContent = String(mark.order)
    marker.title = '第 ' + mark.order + ' 处'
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
    if (!opts.quiet) openEditor(mark)
    layout()
    maybeSyncDrafts()
    return mark
  }
  function openEditor(mark) {
    if (marksHidden) setMarksHidden(false)
    if (activeMark && activeMark !== mark && bubble.style.display !== 'none') {
      activeMark.comment = commentInput.value.replace(/\s+$/, '')
    }
    activeMark = mark
    setSaved(mark, false)
    tweakButton.style.display = mark.scope === 'element' ? '' : 'none'
    panelOpen = false
    hideSurface(panel)
    showSurface(bubble)
    commentInput.value = mark.comment
    fitBubbleComment()
    syncSaveButton()
    positionBubble(mark)
    paint(pinnedScope(mark) ? null : mark.el)
    try { commentInput.focus() } catch (error) {   }
    try { commentInput.setSelectionRange(mark.comment.length, mark.comment.length) } catch (error) {   }
  }
  function restorePreview(mark) {
    if (!mark || mark.committed === true) return
    if (!mark.adjustments || !Object.keys(mark.adjustments).length) return
    dropRules(mark)
    mark.originInline = {}
    mark.adjustments = {}
  }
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
    setSaved(mark, true)
    syncSaveButton()
    closeEditor()
    maybeSyncDrafts()
  }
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
    fitPanelComment()
    positionPanel(mark)
    panel.style.visibility = 'visible'
    showSurface(panel)
    paint(pinnedScope(mark) ? null : mark.el)
    syncSaveButton()
    layout()
  }
  function foldPanelToBubble() {
    var mark = activeMark
    if (!mark || !panelOpen) return
    mark.comment = panelComment.value.replace(/\s+$/, '')
    openEditor(mark)
  }
  function savePanel(mark) {
    if (!mark) return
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
    removeMark(mark)
    toast('已丢弃这一处批注')
  }
  function originalCopy(el) {
    if (!el) return null
    var tag = String(el.tagName || '').toLowerCase()
    if (FORM_TAGS[tag]) return String(el.value == null ? '' : el.value)
    return el.children.length ? null : String(el.textContent || '')
  }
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
  function applyCommand(command) {
    if (!command || !command.type) return
    var commandSession = command.session ? String(command.session) : ''
    var ownSession = BOOT && BOOT.session ? String(BOOT.session) : ''
    if (commandSession && ownSession && commandSession !== ownSession) return
    if (command.type === 'order') {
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
      var droppedMarks = marks.length
      dropAllDrafts()
      clearMarks(false)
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
      .catch(function () {   })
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
  var draftSeq = 0
  var draftTimer = null
  var draftSignature = ''
  var warnedDraft = false
  var draftToken = 'p' + Math.random().toString(36).slice(2, 7)
  function ensureDraftIds() {
    for (var i = 0; i < marks.length; i += 1) {
      if (!marks[i].draftId && !marks[i].restoredOnly) {
        draftSeq += 1
        marks[i].draftId = draftToken + '-' + draftSeq
      }
    }
  }
  function sessionNow() {
    try {
      return String(window.__DSH_ELEMENT_REF_SESSION__ || '')
    } catch (error) {
      return ''
    }
  }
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
    var copy = FORM_TAGS[tag]
      ? String(el.value == null ? '' : el.value)
      : String(el.textContent || '')
    return {
      draftId: mark.draftId,
      order: mark.order,
      name: mark.name || '',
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
      text: (mark.scope === 'page' || mark.scope === 'region')
        ? String(described.text || '')
        : copy.replace(/\s+/g, ' ').trim().slice(0, 240),
      outerHTML: described.outerHTML,
      styles: described.styles,
      rect: described.rect,
      frame: described.frame || null,
      previewLimits: mark.previewLimits || '',
      source: described.source,
      ancestors: described.ancestors,
      comment: mark.comment || '',
      adjustments: mark.adjustments,
      cssAdjustments: cssAdjustmentsOf(mark),
      anchor: pinnedScope(mark) ? mark.pin : null,
      regionPage: mark.regionPage || null,
      hold: true,
      session: sessionNow(),
    }
  }
  function postDraft(body) {
    queue({ kind: 'draft', body: body })
    return null
  }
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
        return response.json().then(function (data) {
          if (!data || !body) return
          if (body.remove) {
            applyRenumber(data)
            return
          }
          if (data.shown === true) {
            if (data.order) adoptOrder(body.draftId, data.ref || (body.draftId ? 'draft-' + body.draftId : ''), data.order)
            return
          }
          if (!body.draftId) return
          return fetch(API + '/chip', {
            method: 'POST',
            mode: 'cors',
            headers: { 'content-type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ draftId: body.draftId }),
          }).then(function (reply) {
            return reply && reply.ok ? reply.json() : null
          }).then(function (done) {
            if (done && done.ok && done.order) adoptOrder(body.draftId, done.ref || data.ref || '', done.order)
          }).catch(function () {   })
        }).catch(function () {   })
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
      try {
        var mark = marks[i]
        if (!mark.draftId) continue
        if (!mark.committed) {
          if (mark.posted) {
            mark.posted = false
            mark.sentSignature = ''
            postDraft({ draftId: mark.draftId, remove: true })
          }
          continue
        }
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
  function maybeSyncDrafts() {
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
      try { writeRule(mark, names[r], value) } catch (error) {   }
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
    if (draftTimer) { clearTimeout(draftTimer); draftTimer = null }
    try { ensureDraftIds() } catch (error) {   }
    for (var r = 0; r < marks.length; r += 1) marks[r].sentSignature = draftSignatureOf(marks[r])
    draftSignature = signatureOf()
    layout()
    return restoredRows
  }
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
      left = clamp(area.left, 8, Math.max(8, window.innerWidth - width - 8))
      top = area.bottom + 10
      if (viewport - 8 - top < 150) top = Math.max(8, area.top - 10 - (bubble.offsetHeight || 44))
    } else if (pinnedScope(mark)) {
      left = clamp(mark.pin.x - 8, 8, Math.max(8, window.innerWidth - width - 8))
      top = mark.pin.y + 16
    } else {
      var rect = boxOf(mark.el)
      left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8))
      top = rect.bottom + 6
    }
    top = clamp(top, 8, Math.max(8, viewport - 96))
    fitBubbleComment(Math.max(96, viewport - 8 - top))
    bubble.style.left = left + 'px'
    bubble.style.top = top + 'px'
    syncScrollBars()
  }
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
    var room = Math.max(120, viewport - 8 - top)
    fitPanelComment(room, pinned)
    restorePanelScroll(pinned)
    panel.style.left = left + 'px'
    panel.style.top = top + 'px'
    syncScrollBars()
  }
  function styleOnce(cache, key, node, prop, value) {
    if (cache[key] === value) return
    cache[key] = value
    node.style[prop] = value
  }
  function layout() {
    syncScrollBars()
    syncSaveButton()
    if (activeMark) refreshUndo(activeMark)
    if (!active && marks.length === 0) return
    frameTicks += 1
    if (frameTicks % 4 === 0) {
      try { bindFrames() } catch (error) {   }
    }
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
  var regionStart = null
  var regionLive = null
  var suppressClick = false
  var REGION_MIN = 8
  function onPointerDown(event) {
    if (inOverlay(event)) return
    event.preventDefault()
    event.stopPropagation()
    if (event.shiftKey) {
      var point = topPoint(event)
      regionStart = { x: point.x, y: point.y }
      regionLive = null
    }
  }
  function onMouseMove(event) {
    if (inOverlay(event)) return
    if (regionStart) return
    if (frameCovers && frameCovers.length > 0) syncCovers()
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
  function selectRegion(region, fromDrag) {
    if (fromDrag) suppressClick = true
    var mark = addMark(document.documentElement, {
      scope: 'region',
      pin: { x: region.left, y: region.top },
      region: region,
    })
    if (mark) toast('框住了 ' + Math.round(region.width) + '×' + Math.round(region.height) + ' 的区域')
    return mark
  }
  function isEmptyMark(mark) {
    return !!mark && !mark.comment && Object.keys(mark.adjustments).length === 0
  }
  function retarget(mark, el, scope, pin, name) {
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
    clearHoverPending()
    hovered = target
    var pin = topPoint(event)
    if (event.shiftKey) {
      var picked = boxOf(target)
      selectRegion({ left: picked.left, top: picked.top, width: picked.width, height: picked.height })
      return
    }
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
      if (!activeMark.committed) {
        retarget(activeMark, target, scope, pin, name)
        return
      }
    }
    var blank = null
    for (var j = 0; j < marks.length; j += 1) if (!marks[j].committed && isEmptyMark(marks[j])) blank = marks[j]
    if (blank) {
      retarget(blank, target, scope, pin, name)
      return
    }
    addMark(target, { scope: scope, pin: pin, name: name })
  }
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
  var scrollFrame = 0
  function onScroll(event) {
    var path = event && typeof event.composedPath === 'function' ? event.composedPath() : null
    if (path && path.indexOf(host) !== -1) return
    if (scrollFrame) return
    scrollFrame = nextFrame(function () {
      scrollFrame = 0
      followScroll()
      if (frameCovers && frameCovers.length > 0) syncCovers()
      layout()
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
    activeMark.comment = panelComment.value.replace(/\s+$/, '')
    commentInput.value = panelComment.value
    maybeSyncDrafts()
    syncSaveButton()
    fitPanelComment()
    if (panelOpen) positionPanel(activeMark)
    refitCommentsSoon()
  })
  var dragOrigin = null
  function onPanelDown(event) {
    if (!panelOpen || !inOverlay(event)) return
    var tag = event.target && event.target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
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
  function destroy(options) {
    endStepHold()
    if (!active && !host.parentNode && !window[KEY]) return
    active = false
    var safe = function (step) { try { step() } catch (error) {   } }
    safe(function () { endPeek() })
    safe(function () { cancelBarDrag() })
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
  window.addEventListener('scroll', onScroll, true)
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
  var FRAME_COVER_ATTR = 'data-element-ref-frame-cover'
  var frameCovers = []
  function coverTarget(node) {
    if (!node || node.nodeType !== 1 || typeof node.hasAttribute !== 'function') return null
    return node.hasAttribute(FRAME_COVER_ATTR) ? node.__frame || null : null
  }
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
    if (!doc || doc === document || frameElementOf(doc) !== frame) return null
    return doc
  }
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
      try { listenIn(boundDocs[i], false) } catch (error) {   }
    }
    boundDocs = []
  }
  if (INTERACTIVE) bindFrames()
  if (INTERACTIVE) window.addEventListener('load', bindFrames, true)
  var frameTicks = 0
  layoutTimer = setInterval(layout, 300)
  if (INTERACTIVE) {
    pollTimer = setInterval(pollCommands, 900)
    pollCommands()
  }
  if (BOOT) restoreBoot()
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
  var lastHostCall = Date.now()
  var orphanTimer = INTERACTIVE ? setInterval(function () {
    if (!active) return
    if (Date.now() - lastHostCall < ORPHAN_MS) return
    try { destroy({ keepDrafts: true }) } catch (error) {   }
  }, 1500) : null
  if (orphanTimer && typeof orphanTimer.unref === 'function') orphanTimer.unref()
  function drainPublic() {
    return drain()
  }
  function applyCommands(json) {
    var list = []
    try { list = JSON.parse(json) } catch (error) { return 0 }
    if (!list || !list.length) return 0
    applyCommandList(list)
    return list.length
  }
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
  function clearAllPublic() {
    var dropped = marks.length
    clearMarks(false)
    if (!marks.length) standDown()
    return dropped
  }
  function standDown() {
    try {
      destroy()
    } catch (error) {
    }
  }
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
    var rect = boxOf(el)
    var off = rect.bottom <= 0 || rect.right <= 0
      || rect.top >= window.innerHeight || rect.left >= window.innerWidth
    if (off && el.scrollIntoView) {
      try { el.scrollIntoView({ block: 'center', inline: 'center' }) } catch (error) { el.scrollIntoView() }
      rect = boxOf(el)
    }
    if (rect.width < 1 || rect.height < 1) return null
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
        refs: marks.map(function (m) { return m.ref || '' }),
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
