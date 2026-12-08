<img width="720" alt="在 DSH 右栏浏览器里点选网页元素，右侧是修改框与调色板" src="assets/screenshots/01-picker-and-styles.png" />

# dsh-element-ref · 元素引用

**在 DSH 右栏浏览器里点一下网页元素，告诉模型「改这里」，它就知道改哪儿。**

点中的元素会带一个编号小气泡，写下要改什么，或者直接在左侧面板里调好样式，发送后模型拿到这一处的完整信息，改出来的就是你点的那一块。不用截图、不用自己写选择器，也不用装浏览器扩展。

---

## 它解决什么

改一个已经在跑的页面，最费时间的往往不是写那几行 CSS，而是「说清楚是哪一块」。把页面截图贴进对话，模型靠猜；手写选择器，人靠数。这个插件把「点哪儿、改成什么、现在长什么样」变成结构化上下文，交给普通对话去改，改动范围是这一处，不是整页重写。

## 能做什么

### 点选与标注

- 右栏浏览器打开任意页面，点一下元素就带上编号气泡；同一页可以连着标很多处，按顺序编号。
- **点 ✓ 确认才进输入框**：编号落下时先开气泡，确认之后左侧才出现对应的蓝色胶囊；**空备注也能直接确认**（这个标记本身就说明了位置），之后还能再点开补说明、调样式，改动写回同一条。
- 区域和整页批注的气泡里**不显示样式调节按钮**（它们没有元素样式可调），只有评论框和 ✓。
- `Shift + 点击` 把这个元素整块框成区域批注（和 `Shift + 拖拽` 自由框选同一类），`Alt + 点击` 向上选父级元素，`Esc` 退出点选。
- 页面可以自己定义「什么算一个对象」：容器上标 `data-dsh-annotation-container`，子元素上标 `data-dsh-annotatable="销量图"`，指到里面任何一处外框都贴着整个对象，卡片用它自己的名字；Codex 的 `oai-annotation-container` / `oai-annotatable` 属性名同样认。
- 同源 `<iframe>` 里的元素（Storybook story 这类）照样能选，编号和外框画在顶层页面的对应位置；跨域 iframe 只能选到 `<iframe>` 本身，和浏览器一致。
- 再点一次编号气泡收起面板；面板里没保存的改动会回滚到打开前的样子。
- 每个标号都可点击：开着就收起，收起后再点重新打开这一处。

### 逐项调样式

- 修改框从上到下是：评论框、元素标识行（整行可拖动，行尾是六点把手，鼠标变手）、属性列表、底部「取消 / ✓」。框比早期版本更宽、更矮，默认跟着系统深浅色切换；编号气泡弹出的评论胶囊也跟同一套主题走。
- 底部的 ✓ 一直在，没动过任何东西时是灰的、点不动；改了属性或写进评论才变亮。
- 文本、文本颜色、背景、Opacity、字体、字号、字重。
- 边框圆角、边框颜色、边框宽度、宽度、高度。
- 内边距 / 外边距：`上 / 底部` 与 `左 / 右` 两对，每对中间有锁定按钮（改一边另一边跟着动）。
- 字段按元素类型裁剪：图片只给盒子类属性，没有文本内容的容器不显示文字类字段，表单控件按 `value` 读写字。
- 颜色用自带的取色弹层：预设色板 + 饱和度/色相自定义 + `rgb()/rgba()/#hex` 输入 + 吸管；另有「默认」（去掉这处的该属性、回到页面继承值）与「纯透明」两个一键项。
- 每个字段改过就在框左侧出现撤销箭头，点一下退回页面原值；「默认」恢复的是页面原本的内联值，不是空。
- 边框预览被页面样式压住时会告诉你哪几边看不到（四边分别查）；SVG 内部图形不画 CSS 边框，会直接提示边框要加在 `<svg>` 容器上。这些说明也会跟着批注交给模型。

### 交给模型

- 点中一个元素并确认后，DSH 原生引用胶囊（蓝色 `<button> 1`）直接插进你正在写的这句话里，光标在哪就插哪；发送时胶囊按注册的 codec 还原成线标记 `@[标签](dsh-element:2~el-9f3c)`，会话里仍是编号卡片。
- 草稿里那颗胶囊就是唯一镜像：在草稿里退格删掉它，这一处选择也一起撤销；胶囊右上角的小叉号同样撤销。发送键完全交还 App——插件不读它、不写 `disabled`、不拦截点击。
- 旧版 DSH 没有 `ctx.inputTriggers` / `insertReference` 时自动退回文本标记插入，功能不变、只是看着是字面标记。
- 模型侧通过 `element_ref_details` 工具拿到每处的选择器、标签、可见文本、HTML 快照、关键计算样式、源码线索（React/Vue/Svelte 开发文件行）、对象名、你改的 CSS 声明与要求；区域/元素/整页批注都附一张带虚线框和编号的整页截图（`img / svg / canvas` 仍额外裁一张元素特写）。卡片标题也带源码文件行（`<button> “Go Pro”（Pricing.tsx:42）`）。
- 模型改完能自己回页面核对：`element_ref_resolve` 读一个选择器现在的样子；`element_ref_verify` 拿某条批注（`order`/`ref`）的选择器和 CSS 改动当期望值，在右栏页面里重读几次，颜色 / 数值按语义比较（`#a25757` ≡ `rgb(162, 87, 87)`），返回每项的期望与实际。
- 发送后 App 清空草稿，插件据此自动收尾：页面编号撤掉、拾取器退出；再次使用需要重新点按钮。

### 开关跟着标签页走

- 地址行右侧的「方框 + 指针」按钮常驻，是地址行里的真实 flex 子项，不靠绝对定位，任何面板宽度下都不会盖住别的图标。
- 点开即在当前页拾取（变实心蓝）；切到别的标签页图标变灰，但那一页的编号与面板状态保留，切回来继续。
- 只有「开着的那一页自己刷新」才作废这一轮。

## 安装

### 用 npm（推荐）

```bash
dsh plugin --profile web add dsh-element-ref
```

装的是 [npm 上的 `dsh-element-ref`](https://www.npmjs.com/package/dsh-element-ref)。包里只有 `lib/`、`cordis.patch.yml`、`README.md`、`CHANGELOG.md`、`LICENSE`，没有安装脚本，不需要 `allowBuilds` 审批。

### 用 Release 里的 zip（离线安装）

1. 下载本仓库 [最新 Release](https://github.com/kanxue0201/dsh-element-ref/releases/latest) 里的 `dsh-element-ref-<版本>.zip`，解压到任意目录（不必是工作区）。
2. 在解压目录执行：

   ```bash
   node scripts/install-into-profile.mjs
   ```

   默认装进 `C:\Users\<你>\.dsh\profiles\desktop`；换 profile 用 `--profile <名字>`，只想看会改什么用 `--dry-run`。脚本幂等，重跑只更新链接。
3. 重启 DSH。

### 从源码

```bash
git clone https://github.com/kanxue0201/dsh-element-ref.git
cd dsh-element-ref
node scripts/install-into-profile.mjs
```

### 手动接入

在目标 profile 的 `package.json` 里加两处（其余文件不动）：

```jsonc
{
  "dependencies": { "dsh-element-ref": "link:D:/path/to/dsh-element-ref" },
  "dsh": { "profile": { "bundles": ["@deepseek-ai/dsh-base", "...", "dsh-element-ref"] } }
}
```

再在 profile 的 `node_modules` 里建一个指向仓库目录的 junction（脚本会代做这一步）。

## 用起来

1. 右栏展开自带浏览器，输入你在开发的地址（例如 `http://127.0.0.1:3210/`）。
2. 点地址行右侧的「方框 + 指针」按钮，脚本注入当前页面；在页面里点你想改的元素。
3. 在气泡里写要求（不写也行），点右边的 ✓ 确认，胶囊随即进入输入框；要逐项调样式就点左侧扳手图标（区域/整页批注没有这个按钮）。
4. 懒得多点一下：按住 Cmd（macOS）或 Ctrl（Windows）点元素，这一处会立刻作为一轮发出去，不弹气泡。
5. 点对话框底部发送键（或回车）把这一轮交出去；胶囊就在你写的句子里，模型改完代码，刷新页面看效果。
6. 想说的是「这一页」而不是某个元素：点页面空白处，标号钉在点击的位置，气泡只写说明；卡片里是 `<page> N`。
7. 想说的是一块地方：按住 `Shift` 拖一个框，或直接 `Shift + 点击` 那个元素把它整块框起来；气泡里写这块区域要改什么（可留空），点 ✓ 后卡片里是 `<region> N`，带框的坐标、区域里的文字，**以及整张浏览器截图**——你框的地方用蓝色虚线框和编号标出来（和 Codex 一样），模型既看得到整个页面，又知道要改哪一处。
9. 改完让模型自己核对：模型会调 `element_ref_verify` 回右栏页面重读这一处；你要做的只是别关右栏那个标签页。

## 模型侧的工具

`element_ref_details`（可选参数 `order` 只取某一处）返回 JSON；还没发送出去的草稿也在里面，所以用户刚点完、还没按发送时模型就能读到这一处：

| 字段 | 内容 |
| --- | --- |
| `order` / `selector` / `tag` | 第几处、CSS 选择器、标签名 |
| `scope` / `viewport` | `element`、整页（`page`）还是框选区域（`region`）；整页时的视口尺寸 |
| `rect` | 区域批注的框 `left/top/width/height/right/bottom`（元素行也有自己的位置） |
| `text` / `outerHTML` | 可见文本（截断）、HTML 快照（截断） |
| `styles` | 20 个关键计算样式 |
| `source` / `ancestors` / `role` / `elementId` / `name` | 源码线索、外层结构、ARIA 角色、元素 id、页面给对象起的名字 |
| `adjustments` / `cssAdjustments` / `requirement` | 你在面板里改的项、同一份改动写成 CSS 声明（`element_ref_verify` 的期望值）、你写的要求 |
| `frame` / `previewLimits` | 元素在同源 iframe 里时：那个 iframe 的选择器、src、框架内页面地址与标题；预览里看不到的边框说明 |
| `screenshot` | 图片类元素截图的绝对路径（没有则为空） |

`element_ref_resolve({ selector, text?, waitMs? })`：在右栏当前页面里读元素，返回 `tag / classes / text / rect / styles / outerHTML / viewport`（读取时临时摘掉预览样式表，拿到的是页面真值）；选择器匹配不到时 `found: false`。

`element_ref_verify({ order? , ref? , selector?, styles?, text?, count?, retries? = 5, waitMs? })`：传 `order` / `ref` 时自动用那条批注的 `selector` + `cssAdjustments`（+ 面板里改过的文字）当期望值；返回 `ok` 和逐项 `checks[{ kind, prop, expected, actual, ok }]`，失败会按 `retries` 重读（默认 5 次、间隔 500ms），`attempt` 是第几次读到的结果。右栏没有打开的浏览器页时返回 `ok: false` 和原因。

## 权限与数据边界

- **files**：仅在选中 `img / svg / canvas` 时把元素截图写入 `<系统临时目录>/dsh-element-ref-shots/*.png`，不上传、不写工作区。
- **network**：HTTP 路由只开在 `127.0.0.1`，且每个请求先过宿主准入：右栏窗口带界面登录凭据、同源，能通过；别的网页（跨站、伪造 `Origin`、非回环 `Host`）一律 401/403，拿不到任何一行数据。访问模型走你在设置里配的接口。
- **页面数据**：HTML 快照、选择器、样式只在你按发送时进入对话，不落盘。
- **卸载**：删掉 profile 的 `dependencies` 与 `dsh.profile.bundles` 条目即可，不留全局状态。

## 兼容性

- DSH `>= 0.2.0-rc.2`（桌面版实测 0.2.2-rc.1）
- Node.js `>= 20`
- 元素拾取跑在 DSH 内置浏览器的 webview 里，不需要另外装 Chrome 扩展
- 元素拾取只从右栏浏览器注入；`GET /element-ref/picker.js` 不对外部浏览器的 `<script src>` 开放——那里的请求没有界面凭据，宿主会拒绝（脚本请求会收到一句提示而不是代码）

## 实现说明

- **界面半**（`lib/client.js`）：一个 cordis 插件，注册地址行按钮、把 DSH 原生引用胶囊插进草稿（旧版 DSH 自动退回文本标记）、对话框里的 chip 镜像行、`conversation.user.text.node` 插槽里的卡片渲染，以及自己的 user-text 规则（消息里的 `@[标签](dsh-element:2~el-9f3c)` 线标记会被渲染成编号卡片）；发送侧向 `inputTriggers` 注册 `element` 引用源，只提供 codec（线与胶囊互转）和空候选，不弹菜单；插件不接管发送键。
- **宿主半**（`lib/index.js`）：注册 `element_ref_details` 工具与一组本地 HTTP 路由；所有路由在注册处统一包一层准入（先 `connection.requestRejection`，没有该服务时按 `Host` / `Origin` / `Sec-Fetch-Site` 兜底），处理函数看不到未通过的请求：

  | 路由 | 用途 |
  | --- | --- |
  | `GET /element-ref/picker.js` | 页面拾取脚本（按当前 GUI 地址生成；只发给界面自身窗口） |
  | `POST /element-ref/collect` | 页面上报一次标注 |
  | `POST /element-ref/draft` | 实时草稿（实时同步到右栏） |
  | `GET /element-ref/items` | 右栏与 chip 条轮询 |
  | `POST /element-ref/update` / `delete` / `clear` | 修改、删除、清空一轮 |
  | `POST /element-ref/command` + `GET /element-ref/commands` | 给页面的指令（打开某处、同步评论、删标号） |
  | `POST /element-ref/shot` | 元素截图落盘 |
  | `POST /element-ref/consume` | 发送后把草稿转成「已用」行（工具仍可读） |
  | `POST /element-ref/reassign` | 把新任务里攒的行改挂到真实会话 |
  | `POST /element-ref/purge` | 清掉某个会话名下未发送的行 |
  | `GET /element-ref/jobs` + `POST /element-ref/job-result` | 模型的页面读取任务（`element_ref_resolve` / `verify`）：宿主排队，渲染端在右栏页面里执行后回传 |
  | `GET /element-ref/debug` | 最近 60 条自检 beacon（排查用） |

- **页面半**（`lib/picker.js`）：注入页面的 IIFE，负责高亮、编号、气泡、样式面板与取色弹层；版本号与宿主协商，旧版本会自动升级。同源 iframe 用同一套监听绑进框架文档，坐标换算到顶层页面后再画。
- 插件不调用模型、不改你的代码：它只把「这一个元素」变成结构化上下文，交给普通对话。

### 改文件请走 `apply-edit`

DSH 会在文件一变就热重载 `lib/*.js`。普通的"先截断再写"会让导入器读到**半个 bundle**，抛出
`SyntaxError`——而模块求值阶段的异常没法被 `try/catch` 兜住，结果就是整个 web boot 报
`1 entry did not activate`。

`apply-edit` 把顺序改成「先验证、再替换」，监听器只看得到通过检查的完整文件：

```bash
node scripts/apply-edit.mjs lib/picker.js --source 新版本.js --port <GUI 端口>
echo '...' | node scripts/apply-edit.mjs README.md --no-wait      # 非代码文件
node scripts/apply-edit.mjs lib/picker.js --source 草稿.js --dry   # 只验证不落盘
```

它做的事：

1. 内容先写进同目录的 `.apply-edit.<pid>.<文件名>`；
2. `.js` 跑 `node --check`、`.json` 跑 `JSON.parse`、`.yml` 做基本体检，版本号还要对齐
   （`lib/client.js` 的 `PICKER_API` 必须等于 `lib/picker.js` 的 `version`）；`--smoke` 会额外跑三套 smoke；
3. 全部通过才 `rename` 覆盖目标（NTFS/POSIX 都原子），失败则删临时文件、**原文件一个字节不动**；
4. 有 `--port` 时轮询 `/element-ref/debug`，等一条带新版本号的 beacon，10 秒内没等到就退出码 3 并给回滚命令；
5. 改到 `lib/index.js`（宿主半）会提醒你它不热更，需要 `plugin_manager set_bundle` 关→开。

顺便挡掉两个常见坑：UTF-16 内容（PowerShell 的 `>` / `Out-File` 默认编码）会被拒绝并提示，UTF-8 BOM 会被自动去掉。

底层原语是 `scripts/write-atomic.mjs`（只做原子写、不验证），需要时单独用。

## 开发与测试

```bash
node scripts/check-bundle.mjs   # manifest / 出口 / 注入点自检
npm run smoke                   # 三套：host 路由、界面半、页面拾取脚本（假 DOM）
node scripts/preview-panel.mjs  # 用真实注入的 CSS 渲染面板预览到 preview/
```

`preview/` 下的 HTML 是纯静态预览，不参与运行；`scripts/tmp-*` 不留档。

## 已知限制

- 元素详情依赖拾取器注入页面：`file://` 页面与部分受限站点（CSP 很严）取不到。跨域 iframe 内部取不到，但 `<iframe>` 元素本身可选；同源 iframe 里的内容可选（最多 2 层）。
- 边框可能被页面自己的 `!important` 锁住，这种情况会提示哪几边被锁住、其余几边已生效；SVG 内部图形不画 CSS 边框，会提示加在 `<svg>` 容器上。
- `element_ref_resolve` / `element_ref_verify` 只在右栏有打开的浏览器页时能读页面；读的是右栏页面，不是外部浏览器。

## 反馈与联系

用着有问题、有 bug 或想要什么功能，发邮件到 [1542120178@qq.com](mailto:1542120178@qq.com)，或在仓库 [issues](https://github.com/kanxue0201/dsh-element-ref/issues) 里提。

附一张截图和一句复现步骤最省事：右栏开的是哪个页面、点了哪些按钮、期望看到什么。

## 版本记录

各版本的变化与时间线见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE)
