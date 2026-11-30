## 0.10.1 — 2026-11-30

### 修：发送键可能被插件自己按住，而且再也回不来

- 现象：草稿里明明有字，发送键却是灰的、点了没反应；继续打字也不会恢复，只有刷新页面才行。灰态就是 `.primary:disabled` 的 0.4 透明度（截图取像素能直接量出来：箭头是纯白压到 0.4 之后的 `#757576`）。
- 原因：`syncSendEnabled()` 在没有 chip、且读到的草稿文字为空时写了 `btn.disabled = true`。但这个按钮由 React 托管，React 只在 `disabled` 这个 prop 变化时才写 DOM；插件把真实属性改成 true 之后，你打字让 prop 保持 false（false→false 没有差异）→ React 不会再写一次 → 按钮一直是灰的。而这条分支的触发条件恰好覆盖「只粘了图片、还没打字」——这时 App 自己是允许发送的（`empty = draft === '' && no attachments`）。
- 同源问题：`readDraftText()` 读的是 `composerCard()`（DOM 里第一张卡），而发送键来自 `onScreenCard()`；同时开着两个会话时会从隐藏那张卡读到空草稿，进而把可见那张卡的按钮改成禁用。
- 处理：发送键这条路只保留「有 chip 时开门」，**任何情况下都不再由插件写 `disabled`**（空草稿、上传中、机器忙都由 App 自己的规则说了算）；`readDraftText()` 改成读当前屏幕上那张卡；beacon 从每 2 秒一条改成只在真正打开门时记一条。
- 刻意接受的代价：有 chip 时被打开的按钮，在 chip 清零且草稿为空的那一刻可能仍显示为可点，点下去不会发出（App 自己的 `onPrimary` 会挡住）。下一次草稿在「空 / 非空」之间变化时由 App 重新接管。这比「点了没反应而且永远不恢复」好。

## 0.10.0 — 2026-11-29

### 安全：所有本地路由改成「先准入、再处理」

- `/element-ref/*` 这十几条路由此前对任何能连到 `127.0.0.1:<port>` 的进程开放：你在浏览器里随手打开的网页也能往 `/element-ref/collect` 写一行，而模型随后会把它当作你选中的元素读进对话。
- 现在每条路由在注册处统一包一层围栏（`guarded`）：先问宿主的 `connection.requestRejection(req)`（与 `dsh-host-open-in-app` 同一做法），右栏窗口带界面登录凭据、同源 → 放行；跨站页面、伪造 `Origin`、非回环 `Host` → 401 / 403，处理函数根本看不到这个请求。
- 宿主没有暴露 `connection` 服务时（旧版本或非桌面宿主）退到本地围栏：`Host` 必须是回环地址、`Sec-Fetch-Site` 不能是 `cross-site`、`Origin` 必须与请求自身的源一致。
- 被拒的 `<script src>` 请求拿到一段提示脚本（右下角黑底提示「只能在右栏浏览器里使用」），而不是 JSON，浏览器控制台不会多一条解析错误。
- 代价：退掉了「在别的浏览器里手动 `<script src="…/element-ref/picker.js">`」这种用法——那条路本来就没有界面凭据。
- `GET /element-ref/debug` 的 beacon 现在也记 `stage: "refused"`（哪条路由、被哪种判定拒绝）。

### 版本

- `0.9.1` → `0.10.0`；页面脚本协议 `90` → `91`（`PICKER_API` 与 `picker.js` 上报的 `version` 一起抬）。
- `scripts/smoke-server.mjs` 补了 7 条围栏用例：非回环 `Host`、外来 `Origin`、跨站 fetch、跨站 script 请求、预检、debug 记录、宿主服务在场时的 401 与放行。

## 0.9.1 — 2026-11-12

### 新增：`scripts/apply-edit.mjs`（改文件的安全通道）

- 顺序改成「先验证、再原子替换」：内容先落在同目录临时文件，跑 `node --check` / `JSON.parse` /
  版本号一致性检查（必要时 `--smoke`），通过后才 `rename` 覆盖目标，失败则原文件不动。
- 带 `--port` 时会等 `/element-ref/debug` 出现新版本 beacon，确认热重载真的换上了；等不到返回退出码 3。
- 拒绝 UTF-16 内容、自动去掉 UTF-8 BOM（两者都会让 `node --check` / `JSON.parse` 报错）。
- 背景见 0.9.1：热重载读到半截文件会让整个 web boot 失败，而模块求值阶段的异常插件兜不住。

# 更新日志

本文件记录用户可见的改动。版本号同时写在 `package.json` 的 `version` 与 `lib/client.js` 的 `VERSION`
（后者是应用里报出来的那个，改动时两边一起抬）。

### 上架 DSH-Store

- 插件在 [DSH-Store](https://github.com/AI-Scarlett/DSH-Store) 的提交 Issue：[#1870](https://github.com/AI-Scarlett/DSH-Store/issues/1870)（首版提交时固定的是 `5725003` / v0.8.2，本版起改为 `HEAD`）。
- 前置检查（`plugin-submission` workflow）每次都通过：固定来源读取、`package.json` 解析、Bundle Patch、入口 ID、生命周期脚本「无」、启发式扫描 0 条告警。
- 自动准入会被 `registry/automation-policy.json` 的 `automaticApproval.permissionSignals` 挡住：本插件必然触发 `files`（元素截图写 `%TEMP%\dsh-element-ref-shots\*.png`）与 `network`（本机回环路由），两项要求都是 `false` 才自动通过，因此只能等人工复核写进 `admission-reviews.json`，之后由每 8 小时的 Catalog 批次收录。
- 期间该仓库的「打标签 / 发评论」workflow 自 13:33Z 起持续失败，所以 Issue 上没有机器人评论，但检查本身是成功的——以 workflow run 的结论为准。

### 修：热重载读到半个文件导致的启动失败

- 现象：改动 `lib/*.js` 后应用偶发弹「应用无法启动或已意外停止 / web boot: 1 entry did not activate /
  dsh-element-ref: import failed」，重启后又正常。
- 原因：DSH 的文件监听在写入过程中就触发了热重载，导入器读到了被截断的文件；模块**求值阶段**的
  `SyntaxError` 无法被插件自己的 `try/catch` 捕获（0.8.2 的 fail-soft 只能兜住 `factory`/`apply` 里的异常）。
- 处理：新增 `scripts/write-atomic.mjs`（写临时文件再 `rename`，读到的永远是完整文件），并在 README
  的开发章节写明这条约定；`lib/` 下的代码本身无需改动。

## 0.9.0 — 2026-11-12

### 改：边框回到页面里，但标注不再钉在原地

- **边框真实写入页面**：`边框宽度 / 边框颜色` 重新走 `border-*` 声明（`data-element-ref-pin` 属性 + `#element-ref-rules` 运行时样式表，`!important`），圆角本来就一直真写。这样你在面板里调 45px 边框，页面看到的就是最终状态。
- 代价（有意接受）：`content-box` 下边框会把盒子撑大 2×宽度，父级 `overflow:hidden` 时外扩的那条边可能被裁掉；`<img>` 带 `max-width:100%` 时内容会略缩。这是"预览即最终"的必然结果，不再用覆盖层假装。
- **标注跟随滚动**：拾取模式关掉之后，编号仍然每 300ms 重算 `getBoundingClientRect`（`layout()` 的守卫从 `!active` 改成 `!active && marks.length === 0`），页面滚动、窗口缩放时不会再钉在旧坐标上。
- 版本：`0.8.6` → `0.9.0`；页面脚本 `picker 88` → `90`。
- 未进入本版：`box-shadow` 环与覆盖层画框（`.ring` + rAF 跟踪）留在分支 `wip/border-overlay`。

## 0.8.6 — 2026-11-12

### 改：样式改动从「内联 style」换成「属性 + 运行时样式表」

- 起因：在百度、B 站这类页面里，边框（尤其顶边）怎么都写不进去。回读发现写入后计算值仍是 `0px`，而 `!important` 也没救回来 —— 不是优先级输，是**声明被删**：这些站点的 React/Vue 托管着元素的 `style` 属性，下一次渲染会把整个属性重写成它认为的值。
- 改法：给元素加一个 `data-element-ref-pin="pN"` 属性，把声明写进 `document` 里的一份 `<style id="element-ref-rules">`：

  ```css
  :not(#dsh-none):not(#dsh-none):not(#dsh-none):not(#dsh-none)[data-element-ref-pin="p1"][data-element-ref-pin="p1"][data-element-ref-pin="p1"][data-element-ref-pin="p1"] { border-top: 4px solid rgb(51, 51, 51) !important; }
  ```

  选择器靠重复属性 + 叠 `:not(#…)` 把特异性抬到「四个 ID 权重」，压得住页面的 `#id .cls img` 这类规则；框架只重写 `style`，不会删我们加的属性和这条规则。
- 连带简化：`restorePreview()` 收起面板时的回滚 = 删掉该元素的规则（原来是把整个 `style` 属性还原成基线，容易和页面自己的改动打架）；`removeMark` / `clearMarks` 同样走 `dropRules()`；撤销（每个框前面的那个按钮）就是删掉对应声明。
- 预览与调试：「默认」按钮现在只是删掉这一条声明，元素自然回落到页面自己的样式；`borderReport()` 继续每 3 秒回读真实计算值，写给宿主 `border-report` beacon。

## 0.8.4 — 2026-11-12

### 修：顶边（或任意一边）改不动

- 回读确认过：写入 `border-top-width: 4px !important` 之后，这一边的计算值仍是 `0px` —— 说明站点不是用长属性（`border-top-width`）锁的，而是用**单边简写** `border-top: 0 !important`（或内联变量）在压。
- 改法：`forceBorder()` 除了四个长属性，再按边写入简写 `border-top / border-right / border-bottom / border-left: <宽度> solid <颜色>`，同样带 `!important`；清空与撤销由新增的 `clearBorder()` 把这些简写连同长属性一起还原。
- 锁定判定改到**下一帧**（`requestAnimationFrame`）再读：站点可能在自家渲染里把我们刚写的声明改回去，同步读取会「假成功」；现在只在「请求值 > 0 且下一帧回读仍是 0」时提示，且每条边每个值只提示一次。
- trace 增加 `border-locked`（`want / applied / style / style 属性尾部`），从 `/element-ref/debug` 能分清是「被样式锁死」还是「被上层元素遮住」。

## 0.8.3 — 2026-11-12

### 修：改边框时连弹三条「被页面样式锁住了」

- 三个 toast 的来源：锁定检测在 `input` 事件里执行，每敲一个字符都会回读一次顶边宽度，不满足就弹一次；拖数字或连按方向键时会堆成一串。
- 误报的来源：写入用的是普通内联声明（`style.setProperty(name, value)`），而不少站点在 reset 里给 `img { border: 0 !important }` 这类规则——普通内联声明压不过 `!important`，回读自然是 `0px`，于是被判成「锁住」。
- 改法：
  - `writeBorderSide()` 一律用 `style.setProperty(name, value, 'important')` 写入；内联 + `!important` 的优先级高于任何样式表规则，页面再锁也压不住。
  - 判定收紧成「请求值 > 0 且回读值 === 0」才算锁住（原来是不相等就报，容易把 0.5px 取整差異也报出来）。
  - 同一条边只提示一次（`mark.__lockWarned` 记住上次提示过的宽度，改了新值才允许再提示），提示文案改成「顶边被页面样式锁住了，其余三条边已生效」。
  - 顺手把这次判定记进页面侧 trace（`note('border-locked', …)`），排查时能从 `/element-ref/debug` 看到想要的值与实际生效值。

## 0.8.2 — 2026-11-11

### 修：插件一失败就让 DSH 起不来

- 症状：`crash-*-web-boot.log` 里反复出现 `web boot: 1 entry did not activate` / `dsh-element-ref: import failed`，弹窗直接是「应用无法启动」。日志里只有这一句，真正的异常被 loader 吞掉。
- 原因：`factory()` 第一行就是 `require('react')`，`apply()` 又立刻摸 `ctx.slots` 等服务。这两处只要有一次抛错，web boot 的判定就是「有 entry 没激活」，于是整个应用拒绝启动——而这个面板本来是可选的。
- 改法：`factory` 与 `apply` 各包一层 `try/catch`。`factory` 抛错时 `console.error` 打出原始堆栈，然后返回一个惰性插件（`apply()` 只打一条 warn），让 DSH 照常启动；`apply` 抛错时同样只记日志、剩下的会话保持禁用。
- 效果：同样的底层异常以后只会让「元素引用」这一块不可用，不会再拖垮整个应用；并且下一次崩溃日志的 renderer console 里会带上我们打印的真实堆栈。

## 0.8.1 — 2026-11-11

- 地址行光标按钮只落在真正的浏览器地址行里（行内必须存在 `addressBox`），定时任务等页面的搜索工具条不再被误插；每个 tick 还会把装错位置的历史按钮摘掉。
- `package.json` 补 `engines.node`（`>=20.0.0`），修正 `description` 的编码问题，版本号与代码里的 `VERSION` 对齐到 0.8.1。

## 0.8.0 — 2026-11-11

这一版把「点开面板之后的那一套交互」整体重做了一遍：字段按元素类型裁剪、内外边距按图排布、
每个框都能单独撤销、颜色自带取色弹层、标号能点开点收、编辑边框时不再被高亮框挡着。
`picker` 从 34 一路走到 82，页面脚本会在你下次点地址行按钮时自动升级。

**面板按元素类型裁剪字段**

- 图片（`img` / `svg` / `canvas` / `video` / `picture` / `iframe`）不再显示文本 / 文本颜色 / 字体 /
  字号 / 字重——这些字段对图片没有意义，只留能用的那一半。
- 纯容器（有元素但没有文字）同样不显示文本类字段；背景、透明度、圆角、边框、宽高、内外边距照旧。
- 表单类（`input` / `textarea`）的文字在 `value` 里，现在读写都走 `value`，标注上报的 `text` 也是它。
- 判断集中在 `elementProfile(el)`，也在页面脚本句柄上暴露（`__DSH_ELEMENT_REF__.profile`）方便排查。

**内边距 / 外边距：两对边 + 中间锁定**

- `上 / 底部`、`左 / 右` 两对，每对左边一个方括号示意、中间 15px 正圆链条按钮**锁定**——锁上以后
  改一边另一边跟着改，直接写出 `padding: 24px 24px 0px 0px`。
- 折叠时四个数字挤在一行做成一个分段控件，点标题展开 / 收起；不再有「恢复初始」按钮。
- 三段间距（对内、对间）统一，框高 30px 且 `box-sizing: border-box`，不会再出现框叠在一起。

**每个字段单独撤销**

- 改过的字段，框的左边出现一个小撤销按钮；把它改回页面原值，按钮自动消失。
- 撤销目标是**第一次打开这个元素时**看到的页面原值（`seedOf`），不是当前值——所以「保存 → 重开 →
  撤销」也能真的撤回去。
- 内外边距的四个框各自带撤销，只撤销那一边，四边都回到原值时整个 `padding` / `margin` 内联值被删掉。

**颜色：自带取色弹层**

- 不再调系统取色器：预设页有「基础（默认 / 纯透明）」「中性 12 阶」「10 色相 × 6 明度色板」，
  自定义页是饱和度方块 + 色相条 + 十六进制/rgb 输入框 + 吸管（`EyeDropper`）。
- 全流程统一输出 `rgb()` / `rgba()`（保留透明度），不再一会儿 `#e5e7eb` 一会儿 `rgb(229, 231, 235)`。
- 打开弹层只画界面不提交，避免“点一下就从透明变成黑色”；再点同一个色块可以收起。

**下拉：自绘圆角菜单**

- 字体 / 字重不再交给系统 `<select>`，改成圆角菜单（悬停淡蓝、当前项带对勾），和面板同一套圆角与阴影。
- 顺带修掉一个真 bug：菜单行在 `for (var i…)` 里直接闭包，所有行都读到最后一项目（选过一次“超粗”以后
  再点别的没反应）；现在用 IIFE 固定各自的值。

**标号与高亮**

- 标号 22 → 28px、标签字号 12.5px，悬停放大；**点标号可以重新打开面板，再点一次收起**。
- 高亮框改成直角（避免遮挡元素自己的圆角），并且整个画在元素 **border box 外面**，
  不再压住元素自己画的边框。

**编辑边框时「看边框」模式**

- 只在真的改过「边框颜色 / 边框宽度 / 边框圆角」之后，把高亮框收起来，而且**一直保持隐藏**，
  直到你点保存或收起面板——中途不会自己弹回来。

**预览即回滚**

- 选色、改宽高、调字号都只是预览；不点保存就把面板收起来（或切到另一个标号），这一处的
  内联样式会还原成打开面板前的样子，改动记录也一并清空。

**边框宽度真的会生效**

- 只写 `border-width` 是画不出线的（元素默认 `border-style: none`），现在会同时写 `border-style: solid`；
  边框颜色同理。
- 改成逐边写入（`borderTopWidth` 等），并在写完后回读 `borderTopWidth`——如果被站点用 `!important`
  锁死，会直接提示「这个元素的边框被页面样式锁住了」，而不是让你以为功能坏了。

**其它**

- 修正 `selectField` 里被错误编码写坏的两处文案（`当前（…）` / `默认`），字体下拉末尾不再出现乱码行。
- 面板所有浮层统一使用一套 CSS 变量（圆角 / 阴影 / 过渡），分隔线两侧内缩 14px，不再贴到编辑框边缘。


## 0.7.35 — 2026-11-11

**发送后自动收手**

- 新任务首屏那个输入框（hero）发送成功后，现在会和已有会话里的发送一样走完整收尾：chip 消失、
  页面上的编号与高亮撤掉、拾取器销毁、地址行图标变灰。之前这条路径只把批注交给宿主，拾取器还留在
  页面上，发完还能继续点元素，像功能自己没关。
- 点击发送键与直接回车两条路都走同一段收尾，不再分叉。

**关闭按钮 = 放弃这一轮**

- 地址行的光标按钮点「关」时，除了停掉拾取，还会撤掉**还没发出去**的 chip 与页面标号。
- 已经发出去的那几条不动：它们标了 `spent`，模型可能还在通过工具读它们的细节，删掉会让模型拿到空数组。
- 三条退出路径（面板 ×、chip 上的 ×、地址行关闭）语义统一，写进了 README「取消这一轮」一节。

**发送后模型能拿到细节**

- 一条批注此前只存在于宿主的草稿里，发送时被删掉，于是模型问细节时拿到 `[]`。现在发送会把草稿搬成
  一条 `spent` 记录，选择器 / HTML 快照 / 计算样式 / 元素截图都还能读到。
- 新任务在拿到会话 id 之后，把这批记录「改归属」而不是删除，避开发送与改名之间的竞态。

## 0.7.34 — 2026-11-11

- 地址行关闭按钮结束未发送的一轮（见上，0.7.35 里补了同样的收尾到 hero 路径）。

## 0.7.33 — 2026-11-11

- 发送时把草稿搬成 `spent` 记录，供 `element_ref_details` 读取。
- 宿主新增 `POST /element-ref/reassign`：把 `new-task` 名下的行改归属到真实会话。

## 0.7.32 — 2026-11-11

- 新任务首屏（没有会话 id、也没有 composer 通道）现在也能看到 chip：直接在它的输入框里写入批注标记，
  由应用自己的提交建立会话。
- 新增 `POST /element-ref/purge`，用于清理未发送的 `new-task` 记录。

## 0.7.30 — 2026-11-11

- 宿主改为每次请求解析 `picker.js` 的位置（搬目录后不会再注入失败），找不到时返回可读的 500 与候选路径。
- 版本号与 `package.json` 对齐；补 `LICENSE`、`engines.dsh`、仓库元数据。

## 0.7.29 及更早

- 元素截图（`img` / `svg` / `canvas` 自动截，截图前隐藏标号层）、弹层类 UI 统一圆角与阴影变量、
  自绘下拉与取色板、chip 上的 ×、按会话隔离的批注、卡片序号、面板保存按钮等。
  早期逐条记录见 git 提交历史。
