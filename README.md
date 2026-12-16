<p align="center">
  <strong>简体中文</strong> · <a href="docs/zh-TW/README.md">繁體中文</a> · <a href="docs/en/README.md">English</a> · <a href="docs/ja/README.md">日本語</a> · <a href="docs/ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/brand-night.svg">
    <img src="docs/readme/brand-day.svg" width="100%" alt="openmind - 思维导图">
  </picture>
</p>

<p align="center">
  <strong>思维导图 · 左边聊，右边画</strong><br>
  面包店发券后多卖了 50 盒，怎么反而少赚了 100 元？跟 AI 读《市场营销原理（全球版·第15版）》，边问边把这笔账画清楚。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html"><img src="docs/readme/download-zh.svg" alt="下载面包店案例，试试聚焦和 HTML" height="40"></a>
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="docs/readme/play.svg" alt="下载 30 秒演示视频" height="40"></a>
</p>

<p align="center"><a href="PANEL.md">安装右侧面板</a> · <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html">下载离线编辑器</a> · <a href="https://github.com/yht-4403/open-mubu/releases">版本记录</a> · <a href="LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.webp" width="100%" alt="下载 30 秒演示视频"></a>
</p>

<p align="center"><a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4">下载 30 秒演示视频</a> · <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html">试用视频里的面包店案例</a></p>

## 同一杯拿铁，你会多付 4 元吗？

[下载咖啡案例](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html)，双击就能试。点开两杯咖啡的配图看看差价，再点「你会多付 4 元吗？」下方的按钮，先做选择，再展开理由。这个模拟案例可以离线阅读，无需安装。

<details>
<summary>展开查看咖啡案例</summary>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html"><img src="docs/readme/coffee-preview.webp" alt="打开咖啡案例，点开配图，再试试 HTML 问答" width="100%"></a>
</p>

</details>

## 在 ChatGPT 右侧边聊边画

用支持本机命令和[内置浏览器分屏](https://learn.chatgpt.com/docs/browser?surface=app)的 ChatGPT 桌面端或 Codex。下载[适合这台电脑的面板包](PANEL.md)，解压后在客户端打开含有 `zhitu` 的文件夹。把这句话发给 AI。

> 读 PANEL.md，运行 `./zhitu coffee`，在当前对话右侧打开咖啡案例。用它讲讲顾客为什么愿意多付钱。

接着问一句。

> 如果只剩 6 分钟就发车呢？把两种情况放在一起，接着在原图上画，讲到哪一条就聚焦到哪一条。

右侧会聚焦到新加的「6 分钟」分支。点「看全图」，就能对比两种选择。再点左上角的「大纲」，把「顾客买到了什么？」改成自己的结论，点「保存」再切回「导图」。配图和 HTML 问答都还在。

面板把进度保存在本机。面板地址含访问凭证，请勿转发。

<details>
<summary>按电脑型号直接下载面板</summary>

标准版自带运行环境。Mac 在「关于本机」查看芯片。

- [Mac · Apple 芯片](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-panel-standard-darwin-arm64.zip) 或 [Mac · Intel 芯片](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-panel-standard-darwin-x64.zip)
- [Linux · x64](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-panel-standard-linux-x64.zip) 或 [Linux · ARM64](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-panel-standard-linux-arm64.zip)
- 已有 Node.js 20 或更新版本，用[轻量版](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-panel.zip)。

面板暂不支持原生 Windows。只需自己画图，直接用[离线编辑器](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)。[安装、备份和常见问题](PANEL.md)

</details>

## 给分支加一段 HTML

面包店发了 4 元券，多卖了 50 盒，当天却少赚了 100 元。点开分支下的 **HTML**，15 个小面包把账讲清了。原来的 100 盒少赚 400 元，多卖的 50 盒只补回了 300 元。[查看这段 HTML 的完整源码](examples/bakery.html)

标准版和轻量版都能自定义 HTML。打开[面包店案例](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html)，点「分两笔账算」下面的「HTML」看计算过程。再点底部的「聚焦」，按 ↓ 逐个读完五个分支。

**让 AI 画给你看。** 把下面这段话发给 AI。

> 读 PANEL.md，在右侧用 openmind 打开一张思维导图。按 `./zhitu prompt html` 的排版建议，加一个「面包店发券」分支。每盒原价 20 元，成本 10 元。原来卖 100 盒，发券后卖 150 盒，每盒都减 4 元，其他费用不变。用 HTML 解释为什么少赚了 100 元。每个面包代表 10 盒，两组分别标出金额。

想换样式，接着说「保留数字，改成两根等比例的横条，标出发券前后各赚多少」。AI 可以只改这个分支的 HTML。默认先写结论，再配图解释，用一种颜色标重点。你指定的样式优先。

**也可以自己改。** 右键点任意节点，选「添加 HTML」，粘贴源码，或直接把 `examples/bakery.html` 拖到节点上。点「预览」检查，再点「保存」。已有 HTML 可以直接编辑。手动保存或移除后，AI 会保留你的选择。用其他 AI 时，点「复制 AI 指令」，和材料一起发给它即可。

每个节点最多 32 KB，支持内嵌 CSS，不运行 JavaScript，不加载外部资源。图片请用同一节点的「添加图片」。[支持范围和可复制的示例](PANEL.md#自定义节点-html)

## 从读书笔记到团队协作

- **读书时，配图就在知识点旁边。** 把课件截图拖到对应分支，点一下放大。复习时用 [HTML 问答](PANEL.md#自定义节点-html)把答案藏起来，先想再看。
- **开会时，谁接手一眼能看清。** 把会议记录交给 AI，说「按人整理，每人下面写任务和约定时间。没定的标成待确认」。有人改了交付时间，双击那一条就能改。
- **退款迟迟没到账，客服和开发各看一张图。** 让 AI 运行 `./zhitu gallery`。客服看审批流程，开发看系统调用和通知顺序。还可以切到泳道图、时间轴和关系网络图。[下载退款案例](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/refund-examples.zip)
- **同事换个工具也能接着改。** 关系图可以导出 draw.io 文件，放进支持 Mermaid 的文档，或把 JSON 原稿交给另一个 AI。[查看六类关系图和导出方式](DIAGRAMS.md)

## 自己画第一张思维导图

- [下载 open-mubu.html](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)，用电脑上的 Chrome 或 Edge 打开。离线编辑不用注册，也不用安装 Node.js。
- 第一次打开会看到「openmind 入门」。点顶部的 **思维导图**，每一级缩进都会变成一层分支。点 **大纲笔记** 就能切回来。
- 试着给「对方只需要看图」再加一个例子。在它下面那句说明的末尾按 Enter，输入「需要放大查看时，导出 SVG。」切回导图，两条说明会自动标上 1 和 2。删掉一条，剩下的那条就不显示序号了。

如果已经有自己的笔记，可以用下方示例另建一张图。点 **粘贴大纲**，贴入示例，再点 **生成导图**。

<details>
<summary>展开示例，看看大纲如何变成思维导图</summary>

```markdown
# openmind 入门
## 切换到导图
- 点击顶部的「思维导图」，这份大纲就会变成一张图。
## 调整主题层级
- 在大纲里按 Tab 缩进
  - 在「出发前」下一行写「查天气」，按 Tab 后，「查天气」就成了「出发前」的子项。
## 选择分享格式
- 对方只需要看图
  - 导出 PNG 前先展开想分享的分支，折叠的内容不会出现在图片里。
- 对方还要继续编辑
  - 导出 HTML，对方用浏览器打开文件就能接着改。
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="docs/readme/map-zh-small-night.svg">
    <source media="(max-width: 560px)" srcset="docs/readme/map-zh-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/map-zh-night.svg">
    <img src="docs/readme/map-zh-day.svg" width="100%" alt="openmind 入门。三个主分支分别讲解切换视图、调整层级和分享图。选择分享格式下面有两种情况。">
  </picture>
</p>

</details>

点右侧的 **序号** 进入引导。按 ↓ 逐条看，按 Esc 回到全图。单独一条说明也能读到。

## 让 AI 把知识点写清楚

在 **粘贴大纲 → 让 AI 帮我写大纲** 里选择文案风格。两种写法都保留关键信息。

- **直述讲解** 适合第一次学。前两级写清主题和条件，末项用一两句话说明原因、操作结果或例子。比如「导出 PNG 前先展开想分享的分支，折叠的内容不会出现在图片里。」
- **精简提纲** 适合复习。同一项可以写成「展开要分享的分支，再导出 PNG。」

点 **复制 AI 指令**，把指令和你选好的材料发给常用的 AI。把它返回的大纲粘贴回来，点 **生成导图**。离线编辑器不会自动发送笔记，也不会改写已有内容。

## 保存和分享思维导图

- 发给别人看，展开希望对方看到的分支，再点右上角的 **导出**，选 PNG 或 SVG。
- 发给别人继续编辑，选 **HTML 可编辑导图**。文件里包含折叠的内容，发送前先检查。
- 重要笔记另存一份 Markdown 或 JSON。清除浏览器数据可能会丢失本机草稿。

## 在本机运行源码

<details>
<summary>连接 Markdown 文件夹或使用命令行 · 需要 Node.js 20+</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

用桌面 Chrome 或 Edge 打开 [本机编辑器](http://127.0.0.1:4318/)，点「连接知识库」。配图和可编辑源文件保存在笔记同级的 `assets/` 里。选好位置并确认后，才会往正文插入图片。

把上面的示例保存为项目目录下的 `tutorial.md`，另开终端执行以下命令，就能得到一份可以逐个阅读分支的 HTML。

```sh
node scripts/cli.cjs render tutorial.md tutorial.html --reading guided
```

[CLI、Node.js SDK 和 MCP 接入示例](API.md) · [编辑与备份](GUIDE.md)

安装 Skill 时，把 `skills/jc-mindmap-latest` 复制到客户端的 Skill 目录，并将客户端环境变量 `JC_MINDMAP_HOME` 设为项目根目录的绝对路径。

</details>

---

[反馈问题](https://github.com/yht-4403/open-mubu/issues) · [第三方软件](THIRD_PARTY.md) · [MIT 许可证](LICENSE)

openmind 是独立开发的开源项目，界面和交互参考幕布，与幕布官方无隶属关系。
