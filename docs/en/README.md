<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <strong>English</strong> · <a href="../ja/README.md">日本語</a> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="Open Mubu">
  </picture>
</p>

<p align="center">
  <strong>Edit a Markdown outline or its mind map. Changes carry over both ways.</strong><br>
  One HTML file. Works offline. No sign-up.
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-en.svg" alt="Download the offline editor" height="40"></a>
  &nbsp;
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="../readme/play.svg" alt="Watch the 12-second demo at 60 fps (MP4)" title="Watch the 12-second demo at 60 fps (MP4)" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">Guide (中文)</a> · <a href="../../API.md">API (中文)</a> · <a href="https://github.com/yht-4403/open-mubu/releases">Releases</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp" alt="A travel photography outline becomes a map, then each branch comes into focus." width="100%"></a>
</p>

## Try it with an interview outline

Open the [offline editor](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html). The interface is in Simplified Chinese. Click **粘贴大纲** (Paste outline), paste the text below and press <kbd>⌘</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd>. Headings become branches, and indentation sets the depth.

```markdown
# Interview prep
## Job posting
- Pick three key requirements
## Project
- Pick a relevant example
  - What did I do?
  - How did I measure it?
## Ask the team
- What matters in the first 90 days?
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-en-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-en-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-en-night.svg">
    <img src="../readme/map-en-day.svg" width="100%" alt="Interview prep map with three numbered branches and two follow-up questions under the project example.">
  </picture>
</p>

- **Reorganize** · In **大纲笔记** (Outline), drag across several lines and press <kbd>Tab</kbd> to indent them together. Switch back to **思维导图** (Mind map) to see the change.
- **Rehearse** · Click **序号** (Numbers) on the right. Press <kbd>↓</kbd> to focus on the next branch and <kbd>Esc</kbd> to see the whole map.
- **Share** · Export a PNG or SVG for viewing. Export HTML if someone else needs to edit the map. Check collapsed branches before sharing. The HTML includes them too.

## Turn notes into a map with AI

Set up the [Open Mubu Skill](../../skills/jc-mindmap-latest/SKILL.md) in an AI client with local file access. Then try this prompt.

> Read my interview notes. Make a mind map of my three weakest answers. For each one, show what I missed and what to say next time.

Your AI client reads and summarizes the notes. Open Mubu draws the map locally. The offline editor works without an AI client.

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

To export a map, save the example above as `interview.md`, then run this in a second terminal from the project directory.

```sh
node scripts/cli.cjs render interview.md interview.html --reading guided
```

[CLI, Node.js SDK and MCP examples in Chinese](../../API.md)

To install the Skill, copy `skills/jc-mindmap-latest` into your client’s skills directory. In the client environment, set `JC_MINDMAP_HOME` to the absolute path of the cloned repository.

</details>

---

[Report an issue](https://github.com/yht-4403/open-mubu/issues) · [Third-party software](../../THIRD_PARTY.md) · [MIT license](../../LICENSE)

Open Mubu is an independent open-source project inspired by Mubu. It is not affiliated with Mubu.
