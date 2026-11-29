<img width="2030" height="1636" alt="全局效果展示" src="https://github.com/user-attachments/assets/85bae58c-4ccb-4f61-8e8a-7d1a095e7bb3" />

# dsh-element-ref · 元素引用

**在 DSH 右栏浏览器里点一下网页元素，把「改哪里、改成什么」直接交给模型。**

像 Codex 那样在真实页面上点选：点中的元素带编号气泡，可以在气泡里写一句「字体变粗」，也可以在左侧面板里逐项调样式；点底部发送键后，这一处的选择器、HTML 快照、当前样式与元素截图一起进入对话，模型据此改代码。默认本地运行——不联网（除你自己配的模型接口）、不写工作区、不需要另外装浏览器扩展。

---

## 它解决什么

改一个已经在跑的页面，最费时间的往往不是写那几行 CSS，而是「说清楚是哪一块」。把页面截图贴进对话，模型靠猜；手写选择器，人靠数。这个插件把「点哪儿、改成什么、现在长什么样」变成结构化上下文，交给普通对话去改，改动范围是这一处，不是整页重写。

## 能做什么

### 点选与标注

- 右栏浏览器打开任意页面，点一下元素就带上编号气泡；同一页可以连着标很多处，按顺序编号。
- `Shift + 点击` 向上选父级元素，`Esc` 退出点选。
- 再点一次编号气泡收起面板；面板里没保存的改动会回滚到打开前的样子。
- 每个标号都可点击：开着就收起，收起后再点重新打开这一处。

### 逐项调样式

- 文本、文本颜色、背景、Opacity、字体、字号、字重。
- 边框圆角、边框颜色、边框宽度、宽度、高度。
- 内边距 / 外边距：`上 / 底部` 与 `左 / 右` 两对，每对中间有锁定按钮（改一边另一边跟着动）。
- 字段按元素类型裁剪：图片只给盒子类属性，没有文本内容的容器不显示文字类字段，表单控件按 `value` 读写字。
- 颜色用自带的取色弹层：预设色板 + 饱和度/色相自定义 + `rgb()/rgba()/#hex` 输入 + 吸管；另有「默认」（去掉这处的该属性、回到页面继承值）与「纯透明」两个一键项。
- 每个字段改过就在框左侧出现撤销箭头，点一下退回页面原值；「默认」恢复的是页面原本的内联值，不是空。

### 交给模型

- 底部发送键（或回车）把这一轮组装成一条消息：编号卡片在上，你打的话在下，互不混杂。
- 模型侧通过 `element_ref_details` 工具拿到每处的选择器、标签、可见文本、HTML 快照、关键计算样式、你的改动记录与要求；`img / svg / canvas` 会额外附一张元素截图（绝对路径）。
- 发送后这一轮自动收尾：chip 清空、页面编号撤掉、拾取器退出；再次使用需要重新点按钮。

### 开关跟着标签页走

- 地址行右侧的「方框 + 指针」按钮常驻，是地址行里的真实 flex 子项，不靠绝对定位，任何面板宽度下都不会盖住别的图标。
- 点开即在当前页拾取（变实心蓝）；切到别的标签页图标变灰，但那一页的编号与面板状态保留，切回来继续。
- 只有「开着的那一页自己刷新」才作废这一轮。

## 安装

### 用 npm（推荐）

```bash
dsh plugin --profile web add dsh-element-ref
```

装的是 [npm 上的 `dsh-element-ref`](https://www.npmjs.com/package/dsh-element-ref)，最新版 `0.10.0`。包里只有 `lib/`、`cordis.patch.yml`、`README.md`、`CHANGELOG.md`、`LICENSE`，没有安装脚本，不需要 `allowBuilds` 审批。

### 用 Release 里的 zip（离线安装）

1. 下载本仓库最新 Release 的 `dsh-element-ref-<版本>.zip`（当前 [v0.10.0](https://github.com/kanxue0201/dsh-element-ref/releases/tag/v0.10.0)），解压到任意目录（不必是工作区）。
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
3. 在气泡里写要求，或点左侧扳手图标逐项调样式；改完点面板里的 ✓ 保存。
4. 需要改多处就继续点别的元素，右栏会按编号顺序排队。
5. 点对话框底部发送键（或回车），把这一轮交出去；模型改完代码，刷新页面看效果。

## 模型侧的工具

`element_ref_details`（可选参数 `order` 只取某一处）返回 JSON：

| 字段 | 内容 |
| --- | --- |
| `order` / `selector` / `tag` | 第几处、CSS 选择器、标签名 |
| `text` / `outerHTML` | 可见文本（截断）、HTML 快照（截断） |
| `styles` | 20 个关键计算样式 |
| `adjustments` / `requirement` | 你在面板里改的项、你写的要求 |
| `screenshot` | 图片类元素截图的绝对路径（没有则为空） |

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

- **界面半**（`lib/client.js`）：一个 cordis 插件，注册地址行按钮、对话框里的 chip 条与发送桥、`conversation.user.text.node` 插槽里的卡片渲染，以及自己的 user-text 规则（消息里的 `@[标签](dsh-element:N)` 线标记会被渲染成编号卡片）。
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
  | `GET /element-ref/debug` | 最近 60 条自检 beacon（排查用） |

- **页面半**（`lib/picker.js`）：注入页面的 IIFE，负责高亮、编号、气泡、样式面板与取色弹层；版本号与宿主协商，旧版本会自动升级。
- 插件不调用模型、不改你的代码：它只把「这一个元素」变成结构化上下文，交给普通对话。

### 改文件会影响正在运行的应用

`lib/*.js` 一变，DSH 立刻热重载；如果那一刻文件是半截的（普通「截断再写」就是这样），
导入器会抛 `SyntaxError`，而模块求值阶段的异常插件无法自己捕获，整个 web boot 会报
`1 entry did not activate`。本仓库因此提供了 `scripts/apply-edit.mjs`（见下），发布流程里也用它。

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

- 元素详情依赖拾取器注入页面：`file://` 页面与部分受限站点（CSP 很严、跨域 iframe 内部）取不到。
- 边框可能被页面自己的 `!important` 锁住，这种情况会提示「这一处的边框被页面样式锁住了」。
- 商店的自动准入要求 files/network 权限信号全为 false，本插件必然触发，因此只能走人工准入。

## 许可证

[MIT](LICENSE)
