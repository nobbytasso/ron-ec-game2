# ロンちゃん♡エンカウント ふたたび ― 仮想ゲーム画面デモ

イラストボード「ロンちゃん♡エンカウント ふたたび」（2026年12月5日のバースデーイベント用）の裏面に載せた3枚のゲーム画面を、ブラウザで動く恋愛アドベンチャーゲーム風のデモにしたものです。

- セリフは1文字ずつ浮かび上がるように表示されます
- セリフ・選択肢・背景は外部ファイル `scenario.js` から読み込みます（HTMLを直さずに話を書き換えられます）
- ビルドや外部ライブラリは不要です。静的ファイルだけで動きます

## 動かし方

- **いちばん簡単**：`index.html` をダブルクリックしてブラウザで開く
- **ローカルサーバー**（`.json` のシナリオを使う場合はこちら）

  ```sh
  python -m http.server 8000
  # → http://localhost:8000/
  ```

- **GitHub Pages**：リポジトリの Settings → Pages で、ブランチのルート（`/`）を公開すると、そのまま動きます

書体は Google Fonts から読み込むため、ネット接続が必要です（つながらない場合は端末の和文フォントで表示されます）。

### 操作

| 操作 | キー・マウス |
|---|---|
| 次へ（表示途中なら全文を出す） | クリック／Enter／Space |
| 選択肢を選ぶ | ↑↓／マウスを乗せる |
| 選択肢を決める | クリック／Enter |

## ファイル構成

```
index.html        画面とゲームの仕組み（HTML／CSS／JavaScript を1ファイルに）
scenario.js       シナリオ（セリフ・選択肢・背景・設定）
assets/bg/        背景のシーン画像（1366×1024）
reference/        元のスクリーンショット（*_screen.png）とUIだけの画像（*_ui.png）。見た目合わせの参考用で、ゲームでは使わない
```

## シナリオの書き方（scenario.js）

`scenes` に「ラベル: [命令, 命令, …]」を並べます。上から順に実行されます。

```js
window.SCENARIO = {
  title: "ロンちゃん♡エンカウント ふたたび",
  textSpeed: 45,          // 1文字あたりのミリ秒
  punctuationPause: 160,  // 句読点のあとの間（ミリ秒）
  font: { family: "DotGothic16", css: "https://fonts.googleapis.com/css2?family=DotGothic16&display=swap" },
  choicePos: { x: 40, y: 140 },  // 選択肢の位置（画面左上からのpx）
  start: "opening",
  scenes: {
    opening: [
      { bg: "assets/bg/06_ss1_scene.png" },
      { name: "ロン", text: "あっ、来てくれたんだ！" },
      { name: "ロン", text: "どうする？", choices: [
          { text: "一局打とう", goto: "mahjong" },
          { text: "プレゼントを渡す", goto: "present" } ] }
    ],
    mahjong: [ /* … */ ]
  }
};
```

| 命令 | 内容 |
|---|---|
| `{ bg: "パス" }` | 背景を切り替える（クロスフェード）。パスは `index.html` からの相対パス |
| `{ name: "ロン", text: "セリフ" }` | セリフ。`name` を省くと名前札なし（地の文）。改行は `\n`。`speed` で1文字のミリ秒を個別に指定できる |
| `choices: [{ text, goto }, …]` | セリフに付けると、表示しきったあとに選択肢を出す |
| `{ hud: { left: "東一局", right: "BIRTHDAY MATCH" } }` | 画面上のHUDバー（麻雀画面用）。`hud: null` で消す |
| `{ goto: "ラベル" }` | 別のラベルへ移る |
| `{ end: true }` | おしまい（クリックで最初から） |

別のシナリオファイルを使うときは `index.html?s=other.js` で開きます。`.json` も読めますが、ブラウザの制限により、ローカルサーバー経由で開いたときだけです。

## UIの仕様

元のスクリーンショットのUI（`reference/*_ui.png`）と同じ寸法・色で、CSSで描いています。画面は 1366×1024 固定で、ウィンドウの大きさに合わせて拡大縮小します。

| 部品 | 位置・大きさ（px） | 色など |
|---|---|---|
| メッセージウィンドウ | x 36〜1330、y 752〜996、角丸20 | 紺 `rgb(38,59,89)` 80%、水色の枠6px、内側に白35%の線2px |
| 名前札 | x 66〜、y 716〜774、角丸14 | 水色 `rgb(184,223,244)`、紺の枠4px、42px |
| 本文 | x 92〜、1行目の上端 y 804 | 白・48px・行送り72px、影（3,3）紺 |
| 選択肢 | 左上 (40,140)、高さ74・間隔18、角丸14 | 白88%（選択中は水色＋▶）、紺の枠4px、44px |
| HUDバー | 高さ50 | 紺92%、下に水色の線4px、左に水色のタグ |

書体：元のスクリーンショットは Adobe Fonts の AB Koki Maru ですが、Webでは使えないため、似た雰囲気のドット調フォント [DotGothic16](https://fonts.google.com/specimen/DotGothic16)（Google Fonts、SIL Open Font License）を使っています。`scenario.js` の `font` で変更できます（候補：Kosugi Maru、M PLUS Rounded 1c、Zen Maru Gothic）。
