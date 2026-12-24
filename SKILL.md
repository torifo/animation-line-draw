---
name: anim-line-draw
description: "Geometric / pattern scroll-linked animation (pure HTML/CSS/JS, no deps). Use when you need a scroll-linked effect with a geometric / pattern feel — e.g. プロダクト紹介、ステップ解説、図解の段階的提示. スクロール進捗に同期して SVG のストロークが順に引かれていく演出。下へ巻くと描かれ、上へ戻すと逆再生で消える。進捗＝スクロール位置なので、途中で止めれば描きかけのまま留まる。図形はピッカーで切り替え可能（エンブレム / スター / キューブ / スパイラル / 同心円 / 六角 / 三角）。"
---

# anim-line-draw (A·Sc · ライン描画スクロール)

Pure HTML + CSS + vanilla JS, **zero dependencies**. スクロール進捗に同期して SVG のストロークが順に引かれていく演出。下へ巻くと描かれ、上へ戻すと逆再生で消える。進捗＝スクロール位置なので、途中で止めれば描きかけのまま留まる。図形はピッカーで切り替え可能（エンブレム / スター / キューブ / スパイラル / 同心円 / 六角 / 三角）。

## When to use / 使いどころ
- **EN:** a *scroll-linked* effect with a *geometric / pattern* feel.
- **JP:** 幾何学・パターン × スクロール連動。推奨配置: プロダクト紹介、ステップ解説、図解の段階的提示

## Bundled assets / 同梱アセット
This skill folder is the reference implementation — copy from these files:
- `index.html` — full working demo (open to preview)
- `style.css` — component styles are the block from `COMPONENT` to `END COMPONENT`; the rest is the demo page
- `script.js` — the self-contained logic
- `README.md` — full human-facing doc (JP): mechanism, accessibility, constraints

## How to apply / 組み込み手順
Copy the component CSS block from `style.css` and the script from `script.js` (no build step), then follow the markup/parameters below.

### 1. 2 ファイルをコピー

`style.css` の `COMPONENT` から `END COMPONENT` までと、`script.js` を移植先へ（下の例では `line-draw.css`・`line-draw.js`）。外部依存ゼロ。

### 2. マークアップ

```html
<link rel="stylesheet" href="./line-draw.css">

<!-- この区間のスクロールで描かれる（背の高さは JS が動いたときだけ付く） -->
<section class="line-draw" data-line-draw>
  <div class="ld-sticky">           <!-- sticky で描画中ずっと画面中央に留まる -->
    <svg class="ld-svg" viewBox="0 0 800 600" role="img" aria-label="図の説明">   <!-- 飾りなら aria-hidden="true" -->
      <path   class="ld-path" d="…" />
      <circle class="ld-path ld-accent" cx="400" cy="300" r="96" />
    </svg>
    <!-- 進み具合の棒と数字。どちらも無くてよい -->
    <div class="ld-bar" aria-hidden="true"><span class="ld-bar-fill"></span></div>
    <span class="ld-pct" data-ld-pct aria-hidden="true">0%</span>
  </div>
</section>

<script src="./line-draw.js"></script>   <!-- body の終わりに置く -->
```

- `.ld-path` は `path` のほか、`circle`・`rect`・`line`・`polyline`・`polygon`・`ellipse` でも可（`getTotalLength()` が使える要素）。`<g>` や `transform` の中にあってもよい
- DOM の並び順 = 描画順
- `.ld-accent` を足すとアクセント色（`--ld-accent`）になる
- 薄い下書き（同じ線の写し）は JS が下に敷く。マークアップには書かない
- セクションの高さ（`--ld-scroll`）が描画に使うスクロール量。長いほどゆっくり描かれる
- 縦に流すと描かれ、絵を横になぞっても同じように進む（なぞった分だけ頁がスクロールする）

### 3. 図形を切り替える（ギャラリー型）

`script.js` の `SHAPES` オブジェクトにエントリを足すだけで、ピッカー（`[data-ld-picker]`）にチップが自動生成される。値は SVG フラグメント文字列で、各要素に `class="ld-path"` を付ける（`svg.innerHTML` は SVG 名前空間でパースされる）。

```html
<!-- .ld-sticky の中、<svg> のすぐ下に置く。押したその場で絵が替わるのが見える（デモはこの形） -->
<div class="ld-picker" data-ld-picker role="group" aria-label="図形を選択"></div>

<!-- どうしても部品の外に置くときは、部品の id を書いて結ぶ -->
<div class="ld-picker" data-ld-picker="draw" role="group" aria-label="図形を選択"></div>
<section class="line-draw" data-line-draw id="draw">…</section>
```

ピッカーを置くと、`<svg>` の中身は `SHAPES` の先頭に入れ替わる。自分の線だけを描くときはピッカーを置かない（`SHAPES` と生成ヘルパーは消してよい）。

```js
const SHAPES = {
  'エンブレム': circle(400,300,230) + path('M400 60 L640 300 ...') + ...,
  'スター':     path(star(400,300,230,92,5)) + circle(400,300,96,true),
  // 追加例：
  '五角':       path(polygon(400,300,230,5)),
};
```

付属の生成ヘルパー（viewBox `0 0 800 600` 基準）：

| ヘルパー | 生成するもの |
|---|---|
| `path(d, accent?)` | 任意の path |
| `circle(cx, cy, r, accent?)` | 円 |
| `polygon(cx, cy, r, sides, rot?)` | 正多角形 |
| `star(cx, cy, R, r, points?, rot?)` | 星（外接 R / 内接 r） |
| `spiral(cx, cy, turns, spacing, step?)` | アルキメデスのらせん |

- チップを押すと下書きと線が走って現れ、**現在のスクロール進捗のまま** 新しい図形に替わる（0% なら下書きだけが替わる。最初から見たいなら一度上へ戻す）
- チップは 7 つほど、名前は 5 文字まで。幅 320〜360px で 2 行に収まり、絵・チップ・進み具合が 1 画面に入る
- 図形ごとに要素数が違っても OK（並び順に進捗を均等分割）
- チップは Tab・Enter・Space に加えて ←→ でも選べる（↑↓ はスクロール＝描く操作に残す）

## Customize / カスタマイズ
### カスタマイズ可能な CSS 変数
| 変数 | 役割 | デフォルト |
|---|---|---|
| `--ld-stroke` | 線の色 | `#0a0a0a` |
| `--ld-accent` | `.ld-accent` を付けた線の色 | `#ff2d55` |
| `--ld-draft` | 下書きの線の色（`transparent` で消える） | `#b3afa0` |
| `--ld-width` | 線の太さ（狭い画面では 1.5 倍になる） | `2` |
| `--ld-scroll` | 描画に使うスクロール区間（セクション高さ） | `260vh` |
| `--ld-top` | 画面の上に固定した帯の高さ（その下で絵が中央に来る） | `0px` |

### よくある調整例

```css
/* ゆっくり丁寧に描く */
.line-draw{ --ld-scroll:400vh; }

/* 極細の製図線 */
.line-draw{ --ld-width:1; --ld-stroke:#0066ff; }
```

## 流用するときの決まり / Rules when reusing
- **使う所 / Where it fits** — 手順・構造・ロゴなど、線の順番に意味がある図に、1 頁 1〜2 か所。写真や塗りの絵、すぐ読ませたい情報には使わない。 / Use it once or twice per page for figures whose drawing order means something; not for photos, filled art, or information people need at once.
- **線の数 / Number of strokes** — `.ld-path` は 3〜8 本を目安にする。1 本ごとに同じ長さの区間が割り当たるので、短い線が多いときは 1 本の `path`（`M… M…`）にまとめる。 / Keep 3–8 `.ld-path`; every element gets an equal share of the scroll, so merge short strokes into one `path`.
- **指で触ったとき / Touch** — 縦の流しがそのまま描く操作。横になぞると、なぞった分だけ頁が進む。縦の流し・慣性・ピンチを奪わない（`touch-action:pan-y pinch-zoom`）。 / Vertical scrolling draws; a horizontal drag scrolls the page by the same share. Never take over vertical panning or pinch zoom.
- **動きを減らす設定・JS なし / Reduced motion and no JS** — 出来上がりの絵を、ふつうの高さで 1 枚見せる。線を隠すのは JS だけにし、CSS や HTML で先に隠さない。 / Show the finished figure at its natural height. Only the script hides strokes, never the CSS or markup.
- **重くしない / Keep it light** — 位置は大きさが変わったときだけ測り、スクロールは部品が見えている間だけ聞く。回し続ける `requestAnimationFrame` や、毎回の `getBoundingClientRect` を足さない。 / Measure only when sizes change and listen to scroll only while the section is visible; add no endless `requestAnimationFrame` and no per-frame `getBoundingClientRect`.
- **やらないこと / Don't** — 親に `overflow:hidden`・`overflow:auto` を付けない（sticky が効かなくなる。`overflow:clip` はよい）。進捗をなめらかに遅らせない（途中で止めれば描きかけのまま留まる、が崩れる）。 / Don't put the section inside `overflow:hidden|auto` (use `clip`), and don't ease or delay the progress: stopping the scroll must leave the drawing exactly there.

---
> Full mechanism, accessibility and known constraints: see **`README.md`** / 詳細・機構・アクセシビリティは README.md 参照。
