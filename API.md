# Open Mubu 0.7 接入说明

## 选择入口

- AI 对话使用 [jc-mindmap-latest](skills/jc-mindmap-latest/SKILL.md)。AI 先读正文，再将精简的大纲交给 Open Mubu。网页与命令行都不会自行调用模型。
- 自动化脚本用 CLI，输入 Markdown 或 JSON，输出 PNG、SVG 或可编辑的 HTML。
- Node.js 项目直接调用 SDK。连续出图可以复用同一个进程。
- 支持本地 stdio 的 AI 客户端可以选用 MCP。只提供内存出图，不开放笔记路径和文件写入。

## 本机安装

在解压后的源码根目录执行。需要 Node.js 20 或更高版本，系统需有可用的中文字体。

```sh
npm ci --ignore-scripts
npm run build
node scripts/cli.cjs render examples/导图用法.md 导图用法.png
```

网页编辑器打开 dist/open-mubu.html 即可使用。需要管理 Markdown 文件夹时，在桌面 Chrome 中打开 `npm start` 输出的本机地址。

想把 Skill 独立复制到 AI 工具中，设置该客户端的 `JC_MINDMAP_HOME` 为源码根目录。使用仓库内置入口时会自动定位项目。

```sh
node skills/jc-mindmap-latest/scripts/draw.cjs < examples/旅行摄影.md
```

如果系统缺少中文字体，可以把环境变量 `JC_MINDMAP_FONT` 设为本机可读的中文字体文件。SVG 阅读端仍需支持中文字体。不同系统、字体、窗口大小可能改变字宽和换行。

## CLI

CLI 和 SDK 默认保留普通模式。命令行可加 `--reading numbered`、`--reading guided` 或 `--reading plain`，SDK 传入同名 reading 选项。Skill 和 MCP 默认 numbered。MCP 支持 numbered 和 plain，逐步交互需导出 HTML。引导模式下的静态输出等同序号模式。

```sh
node scripts/cli.cjs render examples/旅行摄影.md 逐步阅读.html --reading guided
```

从项目目录运行。使用本地 npm 安装包的项目可以通过 node_modules/.bin/open-mubu 调用同一入口。

```sh
node scripts/cli.cjs render examples/旅行摄影.md 旅行.png --scale 2
node scripts/cli.cjs render examples/旅行摄影.md 旅行.svg --theme 海蓝 --layout both
node scripts/cli.cjs render - 旅行.html < examples/旅行摄影.md
```

- 布局可选 right、left、both。默认向右。
- 配色可选暖纸、素页、墨稿、松石、海蓝、秋林、雁皮、焦点、深潜。
- PNG 倍率为 1 到 4，默认 3。长边上限 8192 像素，面积约 2400 万像素以内。大图优先选 SVG。
- render 拒绝覆盖已有文件。文件名中的空格需用引号保护。

## 笔记关联与更新

下列例子假定目标笔记已经存在。先让 AI 阅读原文，提炼出一份单独的大纲。只保存配图时执行第一条。需要插在唯一标题下时改用第二条。两条都执行会新增两张图。

```sh
node scripts/cli.cjs link 大纲.md 旅行计划.md
node scripts/cli.cjs link 大纲.md 旅行计划.md --after "拍摄顺序"
```

默认仅在笔记同级 assets 新增 PNG 和 .jcmap.json，输出 JSON 包含 image、source、markdown、inserted、updated。加 --end 追加到文末。--after 匹配唯一的 Markdown 井号标题，参数不含井号，插入点紧跟标题。重复标题、未找到标题均停止写入。段落位置可从网页选择。

更新时沿用第一次返回的 source 路径。下面的文件名是示例，使用时替换为真实路径。

```sh
node scripts/cli.cjs link 修订大纲.md 旅行计划.md --update "./assets/旅行摄影-123456789abc.jcmap.json"
```

- 更新前核对原笔记、旧 PNG 的摘要和图源。若 PNG 被另外编辑，先另存或核对。更新沿用文件名和布局，结构变化时重新展开。已引用的同一文件不会重复插入，原图片说明文字保留。
- 每次新增独立生成一组文件。更新已有图时务必指定 --update。执行前先读当前图源，保留人工编辑。重要资料应有独立备份。
- 桌面端在「知识库设置」中刷新目录。若有「配图已变更」，可打开磁盘新版并保留原来的网页草稿。

## Node.js SDK

本机安装 tgz 后使用 `require('open-mubu')`。源码根目录改用 `require('.')`。

```js
const {render, parse, stringify} = require('open-mubu')
const fs = require('node:fs')
const tree = parse('# 拍摄计划\n## 出发前\n- 确认天气\n## 到现场\n- 先拍全景')
const png = render(tree, {format: 'png', theme: '暖纸', layout: 'right', scale: 2})
fs.writeFileSync('拍摄计划.png', png, {flag: 'wx'})
console.log(stringify(tree))
```

render 同步返回 PNG Buffer、SVG 字符串或 HTML 字符串。接受 Markdown 大纲、树对象或 JSON 文本。输入限制为 500 个节点、18 层、每项 240 个字符。批量任务注意控制并发和内存。

## MCP 本地接入

在支持 stdio 的客户端中配置启动命令。将示例路径替换成该项目的绝对路径。各客户端配置字段可能不同。

```json
{
  "mcpServers": {
    "open-mubu": {
      "command": "node",
      "args": ["/path/to/open-mubu/scripts/cli.cjs", "mcp"]
    }
  }
}
```

工具名为 `render_mindmap`。示例参数如下。

```json
{
  "outline": "# 拍摄计划\n## 出发前\n- 确认天气\n## 到现场\n- 先拍全景",
  "theme": "暖纸",
  "format": "png",
  "scale": 2,
  "layout": "right"
}
```

本地服务只实现 [MCP 2025-11-25 的工具调用](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)和初始化所需的 stdio 消息。PNG 作为图像返回，SVG 作为文字返回。倍率支持 1、2、3，默认 2。大纲上限 131072 个字符，消息上限约 1 MB，原始输出上限 8 MB。不给客户端提供文件系统工具。无需打开网页或监听网络端口。

## 渲染方式和实测

网页用 Mind Elixir 做交互排版，导出时读取可见节点的实际位置。CLI、SDK 和 MCP 用同一套独立排版算法，先测字和计算子树高度，再画线和文字。两种方式复用大纲解析、配色、直角连线和导出尺寸限制。换行、留白和字体可能不同，需要与网页当前画面一致时从网页导出。

2026-12-14 在一台 Apple Silicon Mac 上用 Node.js 25.2.1，交替启动两个版本的 render.cjs 进程，各 6 次。从标准输入读取同一个 [旅行摄影](examples/旅行摄影.md) 大纲。计时从启动进程到写完 PNG。未计入原文阅读、模型推理和聊天显示时间。

- 0.4.0 使用无头 Chrome，三倍 PNG 为 2757 × 1875。六次耗时为 879、762、736、915、779、779 毫秒，中位数 779 毫秒。
- 0.5.0 本地绘制，三倍 PNG 为 2274 × 1611。六次耗时为 226、236、228、234、241、228 毫秒，中位数 231 毫秒。

这次比较的是两版的默认输出。新版图片像素总量较少，数据不能单独归因于去掉浏览器，也不代表每台机器的速度。
