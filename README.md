<img width="720" alt="在 DSH 右栏浏览器里点选网页元素，右侧是修改框与调色板" src="assets/screenshots/01-picker-and-styles.png" />

# dsh-element-ref · 元素引用

**在 DSH 右栏浏览器里点一下网页元素，告诉模型「改这里」，它就知道改哪儿。**

平时改页面，最费劲的一步不是写那几行 CSS，而是跟模型说清楚「你说的是哪一块」。截图它靠猜，写选择器你靠数。

这个插件把「哪一块、现在长什么样、想改成什么」打包成上下文：点一下、写一句、发出去，模型拿到的是这一处的完整信息，改出来的就是你点的那块。

不用装浏览器扩展，也不用把整页代码贴进对话。

## 能做什么

- **点选**：右栏页面上点一下就带编号气泡，一页可以连着标好几处。
- **框选区域**：`Shift + 拖拽`，或者 `Shift + 点击` 把某块整个框进来。发出去时带一张整页截图，框选位置用蓝色虚线标出来——模型既看得到全局，也知道要改哪儿。
- **逐项调样式**：颜色、字体、字号、边距、边框、宽高……改完页面上立刻能看到，发送时这些改动作为 CSS 声明一起交给模型。
- **模型自己核对**：改完可以调 `element_ref_verify` 回页面重读，颜色和数值按语义比对，不用你肉眼盯。
- **胶囊可回退**：输入框里的蓝色胶囊，右上角有小叉号；退格删掉也行，这一处选择就一起撤销。
- **点标注定位**：消息里的标注块、输入框里的胶囊，点一下就能回到页面那一处（自动打开右栏浏览器、滚动过去、描边闪一下）。
- **标签右键拾取**：右栏浏览器标签上右键，菜单里就有「拾取元素」，和地址行图标是同一个开关。

## 怎么用

1. 右栏打开你要改的页面。
2. 点地址行右边的「方框 + 指针」按钮，开始拾取；也可以右键右栏浏览器标签，选「拾取元素」。
3. 在页面上点元素（或 `Shift` 拖拽框一块），写一句要改什么，点 ✓。空的也能确认——位置本身就是信息。
4. 胶囊会出现在输入框里，接着写你的话，正常发送。
5. 模型改完，刷新页面看效果；想继续标下一处，再点一次那个元素就行。

手势：

| 动作 | 效果 |
| --- | --- |
| `点击` | 选一个元素 |
| `Shift + 点击` / `Shift + 拖拽` | 框选一块区域 |
| `Alt + 点击` | 选中它的父级 |
| `Cmd` / `Ctrl + 点击` | 直接发出去，不弹气泡 |
| `Esc` | 退出拾取 |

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

`element_ref_details` 返回 JSON，一处一条：

- 位置：`selector`、`tag`、`rect`、外层结构
- 内容：可见文本、HTML 快照（都截断）、20 个关键样式
- 来源：React / Vue / Svelte 的开发文件与行号（能拿到时）
- 你的输入：评论、面板里改过的项、对应的 CSS 声明
- 截图：区域 / 元素 / 整页都给一张带框的整页图；`img`、`svg`、`canvas` 另附一张元素特写

另外两个工具：

- `element_ref_resolve({ selector })`：读某个选择器此刻的样子（临时摘掉预览样式，拿到的是页面真值）。
- `element_ref_verify({ order | ref | selector, styles })`：回页面重读，逐项给出「期望 / 实际 / 是否通过」。

## 隐私

- 只跑在 `127.0.0.1`，每个请求先过宿主的准入检查，别的网页拿不到数据。
- 截图只写进系统临时目录，不进工作区、不上传。
- 页面内容只在你按发送时进入对话，不落盘。
- 卸载：删掉 profile 里的 `dependencies` 和 `bundles` 条目即可。

## 已知限制

- `file://` 页面和 CSP 很严的站点取不到页面脚本；跨域 iframe 只能选到 `<iframe>` 本身。
- 只支持桌面版：网页版 DSH 的右栏面板拿不到页面脚本，点图标会提示改用桌面版。
- 页面自己的 `!important` 可能锁住边框，这种情况会提示哪几边没生效。
- `element_ref_resolve` / `element_ref_verify` 读的是右栏那个页面，不是外部浏览器。

## 反馈

用着不顺手、遇到 bug、或者想要什么功能，发邮件到 [1542120178@qq.com](mailto:1542120178@qq.com)，或者去仓库 [issues](https://github.com/kanxue0201/dsh-element-ref/issues) 提。

附一张截图和一句「我点了什么、期望看到什么」，我基本能直接定位。

## 开发

```bash
node scripts/check-bundle.mjs   # 插件清单自检
npm run smoke                   # 三套冒烟：宿主路由、界面半、页面脚本
```

改 `lib/*.js` 请用 `scripts/apply-edit.mjs`（先验证再原子替换，避免热重载读到半个文件，细节看脚本头注释）。`lib/index.js` 是宿主半，不热更，改完要把插件关掉再打开。

宿主半注册了一组本地路由（`/element-ref/*`）：拾取脚本、页面上报、草稿同步、指令下发、截图落盘、模型读取任务，统一在注册处过准入；清单在 `lib/index.js` 里搜 `/element-ref/`。

版本变化见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE)
