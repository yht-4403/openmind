<p align="center">
  <strong>简体中文</strong> · <a href="docs/zh-TW/README.md">繁體中文</a> · <a href="docs/en/README.md">English</a> · <a href="docs/ja/README.md">日本語</a> · <a href="docs/ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/brand-night.svg">
    <img src="docs/readme/brand-day.svg" width="100%" alt="openmind - 思维导图">
  </picture>
</p>

<p align="center"><strong>和 AI 边聊边画思维导图</strong></p>

## 用一张思维导图讲清支付宝分次退款

这笔模拟订单里，鼠标 100 元，键盘 200 元。买家用了一张 30 元券，实付 270 元。

买家先退鼠标，收到 100 元。再退键盘时，剩下的 170 元和那张 30 元券都退回来了。

<p align="center"><img src="https://github.com/yht-4403/openmind/releases/download/v0.10.0/openmind-alipay-refund.webp" width="100%" alt="支付宝分次退款演示，依次展开退鼠标、退键盘和退款结果三个分支"></p>

[下载互动导图（HTML）](https://github.com/yht-4403/openmind/releases/download/v0.10.0/openmind-alipay-refund.html)，用浏览器打开。点开「退款结果」分支里的时间轴，核对两次退款明细。

## 绘制、编辑和阅读导图

- **对话画图** · 在 AI 对话中查看导图。继续追问时，AI 会在右侧面板更新同一张图。
- **双向编辑** · 随时切换大纲和思维导图，在一边修改，另一边自动同步。
- **引导阅读** · openmind 自动给分支编号，你可以跟着 AI 的讲解逐个查看分支。
- **嵌入图片和 HTML** · 在任意节点添加图片、图表、知识卡片和互动问答。
- **打开子图** · 从导图分支打开流程图、架构图、关系网络图、时序图、时间轴和泳道图。子图之间可以互相跳转。

## 让 AI 安装 openmind

面板支持 macOS 和 Linux，暂不支持原生 Windows。要在对话右侧查看导图，客户端还需支持分屏。

把下面这段话发给能在电脑上运行命令的 AI。

> 帮我安装 openmind。请按仓库里的 PANEL.md 选择适合这台电脑的版本。请记住，以后每次对话需要画图时，都用 openmind，优先在右侧打开。我继续追问时，请更新同一张图，保留我的修改。
>
> <https://github.com/yht-4403/openmind>

装好后直接说「用 openmind 帮我梳理这份材料，边讲边画」。

要把 Markdown 大纲导出为 PNG、SVG 或可编辑的 HTML，请看[命令行示例](API.md#cli)。
