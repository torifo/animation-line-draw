# A·Sc · ライン描画スクロール

> スクロール進捗に同期して SVG のストロークが順に引かれていく演出。下へ巻くと描かれ、上へ戻すと逆再生で消える。進捗＝スクロール位置なので、途中で止めれば描きかけのまま留まる。図形はピッカーで切り替え可能（エンブレム / スター / キューブ / スパイラル / 同心円 / 六角 / 三角）。

**Live demo**: https://torifo.github.io/animation-line-draw/

![動きの見本](./preview.gif)

## 概要

| 項目 | 内容 |
|---|---|
| ジャンル | A · 幾何学・パターン |
| 用途 | Sc · スクロール連動 |
| 主な参考 | Apple（AirPods Pro 等の製品ページ）, Codrops |
| 依存 | なし（Pure HTML + CSS + Vanilla JS） |
| 推奨配置 | プロダクト紹介、ステップ解説、図解の段階的提示 |


## スキルとして導入 / Install as a skill

このリポジトリは Claude Code / Codex CLI 共通の **`SKILL.md`**（オープン標準）を同梱しており、AI エージェントのスキルとして使えます。リポジトリ自体をスキルディレクトリへリンクするだけです。

This repo ships a cross-agent **`SKILL.md`** (open standard) usable by both Claude Code and Codex CLI. Just link the repo into the agent's skills directory.

```bash
# Claude Code
ln -s "$(pwd)" ~/.claude/skills/anim-line-draw
# Codex CLI
ln -s "$(pwd)" ~/.codex/skills/anim-line-draw
```

エージェントを再起動すると `description` に基づき自動でマッチします（スキル名: `anim-line-draw`）。
Restart the agent; it is matched automatically by the skill's `description` (skill name: `anim-line-draw`).

## 仕組み（位置ベース）

1. 各 `.ld-path` の全長を `getTotalLength()` で測り、`stroke-dasharray = 全長`、`stroke-dashoffset = 全長`（＝未描画）にする。その下に同じ線を薄く敷き（`.ld-draft`）、0% でも何が描かれるかが見えるようにする
2. スクロールごとに進捗 `progress = (scrollY - section.top) / (section.height - sticky.height)` を 0〜1 で算出
3. 要素を DOM の並び順に均等分割し、要素 `i` は区間 `[i/n, (i+1)/n]` で `dashoffset` を全長 → 0 へ。先頭の線から順に描かれる
4. 上へ戻すと `progress` が下がり、`dashoffset` が戻る＝逆再生で消える
5. 絵を横になぞると、なぞった分だけ頁をスクロールする。描く量はいつもスクロール位置から決まる

> wave-parallax（B·Sc）はスクロール「速度」ベースだったが、ライン描画は「どこまで描けたか＝スクロール位置」が本質なので**位置ベースが正しい**。両者は意図的に別方式。

## 組み込み手順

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

## カスタマイズ可能な CSS 変数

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

## アクセシビリティ

- `prefers-reduced-motion: reduce` のとき、スクロール連動を行わず、出来上がりの絵をふつうの高さで静止表示する（背の高い区間・進み具合の棒と数字は出ない）。JS が動かないときも同じ姿になる
- 意味のある図には `role="img"` と `aria-label` を付け、飾りなら `aria-hidden="true"` にする
- 横になぞる操作は、ふつうのスクロール（キーボードも可）と同じ結果になる近道で、この操作でしかできないことは無い
- ピッカーのチップは高さ 46px の `button`。選んでいるものは `aria-pressed` で伝える

## パフォーマンス

- スクロール更新は `requestAnimationFrame` で 1 フレーム 1 回に間引き
- `IntersectionObserver` で、セクションが視野外のときはスクロールを聞かない
- セクションの位置は、頁や絵の大きさが変わったとき（書体が遅れて届く・画面の向きが変わる）だけ `ResizeObserver` で測り直す
- 全長は userspace（viewBox）基準なので表示サイズが変わっても再測定不要

## 制約 / 既知の挙動

- `getTotalLength()` が使えない要素（`text`・`image` 等）は非対応。`path` に変換して使う
- `display:none` の中では、線の長さを測れないことがある。タブや折りたたみの中に置くときは、見える状態で読み込む
- 頁そのもののスクロールに連動する。中でスクロールする箱（`overflow:auto`）の中や、`overflow:hidden` の親の中では動かない
- 多数の長い path を同時に描く場合、`stroke-dashoffset` 更新コストに注意
- 進捗は「セクション内のスクロール位置」に紐付くため、セクションが画面より低いと描き切れない。`--ld-scroll` は `100vh` より十分大きく

## ライセンス

[MIT](LICENSE) © 2026 torifo

ANIMATION DESIGN STUDY の一部として公開（コピペ自由）。
