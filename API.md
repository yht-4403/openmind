# openmind 0.9 接入说明

## 选择入口

- AI 对话使用 [jc-mindmap-latest](skills/jc-mindmap-latest/SKILL.md)。AI 先读正文，再将精简的大纲交给 openmind。网页与命令行都不会自行调用模型。
- 自动化脚本用 CLI，输入 Markdown 或 JSON，输出 PNG、SVG 或可编辑的 HTML。
- Node.js 项目直接调用 SDK。连续出图可以复用同一个进程。
- 支持本地 stdio 的 AI 客户端可以选用 MCP。可返回静态图或带交互界面的只读快照，不开放笔记路径和文件写入。
- 在 Codex 中连续改同一张图，使用[本机会话面板](#本机会话面板)。它独立于 MCP，按需启动。

[关系图接入指南](DIAGRAMS.md)包含六类图、`show_diagram`、稳定 ID、离线修改和跨平台导出。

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

## 让 AI 生成大纲

- 在离线编辑器中使用「粘贴大纲 → 让 AI 帮我写大纲」。面板目录里可用 `./zhitu prompt` 查看直述讲解指令，`./zhitu prompt brief` 查看精简提纲指令。
- MCP 通过 `prompts/list` 提供大纲指令 `write_outline` 和节点排版指令 `write_html`。后者无需参数，与 `./zhitu prompt html` 返回同一份指令，适用于本机面板。向 `prompts/get` 传入 `{"name":"write_outline","arguments":{"style":"direct"}}`，可选 `direct` 和 `brief`。这些指令只供 AI 参考，渲染器按原文绘制。
- 默认先写主题，再写条件或区别。最末一级用一两句话解释操作结果或举例。已有文本和用户手改内容保留原样。

## CLI

CLI 和 SDK 默认保留普通模式。命令行可加 `--reading numbered`、`--reading guided` 或 `--reading plain`，SDK 传入同名 reading 选项。Skill 和 MCP 默认 numbered。静态工具 render_mindmap 支持 numbered 和 plain，交互工具 show_mindmap 和本机面板还支持 guided。引导模式下的静态输出等同序号模式。

```sh
node scripts/cli.cjs render examples/旅行摄影.md 逐步阅读.html --reading guided --number-depth 3 --guide branches
```

序号深度 `--number-depth` 取 0 到 17，0 关闭编号，默认在前三级为有多个同级项的节点编号。每组单项省略序号和占位。聚焦单个节点时保留它在原图里的序号。引导范围 `--guide` 支持 `branches`（一级主题和有子项的分支）、`nodes`（默认，每个节点）或 1 到 17（前几级）。SDK、交互 MCP 工具和面板建图使用 `numberDepth` 和 `guide`，静态 MCP 工具只用 `numberDepth`。已有面板在「阅读」中更改个人设置，内容更新时保留选择。

从项目目录运行。使用本地 npm 安装包的项目可以通过 `node_modules/.bin/openmind` 调用，原来的 `open-mubu` 命令仍可用。

```sh
node scripts/cli.cjs render examples/旅行摄影.md 旅行.png --scale 2
node scripts/cli.cjs render examples/旅行摄影.md 旅行.svg --theme 海蓝 --layout both
node scripts/cli.cjs render - 旅行.html < examples/旅行摄影.md
```

- 布局可选 right、left、both。默认向右。
- 配色默认使用素页，还可选暖纸、墨稿、松石、海蓝、秋林、雁皮、焦点、深潜。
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

只需要右侧面板时可直接看[面板入门](PANEL.md)。需要静态工具或试验消息内交互时，在完整源码根目录运行下列命令。先安装 Node.js 与 Codex CLI。命令使用当前目录的绝对路径，移动目录后需更新配置。

```sh
npm ci --ignore-scripts --omit=dev
codex mcp add open-mubu -- "$(command -v node)" "$PWD/scripts/cli.cjs" mcp
codex mcp get open-mubu
```

使用已注册的服务时跳过添加。若本机有同名服务，请先核对命令，避免覆盖现有配置。卸载本次注册的服务可执行 `codex mcp remove open-mubu`。是否能显示交互界面取决于宿主。参阅 [Codex MCP 说明](https://developers.openai.com/codex/mcp/)。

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

静态工具 `render_mindmap` 接受以下参数。

```json
{
  "outline": "# 拍摄计划\n## 出发前\n- 确认天气\n## 到现场\n- 先拍全景",
  "theme": "暖纸",
  "format": "png",
  "scale": 2,
  "layout": "right"
}
```

服务通过 stdio 支持 [MCP 工具调用](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)和界面资源读取。PNG 作为图像返回，SVG 作为文字返回。倍率支持 1、2、3，默认 2。大纲上限 131072 个字符，消息上限约 1 MB，原始输出上限 8 MB。不给客户端提供文件系统工具。无需打开网页或监听网络端口。

### 聊天消息中的只读思维导图

用同一个 stdio 服务调用 `show_mindmap`。参数是 `outline`、可选的 `mapId` 和 `reading`。每次调用返回一份独立的第 1 版快照，缺省生成图 ID。即使两次指定同一图 ID，旧消息也不会跟着更新。

- 工具声明 `_meta.ui.resourceUri`。服务启动时把界面及其依赖一起装入内存，按内容摘要生成资源地址。宿主读取该地址，旧地址 `ui://jc-mindmap/view-v1.html` 也可用。资源类型为 `text/html;profile=mcp-app`。界面按 [MCP Apps 规范](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx)完成握手，从工具结果接收树，无需访问外部资源。
- 工具返回标题和一级分支摘要，完整数据在 `structuredContent` 中。原始协议结果的 `_meta.uiAdvertised` 仅表示客户端在初始化时是否声明该界面类型。
- 在聊天卡片里，滚轮或触控板上下滚动可阅读长图。短图或长图滚到边界时，外层聊天能否接着滚动取决于宿主。按住 Ctrl 或 ⌘ 滚动、点击加减按钮都可以缩放。右侧面板的向右逻辑树仍用滚轮缩放。
- 卡片按内容向宿主申请 420 到 720 像素的高度。宿主指定固定高度或更小的上限时，以宿主为准。展开分支可以加高卡片，收起时保留高度和阅读位置。宿主声明支持全屏时，点“全屏”可申请放大，点“退出全屏”回到对话。
- 复测时先在 [Codex MCP 设置](https://developers.openai.com/codex/mcp/)确认服务已连接。若工具列表仍旧，重载这一个 MCP 服务。用两条分支调用 `show_mindmap`，在原消息里点折叠按钮和下一分支。单有调用成功、资源可读或浏览器测试通过，都无法确认聊天消息已显示交互图。[OpenAI 的界面接入说明](https://developers.openai.com/plugins/build/chatgpt-ui)介绍了兼容宿主的显示机制。

## 本机会话面板

首次使用可按[面板入门](PANEL.md)运行 `./zhitu coffee` 看配图和问答，命令默认只返回附件摘要。图 ID 为 `coffee`。另有 `./zhitu tutorial` 和 `./zhitu demo`，分别打开 openmind 入门和旅行摄影。标准版、轻量版和源码都可以从根目录运行 `./zhitu`。标准版使用包内独立的 Node.js，另两个版本复用本机 Node.js 20 或更新版本。源码中 `node scripts/cli.cjs panel` 也支持相同子命令。普通终端需要显式传入会话名，下面的例子假设 Codex 已设置对话环境变量。

在项目根目录执行。Codex 本机命令默认使用 `CODEX_HOME` 和 `CODEX_THREAD_ID` 区分账号和对话。普通终端可给每条命令加相同的 `--session demo`。示例在空会话内创建一张图并更新两次。

```sh
./zhitu update <<'JSON'
{"mapId":"main","baseVersion":0,"outline":"# 旅行摄影\n## 出发前\n- 选机位\n## 到现场\n- 拍全景"}
JSON
./zhitu get main
./zhitu update <<'JSON'
{"mapId":"main","baseVersion":1,"ops":[{"op":"add","parentId":"j4","id":"near","topic":"拍近景"}]}
JSON
./zhitu update <<'JSON'
{"mapId":"main","baseVersion":2,"ops":[{"op":"rename","id":"near","topic":"拍建筑细节"}]}
JSON
./zhitu status main
```

- **首次显示**。第一次 `update` 启动本机进程，返回 `url`、`mapId`、`version`、`tree` 和 `reading`。Codex 用当前对话的 `open_in_codex` 打开一次，传入 `placement: "right"` 和 `target: {type: "browser", url}`。地址片段含单图访问凭证，不要公开分享。若返回 `queued`，等待该对话显示，勿反复开页。
- **后续更新**。先 `get` 核对当前版本与节点 ID，再用同一个 `mapId` 提交 `ops`。默认图 ID 为 `main`。每批成功后版本加一，原页通过长轮询接收新快照。页面关闭后可用 `get` 返回的原地址重开。`status` 显示当前等待更新的连接数 `waiting` 和最近一次绘制回执 `display`，回执包含版本、页面可见状态、进入视口的节点数和时间。
- **节点操作**。`add` 需要 `parentId`、`topic`，可给新节点指定唯一 `id`。`rename` 需要 `id`、`topic`。`remove` 按 `id` 删除分支。`move` 需要 `id`、`parentId`。新增和移动时可传从 0 开始的 `index`，默认追加。移动先从原位置移除，再计算插入位置。图和节点 ID 允许 1 至 80 位英文字母、数字、短横线和下划线。
- **冲突保护**。已有图不接受整篇覆盖。版本过期时重新读取，保留用户调整后再提交。手改文字和大纲新增的主题带 `manual: true`，自动更新不能覆盖其文字或删除所在分支。大纲新增或移动的主题带 `manualPosition: true`，自动更新不能移动该主题或删除所在分支。任一操作失败时整批放弃。
- **本机范围**。面板使用 macOS 或 Linux 的私有 Unix 套接字和 `127.0.0.1` 随机端口。页面可读本图、沿已设置的章节入口跳转、上报绘制状态、保存阅读位置、修改单个主题或批量提交大纲改动。图与手改内容提交时写入本地，阅读位置单独保存，不改变版本。默认存档为 `~/.open-mubu/sessions/` 下的明文文件，目录按账号和会话隔离，权限分别为 0700 和 0600。可在首次启动前通过 `OPEN_MUBU_STATE_DIR` 指定存档根目录。`status` 返回存档目录及阅读位置。闲置一小时或运行 `stop` 后服务退出，存档保留。用同一个会话执行 `get` 继续，访问地址会更新。

### 自动跟随讲解

- 只移动焦点用 `./zhitu focus 节点ID 图ID`。内容版本保持不变。聚焦指令只在当前服务中生效，刷新时不会重播已接收的指令。
- 创建或增量更新时可在顶层给出 `focusId`。目标必须是操作完成后存在的非根节点。可选的 `scopeId` 将引导限定到目标所属的一个分支，并切到逐节点阅读。无效目标会中止整批更新。未指定焦点的日常增量更新保持阅读位置。
- 通过 `status` 查看 `display.focus`、`display.inView`、`display.visible`、`display.template` 和绘制时间。新版面板的 `display.view` 为 `map` 或 `outline`，大纲编辑期间 `inView` 为假。面板未连接或回执过期时无法确认用户可见。讲解时先等对应版本和焦点进入视口。
- 新图默认使用黑白配色和向右逻辑树。点击「布局」选择向右、向左、两侧或向下。黑白或暖纸配色与布局偏好随本图的阅读位置一起保存在本机。

### 在任意节点添加图片与 HTML

- 根主题、分支、末级主题、图内链接和跨图入口均可同时放一张图片和一段 HTML。为已有节点提交 `{op: "image", id, image}`，或在 `add` 操作中提供 `image`。值为内嵌图片数据 URL，例如在本机用 `"data:image/png;base64," + fs.readFileSync(file, "base64")` 生成。仅限 PNG、JPEG 和静态 WebP，最长边 2048 像素，每张编码前最多 768 KB。每批请求最多 2 MB，同一会话的全部图合计最多 32 MB。外部地址和本机路径不能直接作为值。
- 传 `{op: "image", id, image: null}` 移除。用户通过面板保存或移除配图后会标记 `manualImage: true`。自动更新仍能修改未锁定的文字，不能替换该配图或移除所在分支。
- 为已有主题提交 `{op: "html", id, html}`，或在 `add` 中提供 `html`。使用不超过 32 KB 的 UTF-8 源码，传 `null` 移除。用户编辑或清除 HTML 后有 `manualHtml: true` 保护。原始 HTML 存在本机自动存档、备份和完整响应中。
- 支持正文片段和完整 HTML 文档中的正文、内嵌 `<style>`、行内样式、类名和 ID。独立沙箱只显示允许的标签，不执行脚本或加载外部资源。首个正文元素的 `data-height` 可建议高度，范围 160 至 720 像素，默认 410，按视口调整。详见[操作示例](PANEL.md#自定义节点-html)。
- 面板在接收新版本时读取附件摘要，按需获取图片和 HTML。终端命令 `get`、`demo`、`update` 和 `restore` 可加 `--compact`，响应中的 `imageKey` 和 `htmlKey` 替代大附件。该选项不改变存档。请用 `save` 备份完整数据。
- `status` 的 `usage.bytes` 和 `usage.limit` 分别为会话内容的已用字节与上限。编辑器使用二进制单位估算占用。上传图压缩到含编码不超过 128 KB，命令行传图需自行控制体积。

### 跨分支链接与备份

新增节点时传 `expanded: false` 可让该分支首次显示时收起。链接是带 `targetId` 的叶子节点，目标是同图的普通节点。可以同批新增目标与链接。删除目标前先清除引用，或者在同一批内删除两端。

跨图入口使用 `chapterId`，目标必须是同一会话已经存在的另一张图。一个入口只能有一种链接。完整示例见 [面板教程](PANEL.md)。单次备份包含从这张图可达的全部章节，恢复时一并校验和写入，任何同名冲突都会中止。当前视口和阅读偏好仅在原会话自动保留。

`save 文件 [图ID]` 创建仅当前用户可读写的明文 JSON，已有文件不会被覆盖。`restore 文件` 按原图 ID、版本、节点 ID 和手改标记恢复到无同名图的会话，重新生成地址。支持 `open-mubu/live-1` 和未带 format 的早期面板快照。不要将备份和笔记配图的 `.jcmap.json` 混用。面板 CLI 才能读写备份，网页接口和 MCP 没有文件访问权限。

## 渲染方式和实测

网页用 Mind Elixir 做交互排版，导出时读取可见节点的实际位置。CLI、SDK、MCP 和会话面板共用排版算法，先测字和计算子树高度，再画线和文字。两种方式复用大纲解析、配色、直角连线和导出尺寸限制。换行、留白和字体可能不同，需要与网页当前画面一致时从网页导出。

2026-12-14 在一台 Apple Silicon Mac 上用 Node.js 25.2.1，交替启动两个版本的 render.cjs 进程，各 6 次。从标准输入读取同一个 [旅行摄影](examples/旅行摄影.md) 大纲。计时从启动进程到写完 PNG。未计入原文阅读、模型推理和聊天显示时间。

- 0.4.0 使用无头 Chrome，三倍 PNG 为 2757 × 1875。六次耗时为 879、762、736、915、779、779 毫秒，中位数 779 毫秒。
- 0.5.0 本地绘制，三倍 PNG 为 2274 × 1611。六次耗时为 226、236、228、234、241、228 毫秒，中位数 231 毫秒。

这次比较的是两版的默认输出。新版图片像素总量较少，数据不能单独归因于去掉浏览器，也不代表每台机器的速度。
