<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../en/README.md">English</a> · <strong>日本語</strong> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="openmind">
  </picture>
</p>

<p align="center">
  <strong>AI と話すたびに、隣のマップに要点が増えていきます。</strong><br>
  クーポンでパンが 50 箱多く売れたのに、利益は 100 元減りました。AI と話しながら、再購入まで含めて図で確かめましょう。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-ja.svg" alt="オフライン版をダウンロード" height="40"></a>
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="../readme/play.svg" alt="30 秒の動画をダウンロード" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">ガイド（中）</a> · <a href="../../API.md">API（中）</a> · <a href="https://github.com/yht-4403/open-mubu/releases">リリース</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.webp" width="100%" alt="30 秒の動画をダウンロード"></a>
</p>

<p align="center"><a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-marketing-15.mp4">30 秒の動画をダウンロード</a> · <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/openmind-bakery.html">動画のパン屋の事例を試す</a></p>

## [コーヒーの事例を試す](https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html)

ファイルを開くと、コーヒーの画像を拡大して HTML のクイズに挑戦できます。例は中国語です。ローカルコマンドと分割表示を使えるデスクトップアプリでは、AI に `./zhitu coffee` の実行と右側での表示を依頼します。「発車まで残り6分なら？ 同じ図に追加して」と続けてみてください。[返金の流れを描いた6種類の図](../../DIAGRAMS.md)は draw.io でも編集できます。

<details>
<summary>コーヒーの事例をプレビュー</summary>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.9.0/open-mubu-coffee.html"><img src="../readme/coffee-preview.webp" alt="コーヒーの例を開き、画像を拡大して HTML クイズに挑戦" width="100%"></a>
</p>

</details>

## 最初のマップを開く

上の **open-mubu.html** をダウンロードし、パソコンの Chrome か Edge で開きます。画面は簡体字中国語です。初回は入門用の文書が開きます。**思维导图** でマップを表示し、**大纲笔记** で元のアウトラインに戻れます。

日本語の例を使うには **粘贴大纲** を押し、下の例を貼り付けて **生成导图** を押します。

<details>
<summary>日本語の例をコピーする</summary>

```markdown
# 枝図の使い方
## 表示を切り替える
- 上部の「思维导图」を押すと、アウトラインがマップになります。
## 階層を変える
- Tab で字下げする
  - 「出発前」の次の行に「天気を調べる」と書いて Tab を押すと、「出発前」の子項目になります。
## 共有方法を選ぶ
- 見るだけの場合
  - 共有したい枝を開いてから PNG に書き出します。閉じた枝の中身は画像に入りません。
- 編集もする場合
  - HTML で渡すと、相手はブラウザで開いて続きを編集できます。
```

</details>

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-ja-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-ja-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-ja-night.svg">
    <img src="../readme/map-ja-day.svg" width="100%" alt="表示の切り替え、階層の変更、共有形式の選び方を示すマップ。">
  </picture>
</p>

説明の末尾で Enter を押すと、同じ階層に項目が増えます。子項目が一つだけのときは番号が付きません。マップの **序号** を押し、↓ で順に読み進めます。Esc で全体に戻ります。

## AI で説明を加える

**粘贴大纲 → 让 AI 帮我写大纲** を開きます。**直述讲解** は短い見出しの下に理由や結果を一、二文で書く形式です。復習には **精简提纲** を選べます。**复制 AI 指令** で指示をコピーし、資料と一緒に AI に渡してください。日本語での回答を指定し、結果を貼り付けます。編集画面からノートが自動送信されることはありません。

## Codex の右側でマップを更新する

[パネルの導入と使い方（中国語）](../../PANEL.md) · macOS または Linux

推奨の標準版には Node.js が同梱されています。OS と CPU に合うものを選んでください。軽量版 `open-mubu-panel.zip` には Node.js 20 以上が必要です。解凍したフォルダを Codex で開き、`./zhitu coffee` を実行して右側に表示するよう依頼します。⌘ K または Ctrl K で折りたたんだ項目を検索できます。「专注」で枝に集中できます。マップと閲覧位置は端末に保存されます。セッション切り替え前にバックアップし、トークンを含む URL は共有しないでください。

## ノードごとに HTML をデザインする

ローカルパネルで項目を右クリックし、「添加 HTML」を選びます。コードを貼り付けるか、[bakery.html](../../examples/bakery.html) をドラッグし、「预览」で確認してから「保存」を押します。「复制 AI 指令」でレイアウト用の指示をコピーできます。色や配置の指定も可能です。各項目は埋め込み CSS を含めて最大 32 KB です。スクリプトの実行や外部リソースの読み込みはできません。

## ローカル環境の設定

<details>
<summary>Markdown フォルダの接続と CLI の使い方（Node.js 20 以上）</summary>

```sh
git clone https://github.com/yht-4403/open-mubu.git
cd open-mubu
npm ci --ignore-scripts
npm start
```

パソコンの Chrome または Edge で[ローカルエディター](http://127.0.0.1:4318/)を開き、**连接知识库**（フォルダを接続）を選びます。画像と編集用ファイルはノートと同じ階層の `assets/` に保存されます。挿入位置を選んで確定すると、本文に画像のリンクが入ります。

上の例を `tutorial.md` として保存し、プロジェクトのディレクトリで別のターミナルを開いて実行します。

```sh
node scripts/cli.cjs render tutorial.md tutorial.html --reading guided
```

[CLI、Node.js SDK、MCP の使用例（中国語）](../../API.md)

Skill を使うには、`skills/jc-mindmap-latest` をクライアントの Skill ディレクトリにコピーします。クライアントの環境変数 `JC_MINDMAP_HOME` に、リポジトリのルートディレクトリの絶対パスを指定してください。

</details>

---

[不具合の報告](https://github.com/yht-4403/open-mubu/issues) · [サードパーティー製ソフトウェア](../../THIRD_PARTY.md) · [MIT ライセンス](../../LICENSE)

openmind は幕布の操作性を参考にした独立のオープンソースプロジェクトです。幕布の公式製品ではありません。
