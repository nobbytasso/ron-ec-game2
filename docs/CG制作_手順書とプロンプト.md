# ゲーム用CG：制作の手順書とプロンプト（台本v1・全4エンド）

台本 `ron_encounter_futatabi_scenario_v1.md` の「作るアセット」を作るための手順です。
台本はすでに `scenario.js` に組み込み済みです。まだ無い絵の場面は手持ちの絵（06の店内）で代わりに進み、`assets/bg/` に決まった名前の絵を置いた時点で、その絵に切り替わります。

- 👤＝あなたの作業（ChatGPTのGPT Imageで生成して保存）／🤖＝Claudeの作業（確認・仕上げ・合成）
- ゲーム画面は 1366×1024（4:3）。生成は **1536×1024（横長）** で行い、🤖が左右を切って4:3にします

---

## 1. 作るもの一覧

| 順 | ファイル名（`assets/bg/`） | 優先度 | 作り方 | 使う場面 |
|---|---|---|---|---|
| 1 | `title.png` | 必須 | 🤖 合成（生成なし） | タイトル画面。ボード用の元絵（01キャラ・02背景・03ロゴ）を4:3に組み直す |
| 2 | `happy_champagne.png` | 必須 | 👤 生成 → 🤖 仕上げ | Happy：「誕生日おめでとう」でシャンパンをひと口。卓にアジの干物定食 |
| 3 | `bad_venue.png` | 優先 | 👤 生成 → 🤖 合成 | Bad：撤収中の明るい会場。ボードの絵と「刷られた袖」は🤖が合成する |
| 4 | `bad_venue_b.png` | 優先 | 🤖 合成（生成なし） | Bad：3の差分。ボードに刷られた手だけが先に上がっている |
| 5 | `normal_tile.png` | 優先 | 👤 生成 → 🤖 仕上げ | Normal：卓すれすれから、牌（＝主人公）を拾い上げるロンを見上げる |
| 6 | `happy_open.png` | 任意 | 👤 生成 → 🤖 仕上げ | Happy：開店した『ひらきなおり』。暖簾の文字は🤖が入れる |

既存の来店（06）・大三元（07）・ケーキ（08）はそのまま使います。

**おすすめの順番**：2 → 5 → 3 → 6（1と4は🤖が作る。1はいつでも、4は3ができてから）

---

## 2. 手順（1枚ごとに繰り返す）

### 2-1. 👤 生成する
1. ChatGPTで **新しいチャット** を開く（前の絵の影響を避けるため、1枚につき1チャット）
2. 各プロンプトの「添付」に書いた画像を、**書いた順番で** 添付する
3. プロンプトの枠の中を **全部そのまま** 貼り付けて送る
4. 縦長や正方形で出てきたら「横長 1536×1024 で作り直して」と送る
5. 保存先：`03-generated/game_cg/<ファイル名>/<ファイル名>_v01.png`（2枚目以降は v02, v03 …）
   - 例：`03-generated/game_cg/happy_champagne/happy_champagne_v01.png`

### 2-2. 🤖 確認する（ゲート）
保存したら「happy_champagne_v01 を生成した」のように伝えてください。🤖が次を確認し、必要なら修正用のプロンプトを書きます。

- ロンの顔・髪・衣装が 01（設定シート）と同じ人物に見えるか
- 見せ場（顔・手・グラス・アジなど）が **画面の上から約70%以内** にあるか（下の30%はメッセージウィンドウで隠れる）
- 左右の端 85px に大事なものが無いか（4:3に切るときに落ちる）
- 文字・ロゴ・UI・吹き出しが描かれていないか
- 指の数、麻雀牌の形、食べ物の形が崩れていないか
- 06〜08と並べて、同じゲームの絵に見えるか（ドット感・色味）

### 2-3. 🤖 仕上げる
合格した版を🤖がゲーム用に仕上げます（あなたの作業はありません）。

```bash
python tools/prep_cg.py <合格した画像> happy_champagne --match --check
```

- 4:3（1366×1024）に切り抜いて `assets/bg/happy_champagne.png` に保存する
- `--match`：色味を06に寄せる／`--pixel 2`：06〜08よりなめらかに出たときにドット感を足す／`--check`：メッセージウィンドウの位置を重ねた確認画像を `tools/` に書き出す
- `bad_venue`・`happy_open` は、このあと🤖が合成（ボードの絵・刷られた袖・暖簾の文字）を行います

### 2-4. ゲームで確かめる
- `index.html` を開き直すと、新しい絵に切り替わります（`scenario.js` は直さなくてよい）
- 各エンドへの行き方（選択肢の番号）：
  - True：1つ目どちらでも → 小皿を持っていく → ロンの分を取って、隣の椅子を引く
  - Happy：1つ目どちらでも → 小皿を持っていく → その網で何焼いてるの？
  - Normal：1つ目どちらでも → もう一局、卓に誘う → 客やめる。ふたりで帰ろう
  - Bad：1つ目どちらでも → もう一局、卓に誘う → ボードの中の袖を指さす

---

## 3. 共通ルール（プロンプトを自分で作る・直すときも）

### 3-1. 添付画像
| 画像 | ファイル | 役割 |
|---|---|---|
| Image 1 | `03-generated/01_main_visual/01_main_1-S_FINAL.png`（設定シート） | ロンの顔・髪・衣装の見本 |
| Image 2 | `assets/bg/06_ss1_scene.png`（このリポジトリ。プロジェクト側は `03-generated/06_ss1/06_ss1_scene.png`） | 仕上がり（ドット感・色味）の見本 |

- 添付した絵の **構図をそのまま写してしまう** ことがある（前の工程で、01を添付すると01と同じ絵が出た）。そのため、プロンプトで「Image 2 は仕上がりの見本だけ。構図・ポーズ・部屋は写さない」と必ず書く
- それでも Image 2 と同じ構図が出たら、**Image 2 を外して Image 1 だけで作り直す**。色味とドット感は🤖が `--match --pixel 2` で合わせる

### 3-2. スタイル指定の範囲（プロジェクトの決まり）
- XMLの `illustration_style_lock`（下の CHARACTER STYLE）は **ロンにだけ** 使う
- 背景は、やわらかい手描き調の BACKGROUND STYLE を使う
- そのうえで、絵全体を 06〜08 と同じ「90年代後半のPC恋愛ゲームのCG（ドット感）」に仕上げる（FINISH）

### 3-3. プロンプトの組み立て方（テンプレート）
新しいCGが必要になったら、下の順に並べるだけでプロンプトになります。2〜6のブロックは共通で、変えるのは 7（SCENE）だけです。

1. 画像の役割の宣言（Image 1・Image 2 で何を見るか）
2. FINISH（絵全体の仕上がり）
3. CHARACTER STYLE（ロンにだけ）
4. CHARACTER（ロンの見た目）
5. BACKGROUND STYLE（背景にだけ）
6. LAYOUT（画面サイズ・切り抜き・メッセージウィンドウ・文字なし）
7. SCENE（場面・カメラ・ロンの動きと表情・小物・光・雰囲気）
8. AVOID（避けるもの）

SCENE の書き方のコツ
- カメラ（だれの目線か、高さ、距離）を最初に書く。主人公は描かない（手や袖だけ）
- 見せ場を「画面の上から何％の位置に、切らずに」と書く
- 食べ物・牌など形が大事な物は、部品を並べて書く（皿、焼き目、白飯、味噌汁…）
- 文字が必要な物（暖簾、伝票、名刺など）は **無地で描かせて、文字は🤖が入れる**

### 3-4. うまくいかないとき
| 症状 | 対処 |
|---|---|
| 06と同じ構図・同じポーズになる | 新しいチャットで、Image 2 を外して作り直す |
| 顔が別人・衣装が違う | 「Keep Ron's face, hair and costume exactly as in Image 1」を先頭にもう一度書いて作り直す |
| 文字や看板の字が入る | 「Remove all text and letters. Keep everything else the same.」と送る（直らなければ🤖が消す） |
| 見せ場がメッセージウィンドウの位置に来る | 「Move the camera down / zoom out slightly so that ___ is in the upper two thirds」と送る |
| 部分修正を頼むと全体が描き直されて崩れる | 部分修正は頼まず、作り直すか🤖の合成で直す |
| なめらかすぎて06〜08と浮く | そのままでよい。🤖が `--pixel 2` でドット感を足す |

---

## 4. 共通ブロック（各プロンプトに入っているもの）

各プロンプトにはすでに全部入っているので、ここは読むだけで大丈夫です。

```
FINISH (whole image): a late-1990s Japanese PC dating-sim event CG. Pixel-art finish, as if painted at 683×512 and enlarged 2×: crisp hard pixel edges, a limited palette of about 64 colors, light ordered dithering only on large gradients. No smooth airbrush gradients, no photorealism, no 3D-render look, no film grain.

CHARACTER STYLE (apply to Ron only): 2D anime/game illustration. Minimal linework, simple iconic silhouette, large simplified shapes, strong form-defining shadows, hard-edged cel shading, sculptural volume, bold tonal separation. Fewer lines and larger, clearer shapes; describe form through silhouette, planes and hard-edged shadows rather than micro-detail. Avoid over-rendering, excessive linework, soft airbrush shading, gradient-heavy rendering, photorealistic textures and uniform high-density detail. Priority: shape > silhouette > volume > tonal separation > detail.

CHARACTER: Ron, the heroine shown in Image 1. Keep her face, eyes, hair and costume exactly as in Image 1: long straight black hair with blunt bangs, deep blue eyes, slim natural build (do not exaggerate chest, hips or thighs); white fur panda hood with round black ears and a black-and-white gingham bow; black-and-white China-style top with white fur trim, flower frog buttons, light-blue tassels and a gingham bow at the chest; black fur arm warmers with white fur cuffs.

BACKGROUND STYLE (apply to the background only): soft hand-painted anime background art of the late 1990s, simplified shapes, gentle depth of field, soft glow around lights, aerial perspective; cool light-blue, white and navy palette. It must sit behind the character calmly.

LAYOUT (game screen, 1536×1024 landscape):
- The left and right 85 px will be cropped away; keep everything important inside the central 1366 px.
- The bottom 30 % (below y ≈ 700) will be covered by a dialogue box. Put faces, hands and the key objects above that line; keep the bottom 30 % a quiet surface (table top, felt, floor).
- No text, letters, numbers, logos, signs with writing, UI, speech bubbles, borders or watermarks anywhere.
```

---

## 5. プロンプト

### ② happy_champagne（必須）— Happy「誕生日おめでとう」

**添付**：Image 1＝設定シート `01_main_1-S_FINAL.png`／Image 2＝`06_ss1_scene.png`
**使う台詞**：「アジの干物定食、ひとつ」。膳が届いて「誕生日おめでとう」。ロンがシャンパンをひと口飲む。〜「次は大盛りな。」まで

```
Image 1 = character sheet: use it ONLY for Ron's face, hair and costume.
Image 2 = a finished screen from the same game: use it ONLY for the drawing finish, the pixel look and the colors. Do NOT copy its composition, pose, camera angle or room layout.
Draw a NEW event CG for the same game.

FINISH (whole image): a late-1990s Japanese PC dating-sim event CG. Pixel-art finish, as if painted at 683×512 and enlarged 2×: crisp hard pixel edges, a limited palette of about 64 colors, light ordered dithering only on large gradients. No smooth airbrush gradients, no photorealism, no 3D-render look, no film grain.

CHARACTER STYLE (apply to Ron only): 2D anime/game illustration. Minimal linework, simple iconic silhouette, large simplified shapes, strong form-defining shadows, hard-edged cel shading, sculptural volume, bold tonal separation. Fewer lines and larger, clearer shapes; describe form through silhouette, planes and hard-edged shadows rather than micro-detail. Avoid over-rendering, excessive linework, soft airbrush shading, gradient-heavy rendering, photorealistic textures and uniform high-density detail. Priority: shape > silhouette > volume > tonal separation > detail.

CHARACTER: Ron, the heroine shown in Image 1. Keep her face, eyes, hair and costume exactly as in Image 1: long straight black hair with blunt bangs, deep blue eyes, slim natural build (do not exaggerate chest, hips or thighs); white fur panda hood with round black ears and a black-and-white gingham bow; black-and-white China-style top with white fur trim, flower frog buttons, light-blue tassels and a gingham bow at the chest; black fur arm warmers with white fur cuffs.

BACKGROUND STYLE (apply to the background only): soft hand-painted anime background art of the late 1990s, simplified shapes, gentle depth of field, soft glow around lights, aerial perspective; cool light-blue, white and navy palette. It must sit behind the character calmly.

LAYOUT (game screen, 1536×1024 landscape):
- The left and right 85 px will be cropped away; keep everything important inside the central 1366 px.
- The bottom 30 % (below y ≈ 700) will be covered by a dialogue box. Put faces, hands and the key objects above that line; keep the bottom 30 % a quiet surface (table top, felt, floor).
- No text, letters, numbers, logos, signs with writing, UI, speech bubbles, borders or watermarks anywhere.

SCENE: Ron's birthday night in a small blue-and-white Chinese-style restaurant bar (round lattice windows, pale lanterns, a few light-blue balloons), seen from the customer's seat at the counter.
- CAMERA: first-person view of the customer sitting at the counter, at eye level, looking slightly down. The viewer is never shown.
- RON: on the other side of the counter, facing the viewer, framed from the chest up in the upper part of the picture. She has just clinked glasses with the viewer and is taking a small sip from a champagne flute of pale-gold sparkling wine: the rim of the glass touches her lips, her eyes look at the viewer over the glass, a soft happy blush.
- FOOD (the most detailed and brightest object, fully visible, not cut off, placed between 42 % and 68 % of the picture height): a Japanese set meal on a dark lacquered tray on the counter in front of her: a grilled butterflied horse mackerel (aji no himono) with glossy golden-brown crisp skin and small blistered bubbles, a little mound of grated daikon, a bowl of white rice, a bowl of miso soup, a small dish of pickles, chopsticks on a rest. A second champagne flute stands next to the tray.
- The picture should feel as if the viewer's attention has already moved from Ron to the fish: the fish is in sharp focus, Ron slightly softer.
- LIGHT: warm lantern light on the food and Ron's face, cool blue room behind.
- MOOD: cozy, warm, a little funny.

AVOID: other people, text, menus with writing, a dialogue box, a second character, sake bottles with labels, cut-off tray or fish.
```

**合格の目安**：アジの皮の照り・白飯・味噌汁が、画面の上から7割以内に全部入っている／グラスがロンの口元にある／視線がこちら

---

### ⑤ normal_tile（優先）— Normal「牌から見上げるロン」

**添付**：Image 1＝設定シート `01_main_1-S_FINAL.png`／Image 2＝`06_ss1_scene.png`
**使う台詞**：「視界が低い。皿の縁が頭より高い。」〜伝票まで

```
Image 1 = character sheet: use it ONLY for Ron's face, hair and costume.
Image 2 = a finished screen from the same game: use it ONLY for the drawing finish, the pixel look and the colors. Do NOT copy its composition, pose, camera angle or room layout.
Draw a NEW event CG for the same game.

FINISH (whole image): a late-1990s Japanese PC dating-sim event CG. Pixel-art finish, as if painted at 683×512 and enlarged 2×: crisp hard pixel edges, a limited palette of about 64 colors, light ordered dithering only on large gradients. No smooth airbrush gradients, no photorealism, no 3D-render look, no film grain.

CHARACTER STYLE (apply to Ron only): 2D anime/game illustration. Minimal linework, simple iconic silhouette, large simplified shapes, strong form-defining shadows, hard-edged cel shading, sculptural volume, bold tonal separation. Fewer lines and larger, clearer shapes; describe form through silhouette, planes and hard-edged shadows rather than micro-detail. Avoid over-rendering, excessive linework, soft airbrush shading, gradient-heavy rendering, photorealistic textures and uniform high-density detail. Priority: shape > silhouette > volume > tonal separation > detail.

CHARACTER: Ron, the heroine shown in Image 1. Keep her face, eyes, hair and costume exactly as in Image 1: long straight black hair with blunt bangs, deep blue eyes, slim natural build (do not exaggerate chest, hips or thighs); white fur panda hood with round black ears and a black-and-white gingham bow; black-and-white China-style top with white fur trim, flower frog buttons, light-blue tassels and a gingham bow at the chest; black fur arm warmers with white fur cuffs.

BACKGROUND STYLE (apply to the background only): soft hand-painted anime background art of the late 1990s, simplified shapes, gentle depth of field, soft glow around lights, aerial perspective; cool light-blue, white and navy palette. It must sit behind the character calmly.

LAYOUT (game screen, 1536×1024 landscape):
- The left and right 85 px will be cropped away; keep everything important inside the central 1366 px.
- The bottom 30 % (below y ≈ 700) will be covered by a dialogue box. Put faces, hands and the key objects above that line; keep the bottom 30 % a quiet surface (table top, felt, floor).
- No text, letters, numbers, logos, signs with writing, UI, speech bubbles, borders or watermarks anywhere.

SCENE: the viewer has turned into a small white mahjong tile lying on the mahjong table. Everything is seen from the tile.
- CAMERA: extreme low angle from the surface of the table, a worm's-eye view with a slightly wide lens. Near the camera, the rim of a small plate, a glass and a few standing mahjong tiles look huge and tower above the viewpoint. The teal-blue table felt fills the bottom of the picture.
- RON: leaning over the table and looking straight down into the camera with her ordinary gentle, kind smile — soft eyes, relaxed mouth, exactly her everyday sweet face (not scary, not crazy, no dark shadows on her face). Her face is in the upper half of the picture.
- HAND (the second focal point): her right hand comes down toward the camera from above, thumb and index finger very large in the foreground (center-right, upper two thirds), about to pick the viewer up carefully, like picking up something precious. The black fur arm warmer with its white fur cuff is visible at the wrist. Correct five-finger anatomy.
- Optional small detail: a tiny reflection of a white mahjong tile in her pupils.
- SETTING: the same blue-and-white shop at night, the ceiling with pale lanterns seen from below, out of focus. The room feels quiet and empty; slightly cooler and dimmer than Image 2.
- MOOD: tender on the surface, quietly unsettling underneath — achieved only by the camera height and scale, not by horror effects.

AVOID: horror filters, blood, red light, distorted faces, text, other people, tiles with wrong or random symbols near the camera (keep nearby tiles plain white or showing their backs).
```

**合格の目安**：普段どおりのやさしい顔／手前の指が大きい（指の数が正しい）／カメラが卓すれすれの高さだと分かる

---

### ③ bad_venue（優先）— Bad「撤収中の明るい会場」

ゲームの店ではなく、**ゲームを遊んでいた現実の会場** です。ボードの絵柄と「刷られた袖」は、生成では正確に描けないため、🤖があとから合成します（ボードの面は無地で描かせます）。

**添付**：Image 1＝設定シート `01_main_1-S_FINAL.png`／Image 2＝`06_ss1_scene.png`
**使う台詞**：「顔を上げると、撤収中の明るい会場だった。」〜暗転の前まで

```
Image 1 = character sheet: use it ONLY for Ron's face, hair and costume.
Image 2 = a finished screen from the same game: use it ONLY for the drawing finish and the pixel look. Do NOT copy its composition, pose, room or its fantasy lighting.
Draw a NEW event CG for the same game.

FINISH (whole image): a late-1990s Japanese PC dating-sim event CG. Pixel-art finish, as if painted at 683×512 and enlarged 2×: crisp hard pixel edges, a limited palette of about 64 colors, light ordered dithering only on large gradients. No smooth airbrush gradients, no photorealism, no 3D-render look, no film grain.

CHARACTER STYLE (apply to Ron only): 2D anime/game illustration. Minimal linework, simple iconic silhouette, large simplified shapes, strong form-defining shadows, hard-edged cel shading, sculptural volume, bold tonal separation. Fewer lines and larger, clearer shapes; describe form through silhouette, planes and hard-edged shadows rather than micro-detail. Avoid over-rendering, excessive linework, soft airbrush shading, gradient-heavy rendering, photorealistic textures and uniform high-density detail. Priority: shape > silhouette > volume > tonal separation > detail.

CHARACTER: Ron, the heroine shown in Image 1. Keep her face, eyes, hair and costume exactly as in Image 1: long straight black hair with blunt bangs, deep blue eyes, slim natural build (do not exaggerate chest, hips or thighs); white fur panda hood with round black ears and a black-and-white gingham bow; black-and-white China-style top with white fur trim, flower frog buttons, light-blue tassels and a gingham bow at the chest; black fur arm warmers with white fur cuffs.

BACKGROUND STYLE (apply to the background only): soft hand-painted anime background art of the late 1990s, simplified shapes, gentle depth of field, aerial perspective. It must sit behind the character calmly.

LAYOUT (game screen, 1536×1024 landscape):
- The left and right 85 px will be cropped away; keep everything important inside the central 1366 px.
- The bottom 30 % (below y ≈ 700) will be covered by a dialogue box. Put faces, hands and the key objects above that line; keep the bottom 30 % a quiet surface (table top, felt, floor).
- No text, letters, numbers, logos, signs with writing, UI, speech bubbles, borders or watermarks anywhere.

SCENE: the REAL world, not the game. A small event space being cleared after a birthday event. It must look clearly different from the game's fantasy shop: plain, bright, ordinary.
- LIGHT: flat white ceiling lights, bright and even, everyday atmosphere; white walls, a folding table, a few cardboard boxes.
- BALLOONS: a balloon stand made of light-blue and white balloons, half taken apart, some balloons slightly deflated.
- BOARD: a large landscape-format illustration board (A3 size, about 42 × 30 cm, thin rigid panel) that was mounted on the balloon stand is being taken down. Its printed face must be a PLAIN, FLAT, EVENLY LIT PALE-BLUE RECTANGLE with no picture on it (the artwork will be added later). All four corners and edges of the board must be clearly visible. The board is tilted slightly toward the camera, in the center-right of the picture, between about 12 % and 62 % of the picture height and about 40 % to 88 % of the width.
- CAMERA: first-person view of a visitor. The viewer's LEFT HAND enters from the lower left and holds the lower-left corner of the board. The viewer's sleeve: a dark charcoal-gray coat sleeve with a short loose RED thread fraying from the cuff edge, clearly visible. The viewer's right hand holds a smartphone at the right edge, mid-height, its screen turned slightly away.
- RON: standing just left of the board, peeling a strip of masking tape off the board's top edge. A small piece of tape is stuck to the tip of her right index finger. She looks at the viewer with a casual, relaxed smile, as if asking "thanks — are you heading home?". Her face in the upper half of the picture.
- MOOD: ordinary end-of-event calm, slightly too bright.

AVOID: lanterns, Chinese lattice windows, fantasy glow, a dialogue box, any picture or text on the board face, other people in focus, red elements other than the frayed thread.
```

**合格の目安**：ボードの面が無地で、四隅が見えている／手前の袖の赤いほつれが見える／ロンの指先にテープ／照明が白く、店とはっきり違う

**🤖の合成（生成のあと）**
1. ボードの面に、実際のイラストボード（`05-psd/イラストボード-Ron-20261205FINAL(修正版).jpg`）を遠近に合わせて貼り、ドット感をそろえる
2. ボードの中のスクリーンショット（07の対局画面）の位置に、手前と同じ「赤いほつれの袖と手」を同じ角度で刷り込む → `bad_venue.png`
3. 刷られた手だけを、手を振るように上げた版を作る → `bad_venue_b.png`（差分）

---

### ⑥ happy_open（任意）— Happy「ひらきなおり」開店

数か月後の秋の場面なので、ロンは **私服** です（顔・髪は同じ）。暖簾は無地で描かせ、店の名前は🤖が入れます（店の内側から見るので、文字は裏返しになります）。

**添付**：Image 1＝設定シート `01_main_1-S_FINAL.png`／Image 2＝`06_ss1_scene.png`
**使う台詞**：「秋、『自然派海産物店　ひらきなおり』開店。」〜最後まで

```
Image 1 = character sheet: use it ONLY for Ron's face and hair. Her costume is different in this picture (see CHARACTER).
Image 2 = a finished screen from the same game: use it ONLY for the drawing finish, the pixel look and the colors. Do NOT copy its composition, pose, camera angle or room.
Draw a NEW event CG for the same game.

FINISH (whole image): a late-1990s Japanese PC dating-sim event CG. Pixel-art finish, as if painted at 683×512 and enlarged 2×: crisp hard pixel edges, a limited palette of about 64 colors, light ordered dithering only on large gradients. No smooth airbrush gradients, no photorealism, no 3D-render look, no film grain.

CHARACTER STYLE (apply to Ron only): 2D anime/game illustration. Minimal linework, simple iconic silhouette, large simplified shapes, strong form-defining shadows, hard-edged cel shading, sculptural volume, bold tonal separation. Fewer lines and larger, clearer shapes; describe form through silhouette, planes and hard-edged shadows rather than micro-detail. Avoid over-rendering, excessive linework, soft airbrush shading, gradient-heavy rendering, photorealistic textures and uniform high-density detail. Priority: shape > silhouette > volume > tonal separation > detail.

CHARACTER: Ron, the heroine shown in Image 1, months later on an ordinary autumn day. Same face, deep blue eyes, long straight black hair with blunt bangs, slim natural build. NO panda hood and NO China costume: a casual outfit — a light-blue knit cardigan over a white blouse.

BACKGROUND STYLE (apply to the background only): soft hand-painted anime background art of the late 1990s, simplified shapes, gentle depth of field, soft sunlight, aerial perspective. It must sit behind the character calmly.

LAYOUT (game screen, 1536×1024 landscape):
- The left and right 85 px will be cropped away; keep everything important inside the central 1366 px.
- The bottom 30 % (below y ≈ 700) will be covered by a dialogue box. Put faces, hands and the key objects above that line; keep the bottom 30 % a quiet surface (table top, felt, floor).
- No text, letters, numbers, logos, signs with writing, UI, speech bubbles, borders or watermarks anywhere.

SCENE: opening day of a tiny natural seafood shop on a Japanese shopping street, autumn morning.
- CAMERA: first-person view of the shop owner standing behind a plain wooden counter. The viewer is never shown.
- SHOP: small and clean; sun-dried horse mackerel on bamboo drying racks, a small charcoal grill, wooden shelves. At the entrance behind Ron hangs a short indigo noren curtain, seen from inside the shop: PLAIN indigo cloth with NO letters or symbols (the name will be added later). Through the doorway, a sunny shopping street, softly out of focus.
- RON: the first customer, sitting at the counter facing the viewer. She silently holds out an empty rice bowl toward the viewer with both hands, asking for rice, with a cheeky satisfied smile. In front of her on the counter: a plate with a freshly grilled horse mackerel with golden-brown glossy skin, and a small bowl of miso soup.
- The noren, Ron's face, the rice bowl and the fish must all be in the upper two thirds of the picture.
- MOOD: bright, warm, a happy punch line.

AVOID: text on the noren or anywhere else, price tags with writing, the panda costume, other customers in focus.
```

**合格の目安**：暖簾が無地／ロンが茶碗を差し出している／私服でもロンと分かる

---

### ① title（必須）— 🤖が合成（生成なし）

ボード用の元絵を4:3に組み直します。あなたの作業はありません。

- 背景：`02_bg_FINAL.png`（縦長）から、月と屋根が入る上側を4:3で切り出す
- 右：`01_main_FINAL.png` のロン（耳の上から太ももあたりまで）
- 左：`03_logo_FINAL.png`（15°傾けたまま）
- 下中央は「クリックでスタート」が出るので空けておく。開始の案内はHTMLが重ねる
- 06〜08と並べて浮く場合は、`--pixel 2` と同じ処理でドット感をそろえる

---

## 6. ファイルの置き場所

| もの | 場所 |
|---|---|
| 生成した元画像（全版） | プロジェクトの `03-generated/game_cg/<ファイル名>/<ファイル名>_vNN.png` |
| ゲームで使う絵（仕上げ後） | このリポジトリの `assets/bg/<ファイル名>.png`（1366×1024） |
| 仕上げスクリプト | `tools/prep_cg.py` |
| 台本 | プロジェクトの `ron_encounter_futatabi_scenario_v1.md`（ゲームへの組み込みは `scenario.js`） |
