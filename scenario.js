/*
 * シナリオファイル（index.html が読み込む外部ファイル）
 *
 * ・このファイルを書き換えると、セリフ・選択肢・背景が変わります（index.html は直さなくてよい）
 * ・別のファイルを使う場合：index.html?s=ファイル名.js
 *   （.json も読めます。ただし .json はローカルサーバー経由で開いたときだけ。ダブルクリックで開く場合は .js）
 *
 * scenes の中は「ラベル: [ 命令, 命令, ... ]」。上から順に実行します。使える命令：
 *   { bg: "画像のパス" }                         背景を切り替える（index.html からの相対パス）
 *   { name: "ロン", text: "セリフ" }              セリフ。name を省くと名前札なし（地の文）。改行は \n
 *   { name: "ロン", text: "…", choices: [        セリフを表示しきったあとに選択肢を出す
 *       { text: "選択肢の文", goto: "ラベル" }, ... ] }
 *   { hud: { left: "東一局", right: "BIRTHDAY MATCH" } }  上のHUDバー（07の麻雀画面用）。hud: null で消す
 *   { bgm: "lounge" }                            BGMを流す。内蔵曲は "lounge"（会話用のラウンジ）と "match"（対局用のフュージョン）。
 *                                                音声ファイルのパス（例 "assets/bgm/song.mp3"）も指定できる。bgm: null で止める。
 *                                                同じ曲を続けて指定しても頭出しはしない
 *   { goto: "ラベル" }                            別のラベルへ移る
 *   { end: true }                                 おしまい（クリックで最初から）
 *   セリフには speed（1文字のミリ秒）を個別に付けられます：{ text: "……", speed: 120 }
 */
window.SCENARIO = {
  title: "ロンちゃん♡エンカウント ふたたび",

  // 文字の速さ（1文字あたりのミリ秒）と、句読点のあとの間（ミリ秒）
  textSpeed: 45,
  punctuationPause: 160,

  // 書体：CDN（Google Fonts）のWebフォント。css は Google Fonts の「埋め込みコード」の URL
  //   ほかの候補： "Kosugi Maru" / "M PLUS Rounded 1c" / "Zen Maru Gothic"
  font: {
    family: "DotGothic16",
    css: "https://fonts.googleapis.com/css2?family=DotGothic16&display=swap"
  },

  // 選択肢を置く位置（画面は 1366×1024。左上からの px）
  choicePos: { x: 40, y: 140 },

  // 音：音量は 0〜1。text は文字が出るときの音（false で消す）、textEvery は何文字に1回鳴らすか
  sound: { bgm: 0.55, se: 0.7, text: true, textEvery: 2 },

  start: "opening",

  scenes: {
    opening: [
      { bg: "assets/bg/06_ss1_scene.png", bgm: "lounge" },
      { name: "ロン", text: "あっ、来てくれたんだ！　待ってたよ。" },
      { name: "ロン", text: "今日はね、12月5日。……なんの日か、わかってるよね？" },
      { name: "ロン", text: "えっ、今日はちゃんと私のこと祝ってくれるんだよね？",
        choices: [
          { text: "もちろん、主役だもんね", goto: "celebrate" },
          { text: "まずは一局打とう",       goto: "mahjong" },
          { text: "プレゼントを渡す",       goto: "present" }
        ] }
    ],

    celebrate: [
      { name: "ロン", text: "ふふっ、わかってるじゃん。" },
      { name: "ロン", text: "じゃあ今夜は、アガるまでカエサナイからね？" },
      { goto: "mahjong" }
    ],

    mahjong: [
      { bg: "assets/bg/07_ss2_scene.png", hud: { left: "東一局", right: "BIRTHDAY MATCH" }, bgm: "match" },
      { text: "――卓に着いて、数巡後。" },
      { name: "ロン", text: "ロン！　大三元、役満だよっ！" },
      { name: "ロン", text: "誕生日のわたしに勝とうなんて、\n百年早いんだから。" },
      { goto: "present" }
    ],

    present: [
      { bg: "assets/bg/08_ss3_scene.png", hud: null, bgm: "lounge" },
      { name: "ロン", text: "わぁ……ケーキまで用意してくれたの？" },
      { name: "ロン", text: "今日は会いに来てくれてありがと。\n来年もちゃんと祝ってね？", speed: 70 },
      { end: true }
    ]
  }
};
