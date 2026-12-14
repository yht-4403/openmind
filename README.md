<p align="center">
  <strong>简体中文</strong> · <a href="docs/zh-TW/README.md">繁體中文</a> · <a href="docs/en/README.md">English</a> · <a href="docs/ja/README.md">日本語</a> · <a href="docs/ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/brand-night.svg">
    <img src="docs/readme/brand-day.svg" width="100%" alt="Open Mubu">
  </picture>
</p>

<p align="center">
  <strong>开源版幕布 · 大纲与思维导图双向编辑</strong><br>
  下载一个 HTML 文件，双击就能离线用。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="docs/readme/download-zh.svg" alt="下载离线编辑器 open-mubu.html" height="40"></a>
  &nbsp;
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="docs/readme/play.svg" alt="观看 12 秒演示，60 fps MP4" title="观看 12 秒演示，60 fps MP4" height="40"></a>
</p>

<p align="center"><a href="GUIDE.md">使用指南</a> · <a href="API.md">AI 接入</a> · <a href="https://github.com/yht-4403/open-mubu/releases">版本记录</a> · <a href="LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp" alt="从旅行摄影大纲切换到导图，再按顺序阅读三个分支" width="100%"></a>
</p>

## 把面试提纲变成导图

复制下面的大纲，在 [离线编辑器](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html) 里点「粘贴大纲」。粘贴后按 <kbd>⌘</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd>。标题会变成分支，缩进决定层级。

```markdown
# 面试准备
## 看岗位
- 圈出三项核心要求
## 选项目
- 挑一个能说明能力的案例
  - 我做了什么
  - 如何验证结果
## 准备提问
- 入职前三个月要完成什么
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="docs/readme/map-zh-small-night.svg">
    <source media="(max-width: 560px)" srcset="docs/readme/map-zh-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/map-zh-night.svg">
    <img src="docs/readme/map-zh-day.svg" width="100%" alt="面试准备导图。先看岗位，再选项目，最后准备提问。项目下还有两层细节。">
  </picture>
</p>

- **改结构**　在「大纲笔记」里拖选多行，按 <kbd>Tab</kbd> 一起缩进。切回导图，整组分支会跟着移动。
- **逐项练习**　点右侧「序号」进入引导阅读。按 <kbd>↓</kbd> 切到下一个分支，按 <kbd>Esc</kbd> 看全图。
- **发给别人**　选 PNG 或 SVG 分享图片。想让对方接着改，导出 HTML。折叠的内容也会保留，分享前请检查。

## 用 AI 整理面试记录

在能访问本机文件的 AI 客户端中配置 [Open Mubu Skill](skills/jc-mindmap-latest/SKILL.md)，就可以这样说。

> 读完这份面试记录，选出我回答最不充分的三道题，整理成导图。每道题下面写清楚我漏掉了什么，下次怎么答。

AI 负责读原文、提炼内容。Open Mubu 负责在本机出图。只想手工编辑时，直接用离线版即可。

## 本地运行与接入

<details>
<summary>连接 Markdown 文件夹或使用命令行 · 需要 Node.js 20+</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

用桌面 Chrome 或 Edge 打开 [本机编辑器](http://127.0.0.1:4318/)，点「连接知识库」。配图和可编辑源文件保存在笔记同级的 `assets/` 里。选好位置并确认后，才会往正文插入图片。

把上面的示例保存为项目目录下的 `interview.md`，另开终端执行以下命令，就能得到一份可以逐个阅读分支的 HTML。

```sh
node scripts/cli.cjs render interview.md interview.html --reading guided
```

[CLI、Node.js SDK 和 MCP 接入示例](API.md) · [编辑与备份](GUIDE.md)

安装 Skill 时，把 `skills/jc-mindmap-latest` 复制到客户端的 Skill 目录，并将客户端环境变量 `JC_MINDMAP_HOME` 设为项目根目录的绝对路径。

</details>

---

[反馈问题](https://github.com/yht-4403/open-mubu/issues) · [第三方软件](THIRD_PARTY.md) · [MIT 许可证](LICENSE)

Open Mubu 是独立开发的开源项目，界面和交互参考幕布，与幕布官方无隶属关系。
