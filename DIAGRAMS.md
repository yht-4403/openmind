# 在 openmind 中制作和交换关系图

## 从六个例子开始

在标准版、轻量版或源码目录中，让能运行本机命令的 AI 执行下面的指令。

> 运行 `./zhitu gallery --session order-demo`，把返回的 url 在当前对话右侧打开。用左上角菜单切换六张图。讲到退货凭证时，聚焦 proof，继续使用这张图。

这组示例描述一家虚构网店的退货业务。再次执行命令会复用已保存的六张图。地址只在本机有效，包含临时访问凭证，不要发给别人。服务退出后，再执行 gallery 恢复整组切换。

- [流程图](examples/diagrams/flow.json)从买家提交申请开始。缺少凭证就补交，审核结束后两条路径汇合到通知买家。
- [系统架构图](examples/diagrams/architecture.json)显示售后、订单和支付服务之间的数据流。虚线表示状态通知。
- [关系网络图](examples/diagrams/network.json)展示同一件商品对应多种退货原因。悬停可以突出直接关联。
- [时序图](examples/diagrams/sequence.json)按消息发送顺序展示退款查询、回执和自身调用。
- [时间轴](examples/diagrams/timeline.json)按录入顺序排列事件。时间可以写“周四 11:36”，间距不表示经过的时长。
- [泳道图](examples/diagrams/swimlane.json)从上往下读，每列对应一个角色。跨列的箭头表示任务交给下一方。

右侧面板里，单击选中，双击节点或连线改文字。按 ↑ 或 ↓ 逐项阅读，按 Esc 看全图。滚轮缩放，放大后拖动空白处平移。聊天卡片是只读快照，默认上下滚动，按住 Ctrl 或 ⌘ 滚动缩放。导图的大纲编辑器继续用于树形内容。

## 从思维导图打开子图

> 运行 `./zhitu refund alipay`，在当前对话右侧打开支付宝分次退款的思维导图。先讲退鼠标，再讲退键盘。

两件商品一共 300 元，买家用券抵了 30 元，实付 270 元。先退鼠标，买家收到 100 元。再退键盘，买家收到剩下的 170 元和一张 30 元券。退回的券能否再用取决于活动规则。

这是[模拟订单](examples/alipay-refund.cjs)，采用[支付宝退款文档](https://aipay.alipay.com/docs/subscribe/api-list/other-basic-interfaces/alipay-trade-refund.html)中优先退实付款的示例规则。架构图展示虚构商家的退款系统。

### 在退款核对案例中修改子图

> 运行 `./zhitu refund --session refund-demo`，在当前对话右侧打开返回的本机地址。用这张图帮我核对，申请退款 128 元，为什么只收到 28 元？

这是一个模拟订单。点「商家批了多少钱？」下的「流程图」，再点带 ↗ 的「原路退款」，就能看到买家、商家和支付平台怎样交接。左上角的箭头返回上一张图，右上角的 × 回到原来的分支。

每个主题都能放一张子图，也能同时放图片和 HTML。面板按需加载子图，双击普通节点或连线可以改字。带 ↗ 的节点单击跳转，选中后按 F2 改字。聊天内嵌视图只读。

创建导图时，随 `outline` 传入 `diagrams`。每项的 `id` 是大纲主题 ID，`diagram` 保存子图，`links` 指定从哪个图内节点跳到哪个主题的子图。六种图的完整写法见[退款案例](examples/refund.cjs)。

后续修改使用主图的版本号。下面的操作把「原路退款」连到另一个主题的泳道图。只改链接时，传入全部要保留的链接。传空数组可移除该子图的所有跳转。

```json
{"op":"diagram","id":"j3","links":[{"from":"issue","to":"j4"}]}
```

收到银行回执后，可以只给时间轴追加一条记录。

```json
{"op":"diagram","id":"j10","ops":[{"op":"addNode","node":{"id":"paid","time":"14:06","label":"银行卡到账 100 元"}}]}
```

在主图的 `ops` 中提交上述操作。用 `diagram` 添加或替换子图，传 `diagram: null` 移除。移除前先处理指向它的链接。已经手改过的子图只能局部更新。单独导出子图时只包含这张图，用面板的 `save` 命令备份整张思维导图可以保留所有子图和链接。

## 把图交给其他 AI 和平台

点面板右上角的「复制 JSON」或「导出」。剪贴板受限时，界面会显示选中的原稿，方便手动复制。下面的命令演示如何导出一个原稿和一份可编辑文件。文件名已存在时命令会停止。

```sh
./zhitu export refund.json refund-flow --session order-demo
./zhitu export refund.drawio refund-flow --session order-demo
./zhitu import refund.json --session order-copy
```

- **JSON 原稿**保留图 ID、版本、节点、边、泳道、扩展信息和手改标记。原稿不含面板地址、访问凭证和浏览位置。导入另一台本机时，同一会话内不能有重复图 ID。把原稿发给外部 AI 前，请先检查正文和自定义数据。
- **draw.io 文件**提供可编辑图形和连接线。时序消息按坐标落在生命线上，移动参与者时需要单独调整消息。泳道背景与步骤分别可选。可参考 [draw.io 文件说明](https://www.drawio.com/doc/faq/diagram-source-edit)。
- **Mermaid 和 Markdown**分别导出 `.mmd` 代码和带 Mermaid 代码块的 `.md`。时序图和时间轴使用对应语法。其余四种使用流程图语法，泳道转成分组。目标平台负责重新排版，支持的语法取决于版本。可参考 [GitHub 图表说明](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)。
- **SVG**保留当前图形的完整排版，可用于插图。导出会去掉操作栏、选中状态和临时缩放。

openmind 当前只从 JSON 原稿往返导入。其他格式用于展示或在目标平台编辑。转换不会把文件传到网络。

## 让 AI 按 ID 修改

运行 `./zhitu schema` 获取 JSON Schema，运行 `./zhitu export - refund-flow --session order-demo` 只输出可分享的 JSON。用 `get` 获取本机地址时，请勿把整份返回值当原稿分享。

创建新图时，AI 提供节点和关系，程序负责排版。以下示例在未使用的会话中运行。再执行创建命令会提示版本冲突。

```sh
./zhitu update --session new-order <<'JSON'
{
  "mapId": "order",
  "baseVersion": 0,
  "diagram": {
    "kind": "flow",
    "title": "售后处理",
    "nodes": [
      {"id": "check", "label": "凭证齐全吗", "shape": "decision"},
      {"id": "proof", "label": "补交凭证"},
      {"id": "review", "label": "审核"}
    ],
    "edges": [
      {"id": "lack", "from": "check", "to": "proof", "label": "缺少"},
      {"id": "retry", "from": "proof", "to": "check", "label": "重新提交"},
      {"id": "ready", "from": "check", "to": "review", "label": "齐全"}
    ]
  }
}
JSON
```

下一轮只改一条线，聚焦到改动位置。面板仍使用原地址。

```sh
./zhitu update --session new-order <<'JSON'
{
  "mapId": "order",
  "baseVersion": 1,
  "ops": [{"op": "set", "id": "retry", "changes": {"label": "上传后复核"}}],
  "focusId": "retry"
}
JSON
./zhitu focus proof order --session new-order
```

单独聚焦不会增加版本号。整批更新只增加一个版本。遇到 `CONFLICT` 时重新读取图，保留手改文字，按新版本重建修改。不要自动重试覆盖。删除节点时必须同时删除或改接相关边。

- 新增用 `addNode`、`addEdge`、`addLane`，分别提供 `node`、`edge`、`lane`，可选从 0 开始的 `index`。
- 局部修改用 `set`、`id` 和 `changes`。可选字段设成 null 可以删除。ID 和手改标记不可修改。
- 移动用 `move`、`id` 和新 `index`。删除用 `remove` 和 `id`。标题用 `{"op":"title","title":"新标题"}`。
- 在其他平台离线处理时，向 `./zhitu transform` 的标准输入传入包含 `document`、`baseVersion`、`ops` 的 JSON 对象。document 是完整原稿。命令只向标准输出写入新原稿，无需启动本机面板。

## 文件格式与扩展

原稿顶层为 `format: "zhitu/1"`、`mapId`、`version` 和 `diagram`。文字和连线都可以脱离屏幕坐标读取。图内所有 ID 共用一个命名空间，限 1 至 80 位英文字母、数字、短横线或下划线。

- `diagram.kind` 可选 `flow`、`architecture`、`network`、`sequence`、`timeline` 或 `swimlane`。填写标题 `title`、节点数组 `nodes` 和连线数组 `edges`。
- 节点需要 `id` 和 `label`。流程、架构、网络、泳道可选 `shape`，支持 `box`、`decision`、`terminal` 和 `database`。
- 连线需要 `id`、`from`、`to`，可填 `label`、`style: "dashed"` 和 `directed: false`。时序图的节点是参与者，边为有向消息，按数组顺序排列，每条都要有文字。
- 时间轴节点必须填写 `time`，`edges` 为空数组。泳道图另有 `lanes` 数组，每条泳道包含 `id` 和 `label`，每个节点用 `lane` 指向泳道。
- 图、节点、边和泳道可用 `extensions` 保存自定义 JSON 对象，如 `{"extensions":{"shop":{"ticket":"T-17"}}}`。原稿保留这些字段。新图种需要添加类型校验、布局、导出和测试。

每张图最多 80 个节点、160 条边、12 条泳道、512 KB。每行文字最多 120 字。每次更新最多 250 项操作。会话沿用[本机面板](PANEL.md)的 32 张图和 32 MB 限制。

## 在 Node.js 中调用

源码和两种面板包都能在本机直接读取、校验、修改和导出原稿。以下代码不会启动服务。

```js
const {diagrams} = require('./lib/index.cjs')
const doc = diagrams.snapshot(require('./examples/diagrams/flow.json'))
const next = diagrams.update(doc, {
  mapId: doc.mapId,
  baseVersion: doc.version,
  ops: [{op: 'set', id: 'proof', changes: {label: '补发收据'}}]
})
const code = diagrams.render(next, 'mmd')
```

## 接入其他 AI 客户端

把本机解压目录下 `zhitu` 的绝对路径设为 stdio 命令，参数为 `["mcp"]`。首次连接后核对 `tools/list`。标准版和轻量版均提供 `show_mindmap` 和 `show_diagram`。源码版 `node scripts/cli.cjs mcp` 另保留原静态导出工具。

调用 `show_diagram` 可传完整原稿，也可只传 `{"diagram": ...}`。可加 `focusId` 或 `includeMermaid: true`。返回 `structuredContent` 供程序读取，支持 MCP Apps 的宿主可显示只读卡片。持续改同一张图使用本机面板命令。宿主仍只列出旧工具时，重新加载该 MCP 服务后再核对工具列表。
