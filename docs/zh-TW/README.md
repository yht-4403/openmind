<p align="center">
  <a href="../../README.md">简体中文</a> · <strong>繁體中文</strong> · <a href="../en/README.md">English</a> · <a href="../ja/README.md">日本語</a> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="openmind">
  </picture>
</p>

<p align="center">
  <strong>心智圖 · 左邊聊，右邊畫</strong><br>
  麵包店發券後多賣了 50 盒，怎麼反而少賺了 100 元？跟 AI 一起讀《市場營銷原理（全球版·第15版）》，邊聊邊畫出原因。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-tw.svg" alt="下載離線編輯器" height="40"></a>
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="../readme/play.svg" alt="下載 30 秒示範影片" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">指南（簡中）</a> · <a href="../../API.md">API（簡中）</a> · <a href="https://github.com/yht-4403/open-mubu/releases">版本紀錄</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.webp" width="100%" alt="下載 30 秒示範影片"></a>
</p>

<p align="center"><a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4">下載 30 秒示範影片</a> · <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html">試用影片中的麵包店案例</a></p>

## [試用咖啡定價案例](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html)

雙擊檔案，點咖啡圖片放大，再展開 HTML 問答。支援本機命令和分割畫面的桌面端可請 AI 執行 `./zhitu coffee`，在右側開啟範例。再問「如果只剩 6 分鐘就發車呢？加在同一張圖上」。也可以把[六種退款關係圖](../../DIAGRAMS.md)交給同事用 draw.io 繼續編輯。

<details>
<summary>展開咖啡案例預覽</summary>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html"><img src="../readme/coffee-preview.webp" alt="開啟咖啡範例，放大配圖，再試試 HTML 問答" width="100%"></a>
</p>

</details>

## 打開第一張心智圖

下載上方的 **open-mubu.html**，用電腦上的 Chrome 或 Edge 開啟。介面為簡體中文。第一次開啟會看到「openmind 入门」。點 **思维导图** 查看心智圖，點 **大纲笔记** 回到大綱。

想試試繁體中文範例，點 **粘贴大纲**，貼上下方內容，再點 **生成导图**。

<details>
<summary>複製繁體中文範例</summary>

```markdown
# openmind 入門
## 切換檢視
- 點上方的「思维导图」，大綱就會變成一張圖。
## 調整層級
- 在大綱裡按 Tab 縮排
  - 在「出發前」的下一行寫「查天氣」，按 Tab 後，「查天氣」就成了「出發前」的子項。
## 選擇分享格式
- 對方只需要看圖
  - 匯出 PNG 前先展開想分享的分支，收起的內容不會出現在圖片裡。
- 對方還要編輯
  - 匯出 HTML，對方用瀏覽器開啟檔案就能繼續編輯。
```

</details>

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-tw-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-tw-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-tw-night.svg">
    <img src="../readme/map-tw-day.svg" width="100%" alt="三個分支說明如何切換檢視、調整層級和選擇分享格式。">
  </picture>
</p>

在說明末尾按 Enter 新增同層項目。同層只有一項時不顯示序號。點 **序号** 開始引導閱讀，按 ↓ 逐項看，按 Esc 回到全圖。

## 讓 AI 解釋每個要點

開啟 **粘贴大纲 → 让 AI 帮我写大纲**。選 **直述讲解**，標題簡短，最後一層會用一兩句話說明原因或結果。複習時可選 **精简提纲**。點 **复制 AI 指令**，將指令和材料交給 AI，再將回覆貼回來。編輯器不會自動傳送筆記。

## 在 Codex 右側同步更新心智圖

[面板安裝與試用（簡體中文）](../../PANEL.md) · macOS 或 Linux

建議選擇適用於作業系統和處理器的標準版，已內含 Node.js。輕量版 `open-mubu-panel.zip` 使用現有的 Node.js 20 以上版本。在 Codex 開啟解壓後的資料夾，請它執行 `./zhitu coffee` 並在右側開啟範例。按 ⌘ K 或 Ctrl K 搜尋收起的主題，點「专注」聚焦分支。導圖和閱讀位置儲存在本機。切換對話前請備份，勿分享含憑證的網址。

## 為節點加上自訂 HTML

在本機面板中，右鍵點選主題，選「添加 HTML」。貼上原始碼或拖入 [bakery.html](../../examples/bakery.html)，確認預覽後儲存。點「复制 AI 指令」取得排版建議，也可以指定自己的風格。每個節點最多 32 KB，支援內嵌 CSS，不執行指令碼或載入外部資源。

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

將上方範例存為 `tutorial.md`，再從專案目錄另開終端機執行下列指令。

```sh
node scripts/cli.cjs render tutorial.md tutorial.html --reading guided
```

[CLI、Node.js SDK 與 MCP 範例（簡中）](../../API.md)

要安裝 Skill，請將 `skills/jc-mindmap-latest` 複製到用戶端的 Skill 資料夾，並將用戶端環境變數 `JC_MINDMAP_HOME` 設為專案根目錄的絕對路徑。

</details>

---

[回報問題](https://github.com/yht-4403/open-mubu/issues) · [第三方軟體](../../THIRD_PARTY.md) · [MIT 授權條款](../../LICENSE)

openmind 是獨立開發的開源專案，介面與操作方式參考幕布，與幕布官方無隸屬關係。
