<img width="720" alt="在 DSH 右栏的网页上点选元素：弹出写要求的面板，还能顺便调颜色和样式 / Pick an element in DSH's sidebar browser: the request panel opens, with live style controls like color" src="assets/screenshots/01-picker-and-styles.png" />

<a id="zh"></a>

# dsh-element-ref · 元素引用

**简体中文** ｜ [English](#english)

**在 DSH 的右栏浏览器里点一下网页元素，告诉模型「改这里」，它就知道改哪儿。**

Element Ref 是 DeepSeek Harness（DSH）的网页元素点选插件。改网页时，不用再截图圈位置，也不用自己写选择器：点一下要改的标题、按钮或图片，写一句想怎么改，发出去。模型拿到的是这一处的文字、样式、HTML、源码线索和截图，改的就是你点的那一块。

## 核心功能

- **点哪改哪**：在右栏网页上点选任意元素，自动带上选择器、当前样式、文字和截图。`Shift` 拖拽可以框选一整块区域，`Alt` 点击选父级。
- **多处、跨页一起标**：一页连选自动编号；同一轮换到别的网页接着点，编号往后接着排，所有标注一起发给模型，各自记得来自哪个页面。
- **图片直接给模型看**：点到 `<img>`、`<svg>` 或 `<canvas>`，元素截图和属性一起进入模型上下文，不用只靠标签名和 `alt` 猜（模型需要支持图片输入）。
- **当场调样式，改完能核对**：颜色、字号、边距、边框等改了立刻预览，改动随消息以 CSS 交给模型；模型可以调 `element_ref_verify` 回页面重读，逐项核对期望值和实际值。
- **网页里的批注工具条**：开始点选后，页面底部浮出工具条，实时显示这一轮标了几处；可暂隐标记、按住对照原始页面，也可以点蓝色「发送」把整轮一起发出去。

## 安装

推荐从插件市场安装，全程点鼠标，不用打开终端。

1. 打开 DeepSeek Harness，点左侧边栏的「插件市场」。
2. 搜索 `Element Ref` 或 `dsh-element-ref`，打开插件卡片，点「安装」并确认。
3. 按提示重启 DSH——完全退出再重新打开。之后在右栏浏览器打开网页，地址行右侧会出现「方框 + 指针」按钮。

> 侧边栏里没有「插件市场」？打开「插件」页，在顶部切到「插件市场」；或者点「添加插件」→「安装第三方插件」，输入 `dsh-element-ref`，点「安装」。
>
> 装完没看到按钮？确认插件已经安装并启用，然后完全退出 DSH 再打开——只刷新页面通常不够。

<details>
<summary><strong>其他安装方式</strong>（命令行 / 离线 ZIP）</summary>

**命令行**（适合习惯终端的用户；`<profile>` 换成你实际在用的 profile）：

```bash
dsh plugin --profile <profile> add dsh-element-ref
```

装完重启 DSH。桌面版由应用自己管理插件，优先用上面的应用内安装。

**离线 ZIP**（需要 Node.js 20 或更高版本）：到 [最新 Release](https://github.com/kanxue0201/dsh-element-ref/releases/latest) 下载 zip，解压后在该目录运行：

```bash
node scripts/install-into-profile.mjs
```

默认装进 desktop profile；其他 profile 用 `--profile <profile 目录>` 指定。装完重启 DSH。

</details>

需要桌面版 DSH 0.2.0-rc.2 或更高版本（0.2.2 与 0.3.0 已适配）。

## 怎么用

1. 在 DSH 右栏浏览器里打开你要改的网页。
2. 点地址行右侧的「方框 + 指针」按钮（也可以右键右栏的浏览器标签，选「拾取元素」）。
3. 点页面上要改的元素。写一句想怎么改，点 ✓；不写直接 ✓ 也可以，位置本身就是信息。按住 `Shift` 拖动可以框选区域。
4. 确认后，输入框里会出现对应的蓝色标记。继续点下一处，或者切到别的网页接着点；最后写下你的要求正常发送，也可以直接点网页底部工具条上的蓝色「发送」，把这一轮标好的一起发出去。
5. 模型改完后刷新页面看效果。不满意就再标一处，模型会接着之前的编号往后排。

点「方框 + 指针」再收起，或按 `Esc`，只是停止继续点选：输入框里的标记和备注都还在。页面底部的工具条可以暂隐标记、按住看原始页面、拖动位置、清空本轮或退出点选。

## 注意事项

- **只支持桌面版 DSH，在右栏里用**：网页版 DSH 的右栏是嵌入窗口，拿不到页面脚本，用不了。它也不是浏览器扩展，读不到外部 Chrome / Edge 的窗口。本地 `file://` 文件和 CSP 很严格的网页可能取不到页面脚本；跨域 iframe 只能选到 `<iframe>` 本身。
- **它负责把「改哪儿」说清楚**：不会自己修改页面，真正动代码的是模型。改完刷新看结果，没改对就再标一处。
- **图片标注看模型**：只有直接点选的 `<img>`、`<svg>`、`<canvas>` 会把截图交给模型；CSS 背景图、视频、整页或区域标注只带文字属性和截图路径。模型不支持图片输入时，只会收到文字占位说明。
- **内容怎么流转**：插件只在本机 `127.0.0.1` 上监听，不向自己的服务器上传页面。标注记录存在本机 `~/.dsh/storages/element-ref/state.json`，用来在刷新或重启后把编号标回原处；你发送后，内容进入当前对话，并按 DSH 自己的会话与模型提供方规则处理。
- **更新或卸载**：在插件市场的「已安装」里操作，然后按提示重启 DSH。

## 了解更多

- 官网与教程：[element-ref.com](https://element-ref.com/) · [安装与升级](https://element-ref.com/docs/install/) · [改对一个元素](https://element-ref.com/docs/edit-one-element/) · [跨页点选与图片标注](https://element-ref.com/docs/multi-page-and-images/)
- 遇到问题或想要新功能：[GitHub Issues](https://github.com/kanxue0201/dsh-element-ref/issues) 或邮件 [1542120178@qq.com](mailto:1542120178@qq.com)
- 更新记录：[CHANGELOG.md](CHANGELOG.md) · 许可证：[MIT](LICENSE)

---

<a id="english"></a>

# dsh-element-ref · Element Ref

**English** ｜ [简体中文](#zh)

**Click an element in DSH's sidebar browser, tell the model “change this,” and it knows exactly where you mean.**

Element Ref is a web-element picker for DeepSeek Harness (DSH). You no longer need to circle areas on screenshots or write selectors by hand: click the heading, button, or image you want changed, say what you want in a sentence, and send. The model gets that spot's text, styles, HTML, source clues, and screenshot — so the change lands on the element you clicked.

## What it does

- **Point and change**: Click any element in the sidebar browser. Your pick comes with its selector, current styles, text, and a screenshot. `Shift`+drag selects a whole region; `Alt`+click picks the parent element.
- **Pick several spots, even across pages**: Multiple picks on one page are numbered automatically. Switch to another page in the same round and the numbers carry on; every annotation goes to the model together and remembers which page it came from.
- **Images go straight to the model**: Pick an `<img>`, `<svg>`, or `<canvas>` and its screenshot and attributes enter the model's context — no guessing from a tag name or `alt` (the model needs image input).
- **Tweak styles live, verify the result**: Change color, font size, margin, border, and more with an instant preview. The edits go to the model as CSS. The model can call `element_ref_verify` to re-read the page and check expected vs. actual values item by item.
- **An annotation bar inside the page**: When picking starts, a bar appears at the bottom of the page showing how many spots are marked in this round. Hide the marks, hold to compare with the original page, or click the blue **发送** (Send) to send the whole round at once.

## Install

The recommended route is the plugin market — point and click, no terminal.

1. Open DeepSeek Harness and click **插件市场** (Plugin Market) in the left sidebar.
2. Search for `Element Ref` or `dsh-element-ref`, open the plugin card, click **安装** (Install), and confirm.
3. Restart DSH as prompted: quit it completely and open it again. Then open a page in the right sidebar browser — the **box + pointer** button is at the right end of the address bar.

> Don't see **插件市场** in the sidebar? Open **插件** (Plugins) and switch to its Plugin Market tab, or click **添加插件** (Add plugin) → **安装第三方插件** (Install third-party plugin), type `dsh-element-ref`, and click **安装**.
>
> Installed but can't see the button? Make sure the plugin is installed and enabled, then quit DSH completely and open it again — a page refresh alone is usually not enough.

<details>
<summary><strong>Other ways to install</strong> (command line / offline ZIP)</summary>

**Command line** (if you prefer a terminal; replace `<profile>` with the profile you actually use):

```bash
dsh plugin --profile <profile> add dsh-element-ref
```

Restart DSH when it finishes. On desktop, the app manages its own plugins, so use the in-app route above.

**Offline ZIP** (requires Node.js 20 or newer): download the zip from the [latest release](https://github.com/kanxue0201/dsh-element-ref/releases/latest), unzip it, and run this in that folder:

```bash
node scripts/install-into-profile.mjs
```

It installs into the desktop profile by default; use `--profile <profile directory>` for another profile. Restart DSH after installing.

</details>

Requires desktop DSH 0.2.0-rc.2 or newer (0.2.2 and 0.3.0 are supported).

## How to use

1. Open the page you want to change in DSH's right sidebar browser.
2. Click the **box + pointer** button at the right end of the address bar. (Or right-click the sidebar browser tab and choose **拾取元素** / Pick element.)
3. Click the element you want changed. Type a sentence about what you want, then click ✓. You can also confirm with nothing written — the location itself is information. Hold `Shift` and drag to select a region.
4. After confirming, a blue chip for that spot appears in the message box. Keep picking more spots, or switch to another page and keep going, then write your request and send as usual. You can also click the blue **发送** (Send) on the page's bottom bar to send this round's picks together.
5. When the model has made the change, refresh the page to see it. If something isn't right, mark another spot and the model carries on from the previous numbers.

Clicking the **box + pointer** button again, or pressing `Esc`, only stops adding new picks: the chips and notes in the message box stay. The bottom bar can hide marks, show the original page while held, move out of the way, clear the round, or exit picking.

## Good to know

- **Desktop DSH only, inside its sidebar browser**: web-version DSH embeds the sidebar in a window without page-script access, so it won't work there. It's not a browser extension either, and can't see external Chrome or Edge windows. Local `file://` pages and sites with a strict CSP may not run the page script; inside a cross-origin iframe you can only pick the `<iframe>` itself.
- **It makes “where to change” clear**: Element Ref doesn't edit the page itself — the model does the actual coding. Refresh to see the result; if it missed, mark the spot again.
- **Image annotations depend on the model**: only a directly picked `<img>`, `<svg>`, or `<canvas>` sends its screenshot to the model; CSS background images, video, and full-page or region annotations carry text attributes and a screenshot path only. Text-only models receive a text placeholder instead.
- **How your content flows**: the plugin listens only on local `127.0.0.1` and doesn't upload pages to a server of its own. Annotation records live on your machine at `~/.dsh/storages/element-ref/state.json` and are used to restore the numbers after a refresh or restart. Once you send, the content enters the current conversation and follows DSH's session and model-provider rules.
- **Update or uninstall**: do it from **已安装** (Installed) in the plugin market, then restart DSH as prompted.

## Learn more

- Website and guides: [element-ref.com](https://element-ref.com/) · [Install and upgrade](https://element-ref.com/en/docs/install/) · [Edit one element](https://element-ref.com/en/docs/edit-one-element/) · [Multi-page picks and images](https://element-ref.com/en/docs/multi-page-and-images/)
- Found a bug or want a feature? [GitHub Issues](https://github.com/kanxue0201/dsh-element-ref/issues) or email [1542120178@qq.com](mailto:1542120178@qq.com).
- Changelog: [CHANGELOG.md](CHANGELOG.md) · License: [MIT](LICENSE)
