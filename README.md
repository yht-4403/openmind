# 开源版幕布 · Open Mubu

把 Markdown 大纲一键切成思维导图。两边都能编辑，改完随时切回来。下载一个 HTML 文件就能离线用。

**[下载离线版](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)**　·　[60 fps 演示视频](https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4)　·　[使用指南](GUIDE.md)　·　[AI 与开发者接入](API.md)

![用旅行摄影计划演示编辑大纲、生成导图和逐个阅读分支](https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp)

Open Mubu 是独立开发的开源项目，界面和交互参考幕布，与幕布官方无隶属关系。

## 从大纲到导图

打开 [open-mubu.html](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)，点击「粘贴大纲」，粘贴下面的内容，按 ⌘ / Ctrl + Enter。

```markdown
# 旅行摄影
## 出发前
- 选地点
  - 查日出和日落时间
  - 提前找好机位
- 装备
  - 相机和备用电池
  - 存储卡和读卡器
## 现场拍摄
- 全景交代环境
- 中景记录人物动作
- 特写保留细节
## 整理照片
- 按日期和地点归档
- 备份原片
- 挑出能串成故事的照片
```

![旅行摄影示例的编号导图](examples/preview.svg)

- **调整层级**　拖过多行，按 Tab 一起缩进，按 Shift + Tab 提升。拖动圆点可移动整组分支。
- **逐个阅读**　点击导图右侧的「序号」进入引导阅读。按 ↑ 或 ↓ 切换分支，按 Esc 回到全图。
- **保存和分享**　导出 PNG 或 SVG 可以直接插图。导出 HTML 后，对方也能继续编辑。HTML 包含折叠内容，分享前请检查。

## 在 AI 对话里出图

把 [Skill](skills/jc-mindmap-latest/SKILL.md) 接入能运行本机命令的 AI 客户端，再试着说一句话。

> 把刚才讨论的拍摄计划整理成一张横向思维导图，给我一份可以逐步阅读的 HTML。

AI 负责提炼内容，Open Mubu 在本地排版。也可以直接粘贴大纲，无需配置模型或 API 密钥。

## 在本地运行

只有连接 Markdown 文件夹、命令行出图和开发才需要安装项目。请先安装 Node.js 20 或更高版本。

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

在桌面 Chrome 或 Edge 打开 [本机编辑器](http://127.0.0.1:4318/)，点击「连接知识库」。图片与可编辑源文件保存在笔记同级的 `assets/` 中，选好位置并确认后才插入正文。

也可以直接在项目目录出图。

```sh
node scripts/cli.cjs render examples/旅行摄影.md 旅行摄影.png --reading numbered
node scripts/cli.cjs render examples/旅行摄影.md 旅行摄影.html --reading guided
```

- [大纲编辑、导出和备份](GUIDE.md)
- [Skill、CLI、Node.js SDK 与 MCP](API.md)
- [开发测试与界面验收](UI-GUIDE.md)
- [MIT 许可证](LICENSE) · [第三方软件与参考项目](THIRD_PARTY.md)

早期版本名为枝图 JC MindMap。保留原有浏览器草稿标识、`.jcmap.json` 图源格式和 `jc-mindmap-latest` 调用名。
