## 0.14.0 — 2026-12-13

这一版跟着 DSH 0.3.0 升级：新版本上插件能正常加载和拾取，另外把「回看标注」和「开始拾取」搬到了更顺手的位置。

### 兼容：DSH 0.3.0-rc.1

- 0.3 起本地接口默认要求鉴权，页面脚本和面板请求会被挡成 401；插件改成按官方约定声明匿名路由，鼠标点选、面板、截图这些接口在新版本上恢复可用，原先只允许本机访问的限制没变。
- 新版浏览器面板换了一层实现，插件现在按官方的面板标记找页面，桌面版照旧能注入拾取器；Web 版侧栏是网页嵌入窗口，脚本进不去，插件会直接提示「请用桌面版」，而不是点了没反应。
- 打开浏览器标签改用 0.3 的参数写法，旧版本仍然可用。

### 新：点标注回到页面

- 消息里的标注胶囊现在可以点：插件会打开浏览器标签、把那个元素滚到页面中间，并闪一下边框告诉你它在哪；找不到元素会说明，不会静默。
- 这套动作也能从标注卡上触发，适合过一阵子回来「刚才标的是哪一块」。

### 新：从浏览器标签直接拾取

- 右栏浏览器标签的右键菜单里多了一项「拾取元素」，和地址栏那个图标是同一件事，不用先找到图标再点。
- 0.3 上这一项走的是新版的原生菜单通道，键盘上下选、悬停、分隔线都和 DSH 自己的菜单项一样；旧版本回退成自绘的一行，外观仍与同一菜单对齐。

### 改：版本同步

- `0.13.0` → `0.14.0`；`package.json` 与 `lib/client.js` 的 `VERSION` 一致。拾取器没动，`PICKER_API` 与拾取器 `version` 仍是 `141`。

## 0.13.0 — 2026-12-11

这一版修一个拾取回归：没写要求就连着点几处，标号一直停在 1，后选的元素会把前一处顶掉，多选永远只剩一处。

### 修：确认过的空批注不再被下一次点击挪走

- 以前点一处元素、不写要求直接按 ✓，再点下一个元素时，第一处会被悄悄挪到新元素上，编号始终是 1；想标出「这几个地方」时，怎么点都只有一处。
- 现在 ✓ 确认过的批注（哪怕没写一个字）就固定在原来那个元素上，下一次点选另起一处、编号接着往下排；没按 ✓ 的占位框仍然跟手走，不会堆成一条又一条。
- 冒烟新增一组回归：空批注确认后连点三处，逐条核对 pin 的数量、位置和编号（1 → 2 → 3）。

### 改：版本同步

- `0.12.3` → `0.13.0`；`package.json`、`lib/client.js` 的 `VERSION`、拾取器 `version` 与 `PICKER_API` 同步到 `141`（拾取器的点选行为变了，页面脚本要跟着升级，API 版本加一）。

## 0.12.3 — 2026-12-11

鼠标在页面上划过一串元素时，高亮框跟手切换，不再在两个元素之间闪一下整块容器。

### 修：鼠标移动时高亮切换不再闪烁

- 以前鼠标走在两个卡片之间那点空隙里，高亮会跳回它们外层的整块网格闪一下、再跳回卡片，看着就是一串闪烁。
- 现在离开小元素、落到明显更大的外层容器上时，先按住原来的高亮：指针停住（说明真在看容器）或确实穿过一段距离（说明真在容器里走）才切过去；换成旁边另一个小元素照旧立刻切。
- 命中测试和重绘合并到每一帧做一次，鼠标划过一串元素时不会每动一下都重新量一遍页面。
- 高亮框和标签的位置没变时不再重复写样式，指针停着不动时完全不碰页面，长时间悬停更省。
- 指针移出页面、或拾取器被关掉时，高亮会被清掉，不会在屏幕上留一个框。

### 改：高亮换位置时滑一小段过去

- 高亮框从一处换到另一处，现在用 80ms 滑过去，不再是硬切一下。
- 滚动页面时这段滑动会关掉，高亮照旧贴着元素走，不会拖在后面。

### 改：版本同步

- `0.12.2` → `0.12.3`；`package.json`、`lib/client.js` 的 `VERSION`、拾取器 `version` 与 `PICKER_API` 同步到 `140`（拾取器的换高亮节奏变了，API 版本跟着加一）。

## 0.12.2 — 2026-12-10

这一版只补一件事：新任务里拾取元素，现在也是胶囊，不再是那一行字。

### 修：新对话里拾取直接是胶囊

- 新建任务时，输入框停在「首页」那一版，它根本不画我们挂座位的位置，所以插件一直以为「这个输入框还没有身份」，只能退回打字。
- 现在改成直接问页面：输入框所在的那块区域自己写着「我属于哪个会话」，按这个插胶囊。首页态也能插。
- 顺手在首页那版输入框旁边补了一个座位，胶囊入口在第一条消息发出前就备好了。
- 首页这版不挂座位，也就没有座位顺手交过来的输入接口；插件改成直接问输入框自己「光标在哪」，插胶囊这条路不再缺零件。
- 万一哪天页面不再提供这个标记，插件会写一行日志说明，而不是把整个插件带崩。
- 反过来也堵住了：认不出身份时，以前会挑「最后答过话的会话」凑合，胶囊可能落进你正在看的另一个对话旁边；现在只认眼前这张输入框，认不出就当新任务。

### 改：版本同步

- `0.12.1` → `0.12.2`；`package.json` 与 `lib/client.js` 的 `VERSION` 一致。拾取器没动，`PICKER_API` 与拾取器 `version` 仍是 `139`。

## 0.12.1 — 2026-12-09

这一版只修 0.12.0 留下的毛病，没有新功能，录入方式一个字没变。

### 修：新任务里第一次拾取不再变成一串文字

- 在还没发过消息的新任务里点元素，以前输入框里直接出现 `@[<span …>](dsh-element:…)` 这样一行字；现在只有真的插不进胶囊时才这么办。
- 拿不到胶囊时先等两秒（会话往往这时候就建好了），等到了就插胶囊；两秒还没等到，才退回文字。
- 日志把「新任务没有会话可插」和「会话出现得太晚」分开记，下次一眼能看出是哪一种。
- 顺手确认一件事：等待期间的重复轮询不会白白消耗「最多试三次」的额度。

### 修：撤回一条批注不再顺手删掉输入框里的胶囊

- 取消一条批注时，以前是把整个输入框重写一遍，重写会把里面的胶囊压成文字；现在只删那一段标记，旁边的胶囊留着。
- 编辑器不肯按段落替换时，才退回整段重写，行为和以前一样。

### 修：自己数光标位置时不再把胶囊算成十几个字

- 胶囊在编辑器里只占一个字符，显示出来却是一整段文字；以前数错，胶囊可能插到句子中间，或者被编辑器拒掉。
- 现在按编辑器的算法数，胶囊只算一个。
- 这条只在后备路径上生效，正常流程一次都没走过。

### 修：跑自检不再把真实诊断日志清空

- 自检脚本以前和真实运行共用同一个日志文件，跑一次就把现场裁成五行；现在自检写自己的文件，真实那份不动。

### 修：日志里能看见输入框组件有没有挂上

- 「输入框组件挂上了」这条记录以前被过滤掉，出问题时看不出来；现在写进日志，并带上会话是「还没有 id」还是「挂载晚了」。
- 顺手删掉两段只为排查启动问题的临时探针。

### 修：真浏览器验证脚本改读实际版本号

- 脚本里写死「拾取器版本必须是 95」，早就过期；现在改成读实际版本再比对。
- 这个脚本后半段仍在按旧面板流程操作，需要单独重做，不属于这次的范围。

### 改：版本同步

- `0.12.0` → `0.12.1`；`package.json` 与 `lib/client.js` 的 `VERSION` 一致。拾取器没动，`PICKER_API` 与拾取器 `version` 仍是 `139`。

## 0.12.0 — 2026-12-01

这一版对照 Codex 内置浏览器的批注能力补齐差距，重点是「模型拿到的上下文」和「页面里能选到的东西」。没有改交互入口：还是地址栏那颗拾取按钮。

### 改：修改框按参考图重排，跟随系统深浅色，✓ 未改动时置灰

- 用户给了 Codex 的面板截图：评论框在最上面，下面一行是元素标识 + 六点拖动把手，再往下才是属性列表，底部「取消 / ✓」。
- 现在顺序一致：`pcsection`（评论）→ `phead`（编号 + 元素标识 + 把手）→ `pscroll`（属性）→ `pfoot`（取消 / ✓）；元素标识那一整行都能拖动（`.phead{cursor:grab}`，拖起来变 `grabbing`），不再只有把手能拖。
- 面板改用主题变量（`--dsh-bg / --dsh-fill / --dsh-ink / ...`），并加 `@media (prefers-color-scheme: dark)`：系统深色时面板、输入框、按钮一起变深，浅色时维持原样。
- 底部 ✓ 不再隐藏：没改属性、没写评论时是灰色 `disabled`，改任意一项（或写评论）立即点亮；「取消」仍是回滚并关面板。
- 尺寸从 `min(300px,86vw) / 56vh` 调成 `min(352px,88vw) / 48vh`——更宽、更矮。
- 评论气泡（`pill`）也接进同一套 token：胶囊底色、图标按钮、输入框文字、占位符、✓ 的底色都跟系统深浅色走，深色下阴影加深；只有 `.ok.ready` 的蓝色强调在各主题下保持不变（按你的要求，空备注也能点 ✓ 确认）。
- 深色兜底：内边距/外边距那组四联输入框原先容器透明，会透出页面白底，深色下看着像“没改”（`sideCells` 现在有 `var(--dsh-fill)` 底色；同时删掉了同一行后面那条会盖住变量的 `background:#f8f9fb`）；色块按钮、撤销小按钮、单位文字、字段分隔线、▸/▾ 箭头、滚动条、颜色弹层（色板、hex 输入、原生取色按钮）也都换成了 token。内边距/外边距的标题与四联框里的数字一并跟 `--dsh-ink` 走，布局尺寸未改。
- 数字输入框的原生步进箭头（`::-webkit-inner-spin-button`）在深色卡片上是一块白底小方框，已整体关掉（`appearance:textfield`），四联框回到参考图那种纯数字外观；键盘上下键和滚轮仍然可以步进。
- 修：上下箭头支持长按连续加减（按下立即走一步，380ms 后每 70ms 步进一次，松开或在按钮外松手都停；按住期间箭头变蓝并带淡蓝底）。
- 改：重置图标改成 Codex 那种淡灰细线（22×22 热区、无底），悬停才浮出深色圆角底并显示「重置宽度 / 重置Opacity / 重置上边距」的深色胶囊提示；旧的浅蓝圆底和蓝色图标去掉，深色主题下不再突兀。
- 新：每个数字字段的右侧都有一对自绘的上下箭头（16px 宽的按钮条、12px 的 V 形细线，颜色跟 `--dsh-ink-3`，hover 变主题蓝并加淡蓝底），箭头组用 `top:0;bottom:0` 加垂直居中，和字段中心永远对齐（不会因为字段高度不同而上浮），点一下按该字段自己的 `step` 增减（四联框 ±1px，透明度 ±0.05），并派发原生 `input` 事件走原有写回逻辑，所以锁定、撤销、✓ 置灰照常生效。之前关掉原生 spinner 后，宽度/高度/边框宽度/字号/行高/圆角/透明度这些小字段都没有箭头，现在全部补齐。
- 冒烟新增 6 条断言（评论框在最上、四段顺序、六点把手、深浅色媒体查询、整行拖动、✓ 灰度/点亮）。

### 改：截图对齐 Codex —— 整页 + 虚线框 + 编号，而不是只裁那一小块

- 用户给了 Codex 的参考图：整张浏览器截图，目标区域被蓝色虚线框住、角上有编号。只裁框内一块，模型看不到周围的页面，照样会判断错上下文。
- 现在：
  - **区域 / 元素 / 整页批注一律回传整个视口**（`capturePage()` 不带裁剪参数），pin 和虚线框**留在图里**——图里既有全局，又能定位。
  - 新增 `overlayHidden(hidden, keepMarks)`：拍整页时只把评论气泡、调节面板、toast 藏起来（`:host(.shot-marks)` 一条 CSS），pin 与框不动。
  - 区域框从实线改为**虚线**（`.regionBox`），贴近参考样式。
  - **img/svg/canvas 仍然裁元素本身**：那里要问的是"这张图是什么"，不是"它在哪"。
  - `capturePending()` 每轮刷新只拍一张：每张图都要切换一次 overlay，并发会拍到彼此半隐藏的 UI。
- `element_ref_details` 的说明改为"区域/元素是整页带高亮，图片是紧裁剪"。`PICKER_API` / 拾取器 `version` 抬到 105。

### 新：区域批注带截图 —— 模型看到的是这一块本身，不是一段文字摘要

- 用户要的从来不是"框里的文字"，而是"框里是什么"：是 logo、是按钮、还是一整条热搜列表。文字摘要（还混着 CSS）回答不了这个问题。
- 截图链路本来就在（renderer 用 `<webview>.capturePage()` 裁剪 → base64 → 宿主写 PNG 到 `%TEMP%\dsh-element-ref-shots\` → `element_ref_details` 返回绝对路径），但只拍 `img/svg/canvas`。现在 **`scope === 'region'` 一律拍照**（`capturePending`），与文字摘要并存。
- `picker.rectOf()` 新增区域分支：裁的是**用户画的那条框**（viewport 坐标、按视口夹取），不是框背后的元素——区域标记的元素是 `documentElement`，照老逻辑会拍成整页。
- 拍照前仍然先 `overlayHidden(true)` 藏起 pin 和框，拍完恢复，所以模型看到的是**没有被我们的标记挡住的原始画面**。
- `element_ref_details` 的工具说明改为：区域批注**先打开截图**再决定改哪些元素；`text` 只是框里的字。
- 冒烟新增「a region screenshot crops the drawn box」（`rectOf('draft-<id>')` 返回画框的 100,120,320,140）；client 断言改为「区域也拍照」。`PICKER_API` / 拾取器 `version` 抬到 104。

### 修：区域摘要不再混入 `<style>` 的 CSS

- 真机读回的区域文本末尾带着 `.index-logo-srcnew { display: none; } @media (min--moz-device-pixel-ratio: …`：`regionElements()` 把 `<style>` 也算进了框里的内容。现在 `style/script/noscript/template/head` 及它们的子孙一律跳过。
- 区域容器文本优先用 `innerText`（兄弟节点之间有空格，像人读的那样），取不到再退回 `textContent`——以前 siblings 的字会粘成一坨。
- `PICKER_API` / 拾取器 `version` 抬到 103；新增断言：区域摘要不含 `display` 等 CSS 片段。

### 改：框选先开气泡，点 ✓ 才进输入框；空备注也能确认；区域不再给样式按钮

- 真机反馈：「框选完还没点确认，怎么直接进对话框里面了」。上一版为了排查把「选上即上报」打开了，现在交互定稿为**确认制**：
  - 任何 pin（元素 / 区域 / 整页）落下时只开气泡，**点 ✓ 才进 composer**；`committed` 恢复默认 `false`，区域框选也不再例外。
  - **✓ 空备注也能点**：`okButton` 不再按 dirty 禁用，`commitComment()` 一律 `setSaved(mark, true)`。旧逻辑空评论时 `setSaved(false)`，点了等于没点——这也是早期「确认了还是没 chip」的一个来源。
  - **区域 / 整页气泡隐藏样式调节按钮**（`tweakButton.style.display = scope === 'element' ? '' : 'none'`），不再给一个只会弹「不能逐项调样式」提示的按钮。
  - **已确认的空 pin 再点 = 重新打开，不再是删除**：「再点一次空 pin 取消批注」现在只在未确认时生效，否则空备注确认过的批注一补评论就被删了。
- `PICKER_API` / 拾取器 `version` 抬到 102；冒烟更新为确认制，新增：空备注确认即发布、区域气泡隐藏调节按钮。

### 修：Shift 拖拽框选必炸 —— 区域摘要对着 null 调 .replace()（有页面异常日志实证）

- 给 `picker.state()` 加了诊断（每个标记的 `scope/committed/posted`、outbox 条数、host 模式、距上次 drain 的毫秒数、最近 14 条 `q/drain/direct` 轨迹、`api`），并给 `maybeSyncDrafts()` / `flushDrafts()` 装上异常上报。真机读回来的答案只有一行：`flusherr: Cannot read properties of null (reading 'replace')`。
- **根因**：`originalCopy(el)` 对**有子元素的节点返回 `null`**（只有纯文本叶子才可编辑文字），而 `regionText()` 直接 `originalCopy(hits[i]).replace(...)`。框选里只要压着一个容器元素——任何真实页面都必然——`draftPayload()` 抛 TypeError，`flushDrafts()` 整个中断，**一条草稿都发不出去**。这就是反复出现的「框选完有 pin、没 chip」。点选单个元素不走这段代码，所以点选一直正常。
- 修复：`regionText()` 对 `null` 退回该元素的 `textContent`；`flushDrafts()` 改成**每个标记各自 try/catch**，一行坏数据不再拖死整批。
- **顺带修掉两个同源问题**：
  - `draftPayload()` 的 `text` 对区域取的是 `el.textContent`（此时 `el` 是 `documentElement`，即整页前 240 字），而不是 `describeRegion()` 算好的框内文字。现在区域和整页一样用 `described.text`，模型拿到的才是框里的内容。
  - `selectRegion()` 无条件 `suppressClick = true`，导致 Shift+点击之后**下一次点击被吞**。现在只有拖拽结束（`onRegionUp`）才抑制那次尾随 click。
- `PICKER_API` / 拾取器 `version` 抬到 101；新增回归：区域里含容器元素时草稿照常发布、区域文本退回容器 `textContent`。

### 改：选上就是一条批注；Shift+点击 = 框住这一块

（**交互随后按真机反馈改为确认制，见最上面一节**：pin 落下先开气泡，点 ✓ 才进 composer；空备注也能确认。本节保留手势与根因记录。）

- 真机日志把前面的猜测都推翻了：点选 + 写评论 + 保存一切正常，而用户每次「Shift 框选」时宿主**连一条 draft 都没有**，页面诊断里 `picker.marks` 有 2 条、`refs` 全空。原因是两件事叠在一起：
  - **Shift+点击不拖 = 选父元素**（只有 Shift+拖出 8px 以上的框才算区域）。用户按 Codex 的习惯 Shift+点击，得到的是父容器的一枚元素标记。
  - **元素标记要按「保存/✓」才上报**，空评论一律留在本地。于是 pin 在页面上、composer 里永远什么都没有，看起来就是「框选完全没反应」。
- 现在：
  - **选上即上报**：任何 pin 一落就进 composer（`committed` 默认 true，`flushDrafts` 不再排除空评论），说明文字和样式改动随后更新同一条；面板的 ✓ 只负责确认修改，不再是「要不要让这条存在」的开关。
  - **Shift+点击 = 把这个元素整块框成区域批注**（取元素外框，走和自由框选同一条 `selectRegion`），卡片是 `<region> N`。
  - 「向上选父元素」挪到 **Alt+点击**（`resolveTarget(raw, event.altKey)`），`resolveTarget` 本身的父级解析逻辑没变。
- `PICKER_API` / 拾取器 `version` 抬到 99；冒烟更新三条旧假设（未保存不上报 → 选上即上报、评论更新同一行），新增两条：Shift+点击立即发布区域批注、草稿的 `tag` 是 `region`。

### 修：一条批注会跟着下一句话走（chip 每次都在消息最前面）

- 以前只要账本里还有一条没被消费的记录，它就会被重新写进输入框——页面重新上报草稿、插件重载、晚到的轮询都会触发，于是同一个 chip 一遍遍出现在之后每条消息的前面。
- 现在一条批注只属于你正在写的那条消息：输入框**变空的那一刻**记一个时间点，比它更早被点下的行一律算「上一轮的遗留」，直接消费掉、不再写回；发送后（或手动清空）还挂着的行也一并结清。
- 另外补了一道保险：已经发出去的 chip 如果被应用恢复回输入框里，会被主动摘掉，而不是留着搭下一句话的车。

### 修：框选一块区域后，左边没有 chip；评论气泡压在框里

- 区域和元素原来走同一道门：写完评论点 ✓ 才上报。现在区域**框出来就发**：松开鼠标，左侧输入框立即出现 `<region> N` 的 chip；气泡里的评论是可选的补充，写不写都不影响这一条已经在草稿里（`element_ref_details` 也能立刻读到）。按 Esc 收起气泡不会撤回它。
- 评论气泡不再钉在框的左上角里面（会压住框里的内容），改为贴在**框的上方**；上方顶到窗口边时才落到框的下方。
- 冒烟：新增「框完立即出现草稿」与「气泡在框上方」两条断言。
- **chip 终于是蓝色胶囊了**（第二次反馈「聊天输入框中没有显示 chip」）。查出来是三件事叠在一起：① 上一版把原生 chip 用 CSS 藏成 0 宽（想改用输入框上方的账本行），即使插入成功也看不见；② 插入时只认 composer 座位**已经**交出来的 chip 面，右栏拾取时座位还没为这个会话渲染过，于是直接退成纯文本 `@[元素](dsh-element:…)`——用户把它当消息发出去，账本就被消费掉了；③ 没有任何诊断能看出来是哪一步退的。现在：原生 chip 改成蓝底白字的胶囊皮肤（`[data-composer-chip="element"]`，hover 加深）；chip 面在需要时**现场解析**（`chipFaceFor` → `sessions.scope(id)` → `conversation.input.for(actx)`），不再等座位；`chip-insert` / `chip-face` 信标拆成 `no-face` / `no-actions` / `unavailable` 三种原因，宿主日志能看出是哪一步退的。
- 顺带确认：Cordis 的 `ctx.get(name)` 不受 `inject` 声明限制（reflect.ts 文档原话 "without the inject requirement"），所以 `plugin.inject` 不必为这一步加 `sessions` / `conversation`。

### 新：面板和评论胶囊有进出场动画

- 评论胶囊出现时从 94% 淡入并下落 6px（160ms），收起时反向 140ms；修改框展开/收起同样，退出会等动画播完再隐藏，避免“啪”地消失。
- 动画通过 `showSurface` / `hideSurface` 两个小助手统一走（`SURFACE_MS = 150`），连续开关会取消上一次的隐藏定时器，不会闪。
- 尊重 `prefers-reduced-motion: reduce`：系统开启减少动态效果时全部瞬时切换；测试环境的假 DOM 也走瞬时路径，断言不受影响。

### 修：框选后草稿没到宿主（第三次反馈「对话框还是没有 chip」）

- 日志里连一条 `draft` 都没有，说明草稿根本没离开页面。三个断点各自都能吃掉一条批注：
  - **页面的队列只活在这份文档里**：宿主桥停掉（插件重载、界面重建、上下文仍指向旧帧）后没人来取，6 秒后拾取器的孤儿守卫自毁，顺手把还没上报的草稿一并撤回。现在队列在 `sessionStorage` 里留底（`dsh-element-ref:outbox:v1`，10 分钟过期），新实例注入时先并回 `outbox`；宿主按 `draftId` upsert，重放是幂等的。孤儿自毁与「新实例顶掉旧实例」都改成保留草稿（`destroy({keepDrafts:true})`），只有用户自己关开关/按 Esc 才撤回。
  - **桥没人重开**：`bridgeTimer` 属于启动它的那份模块副本，热更新后新副本看到的是 null，活着的拾取器就一直没人取队列。`schedule()` 里加了 `healBridge()`：拾取开关是开的、没有桥、页面里还有活着的拾取器时，安静地把桥接回来（2 秒节流，只发 `arm`/`bridge-healed` 信标）。
  - **上报失败静默丢**：`postQueued` 的 `.catch(() => {})` 把 401 / 重启中的失败全吞了。现在失败进 `pendingPosts` 重试（上限 40 条），并留 `post-queued` 信标。
- 启动时不再无条件清场：`apply()` 的 800ms 清场改为 `reconcilePickers()`——本次会话若还开着拾取，且页面里的拾取器确实 armed，就**认领**它（补 `setTabArmed` / `setArmed` / 必要时起桥），否则才 `sweepStalePickers()`。以前界面重建后 WeakMap 丢失，会把用户正开着的拾取器当「没人要的」杀掉。
- chip 插入加了回读校验：`insertReference` 返回 true 只代表 span 与 rev 匹配，不代表 chip 出现在屏幕上。插完记一条待校验项，下一拍用 `chipLabelsOnScreen()` 核对；1.2 秒内没出现就撤销「已写入」标记并用新的 span 重试（最多 3 次），同时留 `chip-verify` 信标。`syncDraft` 找不到 composer 时也会留一次 `sync-skip`，宿主日志能分清是「没座位」还是「插入失败」。
- `PICKER_API` / 拾取器 `version` 抬到 97：已注入的旧页面会在下一次桥 tick 被升级（升级前有 pin 的页面仍会被跳过，避免清掉用户正在看的框）。

### 修：发送一条消息之后，再框选就没有 chip 了（心跳还在、桥已经停了）

- 现场日志（宿主 `%TEMP%\dsh-element-ref-host.log`）是这样的：点选元素一切正常（`draft` + `chip-insert ok`），发送消息同一毫秒出现 `reload-off page-gone`，之后再框选**一条 `draft` 都没有**，最后用户再按一次拾取按钮变成 `arm stop-by-flag`，把刚框的整轮删掉了。
- 根因是心跳和收草稿是两个动作：发送消息清 pin 后，桥的探活读到「页面没有 picker」就当成页面重载，关掉开关、停桥；但 `keepArmedTabsAlive()` 仍在给页面里的拾取器 `useHost(true)` 续命，于是拾取器既不触发孤儿自毁、也永远等不到 drain，草稿全压在页面队列里。而按钮那一侧的 `tabArmed` 标志没跟着清掉，用户想「再按一次恢复」却走成了「关闭这一轮」。
- 两处修复：
  - **页面加了 drain 看门狗**：`useHost` 只是心跳，`drain()` 才真的把草稿拿走。现在记录上次 drain 的时间，hostMode 下排队超过约 2.5 秒没人来取，页面就自己 `POST /draft`（独立页面模式本来就有这条直发通道），发完清掉 `sessionStorage` 里的底稿。桥正常时每 700ms 一次的 drain 会让看门狗一直不触发；桥死了 chip 也能出现。
  - **发送后把状态清干净**：`clearPageMarks()` 期间置 `clearingRound`，桥的探活不再把自己清的场误判成页面重载；同时停桥、把每个清理过的 frame 的 `tabArmed` 标志一并清掉，下一次按拾取按钮就是「重新开启」，不会再误删这一轮。
- `PICKER_API` / 拾取器 `version` 抬到 98；冒烟新增两条：没人 drain 的队列在看门狗触发后自己发出、自发后不留底稿。

### 修：退出注释后，输入框里的 chip 跟着一起撤

- 关掉拾取、页面重载或整轮被清空时，宿主账本（`/clear`、草稿 remove）已经没了这条 pick，但原生 chip 是应用的编辑器节点，没人替它离场，结果下一条消息把它一起发出去。现在同步循环每拍检查「已经写进草稿、但账本里查不到」的 ref：按 `order~ref` 在编辑器的 occurrence 里找到那颗 chip，换算坐标后让编辑器自己删掉；已发送或已点 × 的轮次跳过，发送失败的 chip 保留。
- 编辑器暂时拿不到面（会话切换、重建中）时保留记录下一拍重试；chip 已不在草稿里就只清记录。

### 新：原生 chip 右上角的 × 就是「取消这次修改」

- 鼠标停在 chip 上，右上角出现一颗 12px 的小圆叉（骑在 chip 的右上角，一半压住 chip、一半露在外面）；点它等于旧版那排 chip 上的 ×：先把这条 pick 在本地标成放弃（同步循环不会再把它贴回来），再让应用的编辑器把自己那颗 chip 从草稿里删掉，最后 `/delete` 掉宿主账本里的这条草稿、`/command delete` 撤掉页面上的标号。
- 删除走 editor 自己的原语：chip 在 detect 投影里只占一个占位符，所以按「剪贴板坐标减去前面每颗 chip 多出来的长度」换算出 span，再 `insertText('', span)`；壳子没暴露 `insertText` 时退回 `consumeToken`，再不行才选中节点用原生 `execCommand('delete')` 兜底。
- 叉号和悬浮提示共用同一套悬停跟踪：移开或滚轮自动收起，移进叉号不会闪；点叉号不会抢走草稿的焦点。

### 新：鼠标停在原生 chip 上，直接看到这条批注的正文

- 应用给 chip 的 `title` 只有标签（`<button> 1`），用户写的注释存在账本里。现在悬停时把 `title` 摘掉，改弹一张小卡片：第一行是标签，下面是注释正文（`requirement`/`comment`，多行折成一行，超长自动换行）；上方贴边时自动翻到 chip 下方，并夹在视口内。
- 注释为空时不弹，避免挡住正在写的草稿。滚动时自动收起。

### 改：输入框上方不再挂「账本行」，只留原生 chip

- 原生 chip 是草稿正文里的节点（`contenteditable=false` 的 reference 节点），位置由光标决定，发出去时序列化成 `@[元素](dsh-element:…)`。旧的账本行（`DockRow`：输入框上方一排自绘胶囊 + 序号徽标）不参与草稿，原生 chip 能插入之后它只是把同一条批注显示两遍。
- 所以整块删掉：`DockRow`、`mountDock`、它的悬浮提示与 `dockWrap/dockChip/chipWrap/chipKill` 样式，以及挂载它的 effect。会话记账（首个会话认领未标记记录、无名任务 re-home、把当前会话同步给页面）搬到 `installSessionSync()`，只跑逻辑、不碰 DOM。
- 保留 `conversation.composer.dock` 座位：它不是视觉替身，只负责把 composer 的 `insertReference` 面交给插件（并渲染一个隐藏的 seat），chip 仍由应用自己画在草稿里。

### 改：`element_ref_details` 和提示词说同一套话（原来工具里少一半）

- 以前卡片里的提示词写了 `源码线索 / 外层结构 / role / id`，但 `element_ref_details` 工具只返回选择器、样式、要求——模型点开工具一看，和它读到的提示对不上。现在两边字段一致：`id`、`role`、`source`、`ancestors` 都进工具返回。
- 卡片标题多带源码文件行：`<button> “Go Pro”（Pricing.tsx:42）`。从 React `_debugSource` / Vue `__file` / Svelte `__svelte_meta` / `data-file` 里都能取到；只有 `data-testid` 之类没有文件的线索不写。括号不是 `@`，不会被 DSH 当成路径引用。

- 顺带：`element_ref_details` 现在把「还没发出去的草稿」也列出来——用户刚点完、还没按发送时，模型就能读到这一处。

### 新：站点可以自己定义「什么算一个可选对象」（照 Codex Annotation API）

- 页面在容器上标 `data-dsh-annotation-container`，在子元素上标 `data-dsh-annotatable="销量图"`：鼠标指到里面任何一处，外框都贴着整个对象；点下去草稿里写 `对象名：销量图`，提示词用 `「销量图」<svg …>` 开头，模型不用再猜「图表」和「光标下那条 path」是不是一回事。
- 完全兼容 Codex 的属性名 `oai-annotation-container` / `oai-annotatable`：同一条页面规则两边都吃。只有 `annotatable` 没有容器时不生效（和 Codex 一致，避免全站误开）。Shift+点击仍然选父元素。

### 新：`element_ref_resolve` / `element_ref_verify`——模型改完能自己回页面核对（照 Codex Browser use 的 inspect）

- `element_ref_resolve({selector, text?, waitMs?})`：在右栏打开的页面里读一个元素，返回 tag / class / 文字 / rect / 21 项计算样式 / 去掉拾取器属性的 outerHTML。不用再让用户截图。
- `element_ref_verify({order | ref | selector, styles?, text?, count?, retries?=5, waitMs?})`：传 `order`/`ref` 时自动用那条批注的选择器和 `cssAdjustments` 当期望值；对 `#a25757` vs `rgb(162, 87, 87)`、`0 auto` vs `0px auto`、`rgba(.5)` vs `#2f6bff80`、命名色 `red` 都按颜色 / 数值比较，不是字面比较。失败时重读 `retries` 次（页面可能还在热更新），返回每条 check 的 expected / actual。
- 实现：宿主半边加了一条 job 队列（`GET /element-ref/jobs?since=`、`POST /element-ref/job-result`），渲染端装了一个 900ms 的轮询器（只在右栏有浏览器页时执行，没有就回 `no browser tab is open in the right pane`）。轮询器不依赖拾取是否 armed：模型核对时用户早就 Esc 了。
- 预览样式表 `#element-ref-rules` 在读取时临时摘掉再放回：核对的是页面真值，不是用户预览。`position/z-index` 和四条边框 shorthand 是预览脚手架，不算要求，不进 `cssAdjustments`。

### 改：宿主半边的账本在进程里共享，重载插件不再丢标注

- 以前 `items`/`drafts` 是 `apply()` 的局部变量：插件被重载、或者同一份代码被挂载两次时，HTTP 收件的那份和 `element_ref_details` 读的那份不是同一个账本——用户在页面上点了、卡片也出来了，模型却读到 `[]`。现在账本挂在 `globalThis[Symbol.for('dsh-element-ref.store.v1')]`，谁加载都指向同一个对象。
- 排障用的进程日志写在 `%TEMP%\dsh-element-ref-host.log`（一行一个 JSON：启动次数、pid、`collect`/`draft`/`consume`/`tool` 这些阶段、请求的 `host` 头），超过 400 行自动只留最新 200 行；`DSH_ELEMENT_REF_LOG_LIMIT` 可以改这个上限。它只用来回答「刚才那次点击到底进了哪个实例」，不影响功能。

### 修：`element_ref_resolve` 第一次总是超时（job 编号被页面元素的 id 顶掉）

- 渲染端把页面元素的 DOM `id` 当成了结果字段，和 job 的 `id` 撞名；`{ id: job.id, ...answer }` 里答案覆盖了编号，宿主收到 `id: null`，找不到等待者 → 工具超时。现在字段改名 `elementId`，编号固定写在最后（`{ ...answer, id: job.id }`），宿主再把信封里的编号剥掉，模型只看到页面数据。
- 超时文案也改了：直接提示「右栏开个页面、`Ctrl+R` 刷新窗口让最新前端在跑」。
- 顺手统一了字段名：`element_ref_details` 和 `element_ref_resolve` 现在都叫 `elementId`（以前详情里叫 `id`、核对结果里叫 `elementId`）。

### 新：同源 iframe 里的元素能选了；跨域 iframe 只能选到 `<iframe>` 本身

- Storybook story 这类页面，内容在 iframe 里。现在拾取器把同一套监听绑进同源 iframe 的文档（armed 时绑一次、监听每个 iframe 的 `load`、每 4 次 layout 重扫，最多 2 层 40 个文档），坐标统一换算到顶层页面：外框、标号、气泡、区域框全画在顶层，iframe 里什么都不注入。
- 草稿多带 `frame: {selector, page, title, src}`；提示词写 `所在框架：iframe#story（src=/iframe.html，框架内页面“Story”）→ 上面的选择器要到这个框架里的页面去找`。`element_ref_details` 同样返回 `frame`。
- 跨域 iframe（`contentDocument` 抛错）选不到里面的东西：拾取期间在它上面盖一层透明罩子（`data-element-ref-frame-cover`，跟着页面滚动重摆），鼠标指上去选中的是 `<iframe>` 元素本身，和浏览器 / Codex 的行为一致。
- iframe 里点空白 = 选中 iframe 本身，不再误判成「整页批注」（整页是顶层页面的概念）。

### 改：边框预览被压住时说清楚是哪几边

- 以前只查顶边、toast 一句「顶边被锁住」。现在四边都查：`这个元素的上、左边被页面样式锁住了，其余 2 条边已生效`。
- SVG 内部图形（path / rect / circle…）根本不画 CSS 边框：单独提示「边框只会画在 `<svg>` 容器上」，不再让人干等。
- 草稿多带 `previewLimits`，提示词写 `预览受限：…`（放在「我的要求」之后），模型知道真机上要自己看这一处。

### 修：真机验证（Playwright + 真实 Chromium）查出并修掉的三处

- **边框锁定的边名是英文**：`SIDE_NAMES` 这个变量在函数作用域里被下面「上下左右」内边距的标签数组同名覆盖了（两个 `var` 同名，后一个赢），查出来是 `top、right、bottom、left`。现在边框用独立的 `BORDER_SIDE_NAMES`，提示是「上、右、下、左」。
- **跨域 iframe 根本选不中 `<iframe>` 本身**：浏览器不把跨域 iframe 里的鼠标事件交给顶层文档，所以原来「鼠标指上去选中的是 iframe」只在假 DOM 里成立。现在选的时候在跨域 iframe 上盖一层透明的 cover（`data-element-ref-frame-cover`，位置随 scroll/resize 重算），指到、点到的都是 cover 再换回 `<iframe>`；Esc 或销毁时全部摘掉。同源 iframe 不盖，里面的内容直接选。
- **`element_ref_resolve` / `verify` 读到的是预览值而不是页面真值**：`getComputedStyle` 返回的是活视图，原来先把预览样式表摘掉、再把值读出来——读的时候表已经放回去了。现在值在摘掉表的那段里读完再恢复；另外把同 id 的所有 `#element-ref-rules`（拾取器自己的 + 页面里别的）都摘掉，不只第一个。

### 版本

- `0.11.0` → `0.12.0`；`lib/client.js` 的 `VERSION`、`PICKER_API`（105）、`lib/picker.js` 的 `version`、`package.json` 同步。
- 页面里已经注入的脚本靠版本号识别新旧：这次改过 `picker.js` 但版本号还是 95，右栏里 15:00 之前注入的页面不会被升级，看起来就是「修了却没生效」。抬到 96 后，拾取开启、页面没有 pin 时，界面半下一次 `ensureFreshScript` 检查（约 3 秒内）会把旧脚本换掉。
- 冒烟：三套用例全绿（宿主半边 + 渲染半边 + 页面拾取器）。新增断言覆盖：工具字段一致性、shortSource、annotatable 容器、分词 / 高亮 / 上下文、resolve / verify 的颜色比较与重试、job 队列、iframe 绑定 / 坐标 / 解绑 / 跨域跳过、边框四边检查。
- 已知边界没变：`file://` 和严格 CSP 的跨域 iframe 不可选；宿主半边（`lib/index.js`）不热重载，新路由要重载插件或重启 DSH。

## 0.11.0 — 2026-11-30

### 改：点选元素插入 DSH 原生引用胶囊（不再写标记文本）

- 0.10.2 里「DSH 没给插件插入原生芯片的接口」这句是错的：`InputActions` 确实没有，但会话作用域里的 `SessionInput` 有 `insertReference(reference, span)`，`ctx.inputTriggers.registerSource({ codec })` 也是公开服务。官方源码（tag `dsh-v0.2.2-rc.5`）里的用法就是这样：插槽 `inject(sessionId)` 里 `ctx.sessions.scope(sessionId)` → `actx.get('conversation')` → `input.for(actx)`。
- 现在点元素，走的是 `insertChip`：取会话里的 `SessionInput`，先 `focus()` 把输入框接过来，再 `captureInsertion()` 拿 span，调 `insertReference({ source: 'element', ref, label, appearance: 'file', clipboardText })`。输入框里出现的是原生胶囊（灰底 `<button> 1`），不是 `@[...](...)` 那串字。
- 冷输入框兜底：点击来自右侧拾取按钮，输入框常常没有焦点，`captureInsertion()` 会拿不到选区。拿不到时用草稿自己的 `state.getSnapshot().draftRev` ＋ 光标偏移拼一个空 span 再插一次；只有两次都失败才退回文本标记（0.10.2 的行为）。
- 发送时：注册的 `codec.serialize(ref)` 把胶囊还原成线标记 `@[标签](dsh-element:序号~ref)`，会话里仍是原来的编号卡片；`clipboardText` 是同一份文本，复制出去也一致。
- 删除：胶囊按标签（`<tag> 序号`）识别，在输入框里退格删掉胶囊，上面那行 chip 也随之撤销；点 chip 的 × 则删掉草稿里的胶囊。
- 视觉：胶囊在草稿里**只占位、不显形**（插件注入一条 `[data-composer-chip="element"]{width:0;opacity:0}` 的样式），句子读起来是干净的正文；代价是光标会经过一枚看不见的 token，退格删它时看不出删了什么，但上面那行会同步消失。想恢复可见胶囊，删掉 `CHIP_CSS` 那一段即可。
- 兼容与降级：`ctx.inputTriggers` 或 `insertReference` 不存在时（旧版 DSH），自动退回 0.10.2 的文本标记，不报错、不挡发送。

### 新：页面级批注（Codex 的整页 annotation）
- 点页面空白处（`html` / `body`）算「整页」，不再当成 `body` 这个标签：标号钉在点击的位置，气泡只写说明，不逐项调样式（点样式按钮会提示「整页批注只写说明」）。
- 草稿和卡片里是 `<page> N`：提示词写 `元素：<page> 整页` + `视口：1440×900`，`element_ref_details` 返回 `scope: 'page'` 和 `viewport`，不再是空的 `outerHTML` / `styles`。
- 同一页可以有多条整页批注（它们说的是同一页的不同事），元素批注仍然按元素去重。

### 新：Cmd/Ctrl + 点击 = 立刻发送（Codex 的快捷键）
- 按住 Cmd（macOS）或 Ctrl（Windows）点元素：不弹气泡、不用点 ✓，直接落一枚标号并把这处批注交给宿主；composer 插好胶囊后由 App 自己发出去，一轮结束。
- 实现：页面侧给这行草稿打 `send: true`；`lib/client.js` 看到 `item.send` 就等两帧（先让胶囊进编辑器、再让 App 看到非空草稿）调 `actions.submit()`，然后用 `finishRound` 收尾。每个 ref 只尝试一次，失败只记 beacon，绝不循环重发。
- 已经写过说明的同一处再 Cmd/Ctrl+点击，发的是那一处已写好的内容。

### 新：Shift + 拖拽 = 框选一块区域（Codex 的 area annotation）
- 按住 Shift 在页面上拖出一个框，松开就落一枚标号，气泡里写这块地方要改什么；标号和气泡钉在框的左上角，样式面板对区域批注不可用（提示「区域批注只写说明」）。
- 和原来的 Shift+点击区分开：拖拽位移超过 6px 才算框选，Shift+点击不拖仍然是选父元素。
- 草稿和卡片里是 `<region> N`：提示词写 `元素：<region> 220×140 区域（页面 100,120 - 320,260）` + `区域内容：…`，`element_ref_details` 返回 `scope: 'region'` 和 `rect`（含 left/top/width/height/right/bottom），不返回选择器与样式。
- 区域里压着哪些元素，靠 `document.elementsFromPoint` 在四角加中心取样、去重取前 6 个，拼成 `区域内容` 与外层结构。
- 拖出来的那次 click 会被吞掉，不会在页面上再多插一枚标号。
- 框完留下的那条蓝框会一直标着这块区域（未选中时淡一些，正在编辑时加亮），并按页面坐标跟着滚动：只留一颗标号的话，用户根本看不出自己框了哪里。

### 版本

- `0.10.2` → `0.11.0`；`lib/client.js` 的 `VERSION`、`package.json` 同步。
- 冒烟：新增胶囊注入、`insertReference` 载荷、冷输入框 span 重建、胶囊存在性判定、整页批注、Cmd/Ctrl+点击、Shift 拖拽框选等断言；三套用例全绿。

## 0.10.2 — 2026-11-30

### 改：照 Codex 的做法，引用直接写进草稿（不再碰发送键）

- 点中一个元素，线标记 `@[标签](dsh-element:2~el-9f3c)` 立刻插进你正在写的这句话里，位置就是光标处；草稿里有什么，发出去的就是什么。
- 底部那行 chip 变成草稿里标记的镜像：点 × 等于把那行标记从草稿里删掉；反过来在草稿里删掉标记，这一处选择也随之撤销（草稿因此变空时，就当作这一轮已经发出，正常收尾）。
- 发送键完全交还给 App：插件不读它、不写 `disabled`、不再有心跳和点击/回车拦截。0.10.1 那种「灰着点不动」从机制上不可能再发生。
- 代价（Codex 也一样）：消息框里看到的是字面标记，不是漂亮的小胶囊。DSH 没给插件「插入原生引用芯片」的接口——`InputActions` 只有 insertQuote / captureInsertion / insertText / setDraft / addAttachments 这些，`insertReference` 在宿主内部（`input/facade.ts:538`），且按 source 走 codec，插件注册不了新的 source。
- 兼容：0.10.1 留在草稿里的旧标记（没有 `~ref`）仍按序号识别，不会被重复插入；`discardItem` / `cancelRound` 顺手清掉对应标记。

### 版本

- `0.10.1` → `0.10.2`；`lib/client.js` 的 `VERSION` 同步。
- 冒烟：`scripts/smoke-client.mjs` 去掉 send bridge 相关断言，改为验证草稿插入、标记删除、发出判定与 wire 解析；三套用例全绿。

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
