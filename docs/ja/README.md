<p align="center">
  <a href="../../README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../en/README.md">English</a> · <strong>日本語</strong> · <a href="../ko/README.md">한국어</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../readme/brand-night.svg">
    <img src="../readme/brand-day.svg" width="100%" alt="Open Mubu">
  </picture>
</p>

<p align="center">
  <strong>アウトラインとマインドマップを相互に編集</strong><br>
  HTML を開くだけ。オフラインで使えます。
</p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html"><img src="../readme/download-ja.svg" alt="オフライン版をダウンロード" height="40"></a>
  &nbsp;
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="../readme/play.svg" alt="12 秒のデモを見る（60 fps、MP4）" title="12 秒のデモを見る（60 fps、MP4）" height="40"></a>
</p>

<p align="center"><a href="../../GUIDE.md">ガイド（中）</a> · <a href="../../API.md">API（中）</a> · <a href="https://github.com/yht-4403/open-mubu/releases">リリース</a> · <a href="../../LICENSE">MIT</a></p>

<p align="center">
  <a href="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.mp4"><img src="https://github.com/yht-4403/open-mubu/releases/download/v0.7.0/open-mubu.webp" alt="旅行の撮影計画をマインドマップに変換し、枝を一つずつ表示するデモ" width="100%"></a>
</p>

## 面接の準備をマップにする

[オフライン版](https://github.com/yht-4403/open-mubu/releases/latest/download/open-mubu.html)を開きます。画面の表示は簡体字中国語です。**粘贴大纲**（アウトラインの貼り付け）を選び、下の例を貼り付けて <kbd>⌘</kbd> / <kbd>Ctrl</kbd> + <kbd>Enter</kbd> を押します。見出しが枝になり、字下げで階層が決まります。

```markdown
# 面接の準備
## 求人票を読む
- 重要な条件を三つ選ぶ
## 経験を振り返る
- 条件に合う事例を一つ選ぶ
  - 自分の役割
  - 成果の確かめ方
## 質問を用意する
- 入社後の三か月で期待されること
```

<p align="center">
  <picture>
    <source media="(max-width: 560px) and (prefers-color-scheme: dark)" srcset="../readme/map-ja-small-night.svg">
    <source media="(max-width: 560px)" srcset="../readme/map-ja-small-day.svg">
    <source media="(prefers-color-scheme: dark)" srcset="../readme/map-ja-night.svg">
    <img src="../readme/map-ja-day.svg" width="100%" alt="面接の準備を、求人票、経験、質問の三つに分けたマインドマップ">
  </picture>
</p>

- **構成を変える**　**大纲笔记**（アウトライン）で複数行をドラッグして選び、<kbd>Tab</kbd> でまとめて字下げします。**思维导图**（マインドマップ）に戻ると変更を確認できます。
- **一つずつ練習する**　右側の **序号**（番号）をクリックします。<kbd>↓</kbd> で次の枝に進み、<kbd>Esc</kbd> で全体表示に戻ります。
- **共有する**　画像なら PNG または SVG、相手にも編集してほしい場合は HTML で書き出します。HTML には折りたたんだ内容も含まれます。共有前にご確認ください。

## AI で面接のメモを整理する

ローカルファイルを読める AI クライアントに [Open Mubu Skill](../../skills/jc-mindmap-latest/SKILL.md) を設定して、次のように依頼します。

> 面接メモを読んで、うまく答えられなかった質問を三つ選んでください。答えに足りなかった点と、次回どう答えるかを質問ごとにマインドマップにまとめてください。

メモを整理するのは AI クライアントです。Open Mubu は手元の端末でマップを描画します。手動で編集する場合は AI は不要です。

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

上の例を `interview.md` として保存し、プロジェクトのディレクトリで別のターミナルを開いて実行します。

```sh
node scripts/cli.cjs render interview.md interview.html --reading guided
```

[CLI、Node.js SDK、MCP の使用例（中国語）](../../API.md)

Skill を使うには、`skills/jc-mindmap-latest` をクライアントの Skill ディレクトリにコピーします。クライアントの環境変数 `JC_MINDMAP_HOME` に、リポジトリのルートディレクトリの絶対パスを指定してください。

</details>

---

[不具合の報告](https://github.com/yht-4403/open-mubu/issues) · [サードパーティー製ソフトウェア](../../THIRD_PARTY.md) · [MIT ライセンス](../../LICENSE)

Open Mubu は幕布の操作性を参考にした独立のオープンソースプロジェクトです。幕布の公式製品ではありません。
