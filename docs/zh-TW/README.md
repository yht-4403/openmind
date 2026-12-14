<p align="center">
  <a href="../../README.md">简体中文</a> · <strong>繁體中文</strong> · <a href="../en/README.md">English</a> · <a href="../ja/README.md">日本語</a> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="Open Mubu">
  </picture>
</p>

<p align="center">
  <strong>開源版幕布 · 大綱與心智圖雙向編輯</strong><br>
  下載一個 HTML 檔案，點兩下就能離線用。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-tw.svg" alt="下載離線編輯器" height="40"></a>
  &nbsp;
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="../readme/play.svg" alt="觀看 12 秒操作示範，60 fps MP4" title="觀看 12 秒操作示範，60 fps MP4" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">指南（簡中）</a> · <a href="../../API.md">API（簡中）</a> · <a href="https://github.com/yht-4403/open-mubu/releases">版本紀錄</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp" alt="把旅行攝影大綱轉成心智圖，再逐一檢視各個分支。" width="100%"></a>
</p>

## 用面試大綱試做一張心智圖

開啟[離線編輯器](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)。目前介面為簡體中文。點選「粘贴大纲」（貼上大綱），貼入下方文字，按 <kbd>⌘</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd>。標題會變成分支，縮排決定層級。

```markdown
# 面試準備
## 看職缺
- 找出三項關鍵條件
## 選專案
- 挑一個能展現能力的例子
  - 我做了什麼
  - 如何驗證成效
## 準備提問
- 到職前三個月要達成什麼目標
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-tw-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-tw-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-tw-night.svg">
    <img src="../readme/map-tw-day.svg" width="100%" alt="面試準備心智圖。先看職缺，再選專案，最後準備提問。">
  </picture>
</p>

- **調整層級**　在「大纲笔记」（大綱筆記）拖曳選取多行，按 <kbd>Tab</kbd> 一起縮排。切回「思维导图」（心智圖）就能看到變化。
- **練習回答**　點右邊的「序号」（編號）進入導讀模式。按 <kbd>↓</kbd> 切換分支，按 <kbd>Esc</kbd> 回到全圖。
- **分享**　只分享圖片可以匯出 PNG 或 SVG。想讓對方繼續編輯，請匯出 HTML。收合的內容也會保留，分享前請先確認。

## 用 AI 整理筆記

在能存取本機檔案的 AI 工具中設定 [Open Mubu Skill](../../skills/jc-mindmap-latest/SKILL.md)，試著這樣說。

> 讀完這份面試紀錄，把我答得最不好的三題整理成心智圖。每題列出漏掉的重點，以及下次可以怎麼回答。

AI 負責閱讀和整理，Open Mubu 在本機繪圖。手動編輯只需要離線版。

## 本機設定

<details>
<summary>連接 Markdown 資料夾或使用命令列 · 需要 Node.js 20+</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

用電腦版 Chrome 或 Edge 開啟[本機編輯器](http://127.0.0.1:4318/)，點「连接知识库」（連接知識庫）。圖片和可編輯的原始檔會存到筆記旁的 `assets/` 資料夾。選好位置並確認後，編輯器才會把圖片連結插入內文。

將上方範例存為 `interview.md`，再從專案目錄另開終端機執行下列指令。

```sh
node scripts/cli.cjs render interview.md interview.html --reading guided
```

[CLI、Node.js SDK 與 MCP 範例（簡中）](../../API.md)

要安裝 Skill，請將 `skills/jc-mindmap-latest` 複製到用戶端的 Skill 資料夾，並將用戶端環境變數 `JC_MINDMAP_HOME` 設為專案根目錄的絕對路徑。

</details>

---

[回報問題](https://github.com/yht-4403/open-mubu/issues) · [第三方軟體](../../THIRD_PARTY.md) · [MIT 授權條款](../../LICENSE)

Open Mubu 是獨立開發的開源專案，介面與操作方式參考幕布，與幕布官方無隸屬關係。
