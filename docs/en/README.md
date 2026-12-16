<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <strong>English</strong> · <a href="../ja/README.md">日本語</a> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="openmind">
  </picture>
</p>

<p align="center">
  <strong>Keep asking questions. Watch the map grow beside the chat.</strong><br>
  A bakery sold 50 more boxes but earned ¥100 less. Follow the conversation from the first question to the repeat orders that changed the answer.
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-en.svg" alt="Download the offline editor" height="40"></a>
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="../readme/play.svg" alt="Download the 30-second demo" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">Guide (中文)</a> · <a href="../../API.md">API (中文)</a> · <a href="https://github.com/yht-4403/open-mubu/releases">Releases</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.webp" width="100%" alt="Download the 30-second demo"></a>
</p>

<p align="center"><a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4">Download the 30-second demo</a> · <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html">Try the bakery example</a></p>

## [Try the interactive coffee lesson](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html)

Open the file in a browser, click the coffee image, then open the quiz. The sample is in Chinese and works offline. In a desktop client with local commands and split view, ask the AI to run `./zhitu coffee` and open it beside the chat. Follow up with “What if my train leaves in six minutes? Add that to the same map.” For a refund workflow you can edit in draw.io, try [the six diagram examples](../../DIAGRAMS.md).

<details>
<summary>Preview the coffee example</summary>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html"><img src="../readme/coffee-preview.webp" alt="Open the coffee example, enlarge the image and try the HTML quiz" width="100%"></a>
</p>

</details>

## Make your first mind map

Download **open-mubu.html** above and open it in desktop Chrome or Edge. The interface is in Simplified Chinese. The first document is a tutorial. Click **思维导图** to see the map, then **大纲笔记** to edit the outline again.

For the English tutorial, click **粘贴大纲**, paste the sample below and click **生成导图**.

<details>
<summary>Copy the English tutorial</summary>

```markdown
# Getting started
## Switch views
- Click Mind map to see the outline as a tree.
## Move a topic
- Indent a line with Tab
  - Type “Check the weather” below “Before leaving”. Press Tab to move it under that heading.
## Share a map
- For viewing
  - Expand the branches you want to share before exporting a PNG. Hidden topics stay out of the picture.
- For editing
  - Export HTML. The recipient can open it in a browser and keep editing.
```

</details>

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-en-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-en-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-en-night.svg">
    <img src="../readme/map-en-day.svg" width="100%" alt="Three branches cover switching views, indenting a topic and choosing an export format.">
  </picture>
</p>

In the outline, press Enter at the end of a detail to add another one. Only groups with two or more items get numbers. Click **序号** in the map and use ↓ to read every item, including the ones without numbers. Esc returns to the full map.

## Write an outline with AI

Open **粘贴大纲 → 让 AI 帮我写大纲**. Choose **直述讲解** for short headings with a complete explanation at each leaf or **精简提纲** for review. Click **复制 AI 指令**. Send the instructions and your material to your AI assistant, specifying the output language. Paste the result into the editor. The editor never sends your notes to a model on its own.

## Update a map in the Codex side panel

[Panel setup and examples (Chinese)](../../PANEL.md) · macOS or Linux

The recommended standard package ships with its own Node.js. Choose the archive for your OS and CPU. The lightweight `open-mubu-panel.zip` uses an existing Node.js 20 or newer. Open the extracted folder in Codex, ask it to run `./zhitu coffee` and open the result on the right. Press ⌘ K or Ctrl K to search folded topics. Use 专注 to focus on one branch. Maps and reading positions are saved locally. Save a backup before switching sessions. Keep the URL private because it includes an access token.

## Add custom HTML to a topic

In the local panel, right-click a topic, choose **添加 HTML**, then paste your markup or drop in [bakery.html](../../examples/bakery.html). Choose **预览** to preview and **保存** to save. Click **复制 AI 指令** for a design prompt you can customize. Each topic accepts up to 32 KB of HTML with inline CSS. Scripts and external resources are disabled.

## Local setup

<details>
<summary>Connect a Markdown folder or run the CLI · Node.js 20+</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

Open the [local editor](http://127.0.0.1:4318/) in desktop Chrome or Edge. Select **连接知识库** (Connect folder). Images and editable source files go into `assets/` beside the note. The editor inserts an image link only after you choose a location and confirm.

To export a map, save the example above as `tutorial.md`, then run this in a second terminal from the project directory.

```sh
node scripts/cli.cjs render tutorial.md tutorial.html --reading guided
```

[CLI, Node.js SDK and MCP examples in Chinese](../../API.md)

To install the Skill, copy `skills/jc-mindmap-latest` into your client’s skills directory. In the client environment, set `JC_MINDMAP_HOME` to the absolute path of the cloned repository.

</details>

---

[Report an issue](https://github.com/yht-4403/open-mubu/issues) · [Third-party software](../../THIRD_PARTY.md) · [MIT license](../../LICENSE)

openmind is an independent open-source project inspired by Mubu.
