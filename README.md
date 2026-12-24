<img width="720" alt="在 DSH 右栏浏览器里点选网页元素，右侧是修改框与调色板 / Pick a web element in DSH's sidebar browser, with the annotation panel and color picker on the right" src="assets/screenshots/01-picker-and-styles.png" />

<a id="zh"></a>

# dsh-element-ref · 元素引用

**简体中文** ｜ [English](#english)

**在 DSH 右栏浏览器里点一下网页元素，告诉模型「改这里」，它就知道改哪儿。**

平时改页面，最费劲的一步不是写那几行 CSS，而是跟模型说清楚「你说的是哪一块」。截图它靠猜，写选择器你靠数。

这个插件把「哪一块、现在长什么样、想改成什么」打包成上下文：点一下、写一句、发出去，模型拿到的是这一处的完整信息，改出来的就是你点的那块。

不用装浏览器扩展，也不用把整页代码贴进对话。

## 能做什么

- **点选**：右栏页面上点一下就带编号气泡，一页可以连着标好几处；也可以切到别的网页接着点，所有胶囊共用一套编号，一起发出去，模型能分清每一处各在哪个页面。
- **网页里的悬浮工具条**：开始点选后，网页底部会浮出一条小工具条，实时显示「正在批注 · 数量」。点眼睛收起或恢复页面上的编号和浮层；按住「看原始页面」暂时看没加标记的原样；拖左端六点可以挪位置；点垃圾桶清空这一轮的全部标注，点蓝色「发送」把这一轮一起发出去，点 × 退出点选（已确认的胶囊和标注都留着）。明暗外观自动跟随系统。
- **关掉拾取不丢标注**：再点一次地址栏的拾取按钮，或在页面里按 `Esc`，只是停下继续点选；页面上的编号会立刻收起，鼠标随便点，输入框里的胶囊、要求和样式都还在。再打开拾取，会按胶囊的序号把编号恢复出来，还能接着点，新编号接着往后排。
- **重开页面、重开应用都能找回编号**：没手动关掉拾取时，刷新或重新打开网页、切回那个标签，甚至退出 DSH 再打开，只要这一轮的胶囊还在，对应网页一打开就会按胶囊的序号把编号自动标回原处（只读、不挡鼠标）。手动关掉拾取后页面会保持干净，直到再次打开拾取才按胶囊恢复。元素找不到了，胶囊也还在，只跳过那一处。
- **编号不挡修改**：正在写评论的气泡、逐项调样式的面板、取色器和下拉菜单始终盖在编号上面；别的编号不会压住输入框，也不会拦截点在面板上的操作。
- **框选区域**：`Shift + 拖拽`，或者 `Shift + 点击` 把某块整个框进来。发出去时带一张整页截图，框选位置用蓝色虚线标出来——模型既看得到全局，也知道要改哪儿。单个元素的截图也会给它自己画一圈虚线框，鼠标悬停时那圈跟随框不会进图。
- **逐项调样式**：颜色、字体、字号、边距、边框、宽高……改完页面上立刻能看到，发送时这些改动作为 CSS 声明一起交给模型。
- **模型自己核对**：改完可以调 `element_ref_verify` 回页面重读，颜色和数值按语义比对，不用你肉眼盯。
- **图片直接给模型看**：点到 `<img>`、`<svg>` 或 `<canvas>` 时，模型读标注详情会直接收到这个元素的截图和属性，不用只靠标签名或 `alt` 猜图片里是什么。插件只送原图，不生成图片说明。
- **胶囊可回退**：输入框里的蓝色胶囊，右上角有小叉号；退格删掉也行，这一处选择就一起撤销。
- **不会留下孤零零的胶囊**：标注被删掉、那一处被撤销，或者已经发出去、取消掉时，输入框里对应的胶囊会在两秒左右自己消失，不用挨个手删。
- **点标注定位**：消息里的标注块、输入框里的胶囊，点一下就能回到页面那一处（自动打开右栏浏览器、滚动过去、描边闪一下）。
- **标签右键拾取**：右栏浏览器标签上右键，菜单里就有「拾取元素」，和地址行图标是同一个开关。

## 怎么用

1. 右栏打开你要改的页面。
2. 点地址行右边的「方框 + 指针」按钮，开始拾取；也可以右键右栏浏览器标签，选「拾取元素」。
3. 在页面上点元素（或 `Shift` 拖拽框一块），写一句要改什么，点 ✓。空的也能确认——位置本身就是信息；展开面板调样式时，先不写不调也能 ✓，胶囊会把「选中的是哪个元素」带给模型。面板和气泡浮在编号上面，照着面板里的字段改就行。
4. 胶囊会出现在输入框里，接着写你的话。想标别的地方，可以直接切到另一个网页接着点；想歇一下也可以先关掉拾取（再点一次按钮或按 `Esc`），页面上的编号立刻收起，已点的胶囊和要求都留着，再打开拾取会按胶囊恢复编号。
5. 把这一轮攒下的胶囊一起发出去：可以在输入框里写好后照常发送，也可以直接点网页底部工具条上的蓝色「发送」。模型改完，刷新页面看效果；没改对就再标一处，模型会接着之前的编号往后排。想重来就点工具条上的垃圾桶清空这一轮，点 × 则是退出点选、保留已确认的标注。

手势：

| 动作 | 效果 |
| --- | --- |
| `点击` | 选一个元素 |
| `Shift + 点击` / `Shift + 拖拽` | 框选一块区域 |
| `Alt + 点击` | 选中它的父级 |
| `Cmd` / `Ctrl + 点击` | 直接发出去，不弹气泡 |
| `Esc` | 停止点选（胶囊保留，页面上的编号立刻收起；正在写评论时先确认当前这一条） |

区域和整页批注没有样式面板（没有具体元素可调），只有评论框和 ✓。

## 安装

**npm（推荐）**

```bash
dsh plugin --profile web add dsh-element-ref
```

**离线 zip**

下载 [最新 Release](https://github.com/kanxue0201/dsh-element-ref/releases/latest) 里的 zip，解压后执行：

```bash
node scripts/install-into-profile.mjs
```

默认装进 `~/.dsh/profiles/desktop`；换 profile 用 `--profile`，想先看会改什么用 `--dry-run`。装完重启 DSH。

兼容 DSH 0.2.2 和 0.3.0：面板识别、打开标签的方式、本地接口的鉴权都按运行版本自动适配，装到哪个版本都能用。

**源码**

```bash
git clone https://github.com/kanxue0201/dsh-element-ref.git
cd dsh-element-ref
node scripts/install-into-profile.mjs
```

## 模型拿到什么

`element_ref_details` 返回 JSON，当前这一轮里一处一条（还没发出去的草稿，或者你刚发出去的那批）：

- 位置：`order`（胶囊上的编号，同一轮跨页面连续）、`ref`、`page`（所在网页）、`selector`、`tag`、`rect`、外层结构
- 内容：可见文本、HTML 快照（都截断）、20 个关键样式
- 来源：React / Vue / Svelte 的开发文件与行号（能拿到时）
- 你的输入：评论、面板里改过的项、对应的 CSS 声明
- 截图：`screenshot` 是页面截图在本机的路径。点选的 `img`、`svg`、`canvas` 另外会把元素特写保存为 DSH 附件，作为图片块直接附在工具结果里，每张图前标出对应的标注编号；行里的 `image` 给出是否附上以及格式、尺寸、字节数。插件不识别、不描述图片内容，`alt` 等页面原文照旧保留。取不到图时 `image.attached` 为 `false`，`image.error` 写明原因，属性仍照常返回。

模型能不能看到附图，取决于当前会话使用的模型是否支持图片输入；纯文本模型会收到 DSH 给出的占位说明。一轮里有多个图片标注时，附图按标注编号一起给出；只看某一条标注时只带那一张。

另外两个工具：

- `element_ref_resolve({ order | ref | selector })`：读某个选择器此刻的样子（临时摘掉预览样式，拿到的是页面真值）。传 `order` 或 `ref` 时，会自动去这条标注自己的网页上读；那个网页没开着就在右栏打开它。
- `element_ref_verify({ order | ref | selector, styles })`：回页面重读，逐项给出「期望 / 实际 / 是否通过」。用 `order` 或 `ref` 时会到对应的网页核对，所以一次发来多个页面的标注也能分别验证。
- 一轮里有多个页面时，数量多、编号或 `ref` 都能唯一认出其中一条；按编号找不到时会再去以前的轮次里找。

## 隐私

- 只跑在 `127.0.0.1`，每个请求先过宿主的准入检查，别的网页拿不到数据。
- 截图先写到系统临时目录；模型读取图片标注时，这张截图会存进本机 DSH 附件库并随工具结果交给当前会话的模型，由 DSH 的会话与模型提供方规则管理。插件自己不上传，也不写进工作区。
- 标注记录（页面地址、元素快照、评论与调整项）会保存在本机的 `~/.dsh/storages/element-ref/state.json`，只用来在重开页面或重开应用后按胶囊恢复编号；它不会上传，发出去之后的内容仍按 DSH 自己的会话记录管理。
- 卸载：删掉 profile 里的 `dependencies` 和 `bundles` 条目即可。

## 已知限制

- `file://` 页面和 CSP 很严的站点取不到页面脚本；跨域 iframe 只能选到 `<iframe>` 本身。
- 只支持桌面版：网页版 DSH 的右栏面板拿不到页面脚本，点图标会提示改用桌面版。
- 页面自己的 `!important` 可能锁住边框，这种情况会提示哪几边没生效。
- `element_ref_resolve` / `element_ref_verify` 读的是右栏里的那个网页，不是外部浏览器；传 `order` / `ref` 时读的是标注所在的网页，没有打开时会帮你在右栏打开。
- 目前只有直接点选的 `<img>`、`<svg>`、`<canvas>` 会作为图片交给模型；CSS 背景图、`<video>` 和整页/区域标注只带文本属性和截图路径。
- 退出应用再回来时，不会自动把上次标注的网页都打开；没手动关掉拾取的话，打开对应网页后才会按胶囊把编号画回去（只读、不挡鼠标）。手动关掉拾取后不再显示编号，重新打开拾取即可按胶囊恢复。页面改版后元素找不到了，胶囊仍在，但那一处不会再画标记。

## 反馈

用着不顺手、遇到 bug、或者想要什么功能，发邮件到 [1542120178@qq.com](mailto:1542120178@qq.com)，或者去仓库 [issues](https://github.com/kanxue0201/dsh-element-ref/issues) 提。

附一张截图和一句「我点了什么、期望看到什么」，我基本能直接定位。

## 开发

```bash
node scripts/check-bundle.mjs   # 插件清单自检
npm run smoke                   # 四套冒烟：宿主路由、界面半、页面脚本、多页整轮
```

改 `lib/*.js` 请用 `scripts/apply-edit.mjs`（先验证再原子替换，避免热重载读到半个文件，细节看脚本头注释）。`lib/index.js` 是宿主半，不热更，改完要把插件关掉再打开。

宿主半注册了一组本地路由（`/element-ref/*`）：拾取脚本、页面上报、草稿同步、指令下发、截图落盘、模型读取任务，统一在注册处过准入；清单在 `lib/index.js` 里搜 `/element-ref/`。

版本变化见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE)

---

<a id="english"></a>

# dsh-element-ref · Element Ref

**English** ｜ [简体中文](#zh)

**Click a web element in DSH's sidebar browser, tell the model “change this,” and it knows exactly where you mean.**

When you edit a page, the hardest part usually isn't writing those few lines of CSS — it's making it clear to the model which part you mean. With a screenshot, it has to guess. With a selector, you have to count elements yourself.

This plugin bundles “which element, what it looks like now, and what you want changed” into one piece of context: click, type a sentence, send it — and the model gets the full picture of that one spot, so the change lands on the element you clicked.

No browser extension to install, and no need to paste a whole page of code into the chat.

## What it does

- **Pick**: Click an element in the sidebar browser and it gets a numbered pin; you can mark several spots on one page in a row. You can also switch to another page and keep picking: every chip shares one numbering sequence, the whole set goes out together, and the model can tell which page each one is on.
- **A floating toolbar inside the page**: Once picking starts, a small toolbar appears at the bottom of the page and shows “正在批注 · N” (annotating · count) live. Click the eye to hide or bring back the numbers and overlays on the page; hold “看原始页面” (View original page) to see the page as it is without any marks; drag the six dots on the left to move the toolbar; click the trash can to clear every annotation in this round, click the blue “发送” (Send) to send the whole round together, or click × to exit picking (confirmed chips and annotations stay). Its light or dark look follows the system automatically.
- **Turn picking off without losing annotations**: Click the pick button in the address bar again, or press `Esc` in the page, and you're simply done picking: the numbers on the page hide right away, your mouse works normally again, and the chips, requests, and styles stay in the message box. Turn picking back on and the numbers are restored from the order of the chips; you can keep picking, and new numbers carry on where the last one left off.
- **Numbers come back after reopening a page or the app**: As long as you haven't turned picking off yourself, refresh or reopen the page, switch back to that tab, or even quit DSH and open it again — whenever the page opens, the numbers are drawn back onto their elements automatically, following the chips' order (read-only, never blocking the mouse). If you did turn picking off manually, the page stays clean until you turn picking on again, when the numbers are restored from the chips. If an element can no longer be found, its chip stays, and only that spot is skipped.
- **Numbers never get in the way of your edits**: The bubble you're writing in, the style panel, the color picker, and dropdown menus always sit above the numbers. Other numbers won't cover an input box or intercept clicks on a panel.
- **Select a region**: `Shift + drag`, or `Shift + click`, to box in a whole area. When sent, it comes with a full-page screenshot with the selected region marked by a blue dashed outline — the model sees the whole page and knows which part to change. A single element's screenshot also gets its own dashed outline, and the hover box that follows the mouse never ends up in the shot.
- **Adjust styles item by item**: Color, font, font size, margin, border, width and height... every change shows up on the page immediately, and when you send, these tweaks are handed to the model as CSS declarations.
- **The model checks its own work**: After making a change, it can call `element_ref_verify` to re-read the page and compare colors and values by meaning, so you don't have to check by eye.
- **Images go straight to the model**: When you pick an `<img>`, `<svg>`, or `<canvas>`, the model reading the annotation details receives a screenshot and the attributes of that element directly, instead of having to guess from a tag name or `alt` what the picture shows. The plugin sends only the original image; it doesn't generate image descriptions.
- **Chips can be undone**: Each blue chip in the message box has a small × in its top-right corner; deleting it with Backspace works too, and that pick is removed along with it.
- **No stray chips left behind**: When an annotation is deleted, its pick is undone, or the round has been sent or cancelled, the matching chip in the message box disappears on its own within about two seconds — no need to delete them one by one.
- **Click an annotation to jump to it**: Click an annotation block in the message or a chip in the message box to go back to that spot on the page (the sidebar browser opens, scrolls there, and flashes the outline).
- **Pick from the tab's context menu**: Right-click a sidebar browser tab and choose “拾取元素” (Pick element) from the menu — it's the same switch as the address bar icon.

## How to use

1. Open the page you want to change in the sidebar browser.
2. Click the “box + pointer” button on the right of the address bar to start picking. You can also right-click the sidebar browser tab and choose “拾取元素” (Pick element).
3. Click the element on the page (or `Shift`-drag to box in a region), write a sentence about what you want changed, and click ✓. You can confirm with an empty note — the location itself is information. If you open the panel to adjust styles, you can also click ✓ without writing or changing anything — the chip will still tell the model which element you picked. The panel and bubble float above the numbers, so just fill in the fields you see.
4. The chip appears in the message box, and you carry on writing. To mark something else, switch straight to another page and keep picking; when you want a break, turn picking off (click the button again or press `Esc`) — the numbers on the page hide immediately, and the chips and requests you've made stay. Turn picking on again and the numbers are restored from the chips.
5. Send everything you've gathered in this round together: write your message and send as usual, or click the blue “发送” (Send) on the toolbar at the bottom of the page. Once the model has made the changes, refresh the page to see them; if something isn't right, mark another spot, and the model carries on from the previous numbers. To start over, click the trash can on the toolbar to clear this round; click × to exit picking and keep the confirmed annotations.

Gestures:

| Action | What it does |
| --- | --- |
| `Click` | Pick an element |
| `Shift + click` / `Shift + drag` | Select a region |
| `Alt + click` | Pick the element's parent |
| `Cmd` / `Ctrl + click` | Send it right away, without opening the bubble |
| `Esc` | Stop picking (chips stay, numbers on the page hide immediately; if you're writing a comment, confirm that one first) |

Region and full-page annotations have no style panel (there's no specific element to adjust) — just a comment box and ✓.

## Install

**npm (recommended)**

```bash
dsh plugin --profile web add dsh-element-ref
```

**Offline zip**

Download the zip from the [latest release](https://github.com/kanxue0201/dsh-element-ref/releases/latest), unzip it, then run:

```bash
node scripts/install-into-profile.mjs
```

It installs into `~/.dsh/profiles/desktop` by default; use `--profile` for a different profile, or `--dry-run` to see what it would change first. Restart DSH after installing.

Works with DSH 0.2.2 and 0.3.0: panel detection, the way tabs are opened, and authentication for the local endpoints all adapt to the running version, so it works on either.

**From source**

```bash
git clone https://github.com/kanxue0201/dsh-element-ref.git
cd dsh-element-ref
node scripts/install-into-profile.mjs
```

## What the model gets

`element_ref_details` returns JSON, one entry per annotation in the current round (drafts you haven't sent yet, or the batch you just sent):

- **Location**: `order` (the number on the chip, continuous across pages in the same round), `ref`, `page` (which web page it's on), `selector`, `tag`, `rect`, and the ancestor structure
- **Content**: visible text, HTML snapshot (both truncated), 20 key styles
- **Source**: the React / Vue / Svelte dev file and line number, when available
- **Your input**: comments, the items you changed in the panel, and the matching CSS declarations
- **Screenshots**: `screenshot` is the local path of the page screenshot. A picked `img`, `svg`, or `canvas` also has its close-up saved as a DSH attachment and attached directly to the tool result as an image block, with the matching annotation number marked above each image; `image` on the entry says whether it was attached, plus its format, dimensions, and byte count. The plugin doesn't recognize or describe what's in the image; original page text such as `alt` is kept as usual. If the image can't be captured, `image.attached` is `false`, `image.error` gives the reason, and the attributes are still returned as usual.

Whether the model can see the attached images depends on whether the model in the current session supports image input; text-only models get a placeholder note from DSH. When a round has several image annotations, the images are attached together in annotation-number order; when a single annotation is read, only that one image comes with it.

Two more tools:

- `element_ref_resolve({ order | ref | selector })`: reads what a selector looks like at this moment (temporarily stripping preview styles, so you get the page's real values). When you pass `order` or `ref`, it reads on that annotation's own page automatically — if the page isn't open, it opens it in the sidebar.
- `element_ref_verify({ order | ref | selector, styles })`: goes back to the page and re-reads it, giving you expected / actual / pass or fail for each item. With `order` or `ref`, it checks on the matching page, so annotations from several pages sent in one go can each be verified.
- In a round that has several pages, an `order` or a `ref` uniquely identifies any one entry, however many there are; if a number isn't found, it looks again in earlier rounds.

## Privacy

- It runs on `127.0.0.1` only, and every request goes through the host's admission check first; other web pages can't reach the data.
- Screenshots are written to the system temporary folder first; when the model reads an image annotation, the screenshot is saved to the local DSH attachment store and handed to the current session's model along with the tool result, under DSH's own session and model-provider rules. The plugin itself doesn't upload anything or write into your workspace.
- Annotation records (page URL, element snapshot, comments, and adjustments) are saved locally in `~/.dsh/storages/element-ref/state.json`, used only to restore numbers from your chips after a page or the app is reopened. They aren't uploaded; once sent, the content is governed by DSH's own session records.
- Uninstalling: just remove the plugin's entries from `dependencies` and `bundles` in the profile.

## Known limitations

- `file://` pages and sites with a strict CSP don't let the page script run; inside a cross-origin iframe you can only pick the `<iframe>` itself.
- Desktop only: the right sidebar in the web version of DSH can't run page scripts, and clicking the icon will tell you to use the desktop version.
- A page's own `!important` can hold a border in place; when that happens, it tells you which sides didn't take effect.
- `element_ref_resolve` / `element_ref_verify` read the page in the sidebar, not in an external browser; with `order` / `ref`, they read the annotation's own page, and open it in the sidebar if it isn't open.
- Right now only directly picked `<img>`, `<svg>`, and `<canvas>` elements are passed to the model as images; CSS background images, `<video>`, and full-page or region annotations only come with text attributes and a screenshot path.
- When you quit the app and come back, it won't reopen all the pages you annotated last time. If you didn't turn picking off yourself, the numbers are drawn back from your chips once each page is opened (read-only, never blocking the mouse). If you turned picking off manually, the numbers stay hidden; turn picking on again and they're restored from the chips. If a page was redesigned and an element can't be found, the chip stays, but that spot no longer gets a mark.

## Feedback

If something feels awkward, you've hit a bug, or there's a feature you want, email [1542120178@qq.com](mailto:1542120178@qq.com), or open an [issue](https://github.com/kanxue0201/dsh-element-ref/issues) on the repo.

A screenshot plus one line — “what I clicked, what I expected to see” — is usually all I need to find the problem right away.

## Development

```bash
node scripts/check-bundle.mjs   # plugin manifest self-check
npm run smoke                   # four smoke suites: host routes, UI half, page script, multi-page round
```

When editing `lib/*.js`, use `scripts/apply-edit.mjs`: it validates first and then replaces the file atomically, so a hot reload can't read half a file (see the comment at the top of the script for details). `lib/index.js` is the host half and doesn't hot reload — disable and re-enable the plugin after changing it.

The host half registers a set of local routes (`/element-ref/*`): picker script, page reports, draft sync, command dispatch, screenshot saving, and model read jobs — all of them pass the admission check at the point where they're registered. Search `/element-ref/` in `lib/index.js` for the list.

Version history is in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
