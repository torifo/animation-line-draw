/* ────────────────────────────────────────────
   A·Sc · Line Draw (scroll-synced SVG stroke)
   - 各 .ld-path を全長測定し dashoffset を full→0
   - 進捗 = セクションをどれだけスクロールしたか（位置ベース）
   - 並び順に進捗区間を割り当てて順番に描画
   - 下に同じ線を薄く敷く（下書き）。0% でも何が描かれるかが見える
   - 横になぞると、その分だけ頁をスクロールする
   - ピッカーがあれば、図形ライブラリ SHAPES のキーから札を自動生成。押すと線が走って替わる
   - prefers-reduced-motion なら何も隠さず、出来上がりの絵のまま
   viewBox 基準は 0 0 800 600。
   ──────────────────────────────────────────── */

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ── SVG フラグメント生成ヘルパー ── */
  const path = (d, accent) => `<path class="ld-path${accent ? ' ld-accent' : ''}" d="${d}"/>`;
  const circle = (cx, cy, r, accent) =>
    `<circle class="ld-path${accent ? ' ld-accent' : ''}" cx="${cx}" cy="${cy}" r="${r}"/>`;

  // 正多角形（rot=-90°で頂点を上に）
  const polygon = (cx, cy, r, sides, rot = -Math.PI / 2) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * 2 * Math.PI) / sides;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `M${pts.join(' L')} Z`;
  };

  // アルキメデスのらせん
  const spiral = (cx, cy, turns, spacing, step = 0.18) => {
    const max = turns * 2 * Math.PI;
    let d = '';
    for (let t = 0; t <= max; t += step) {
      const r = spacing * t;
      const x = (cx + r * Math.cos(t)).toFixed(1);
      const y = (cy + r * Math.sin(t)).toFixed(1);
      d += `${d ? 'L' : 'M'}${x} ${y} `;
    }
    return d.trim();
  };

  // 星（n 角星：外接 R と内接 r を交互に）
  const star = (cx, cy, R, r, points = 5, rot = -Math.PI / 2) => {
    const pts = [];
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? R : r;
      const a = rot + (i * Math.PI) / points;
      pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`);
    }
    return `M${pts.join(' L')} Z`;
  };

  /* ── 図形ライブラリ（キーがピッカーのラベルになる） ── */
  const SHAPES = {
    'エンブレム':
      circle(400, 300, 230) +
      path('M400 60 L640 300 L400 540 L160 300 Z') +
      path('M100 300 L700 300') +
      path('M400 40 L400 560') +
      circle(400, 300, 96, true),

    'スター':
      path(star(230, 210, 130, 52, 5)) +
      path(star(560, 170, 95, 38, 5)) +
      path(star(410, 415, 160, 64, 5)) +
      path(star(155, 445, 62, 25, 5)) +
      path(star(650, 440, 78, 31, 5), true),

    'キューブ':
      path('M315 215 L575 215 L575 475 L315 475 Z') +
      path('M225 125 L485 125 L485 385 L225 385 Z') +
      path('M315 215 L225 125 M575 215 L485 125 M575 475 L485 385 M315 475 L225 385'),

    'スパイラル':
      path(spiral(400, 300, 3.5, 11)),

    '同心円':
      circle(400, 300, 80) +
      circle(400, 300, 145) +
      circle(400, 300, 210) +
      circle(400, 300, 255, true),

    '六角':
      path(polygon(275, 235, 135, 6)) +
      path(polygon(545, 215, 105, 6)) +
      path(polygon(415, 430, 125, 6)) +
      path(polygon(645, 430, 70, 6), true),

    '三角':
      path(polygon(255, 235, 150, 3)) +
      path(polygon(560, 215, 120, 3, Math.PI / 2)) +
      path(polygon(420, 435, 165, 3)) +
      path(polygon(650, 445, 80, 3, Math.PI / 6), true),
  };

  const init = (root) => {
    const svg = root.querySelector('.ld-svg');
    const stage = root.querySelector('.ld-sticky');
    const fill = root.querySelector('.ld-bar-fill');
    const pct = root.querySelector('[data-ld-pct]');
    if (!svg || !stage) return;
    // ピッカーは部品の中に置くか、外に置いて data-ld-picker="部品の id" で結ぶ
    const picker = root.querySelector('[data-ld-picker]') ||
      (root.id && document.querySelector(`[data-ld-picker="${root.id}"]`));
    let lines = [], top = 0, range = 1, frame = 0;

    const draw = () => {
      frame = 0;
      const progress = clamp((scrollY - top) / range, 0, 1);
      lines.forEach(({ el, len }, i) => {
        el.style.strokeDashoffset = (len + 4) * (1 - clamp(progress * lines.length - i, 0, 1));
      });
      fill?.style.setProperty('--ld-p', progress);
      if (pct) pct.textContent = `${Math.round(progress * 100)}%`;
    };
    const request = () => { frame ||= requestAnimationFrame(draw); };

    const measure = (el) => {
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len} ${len + 9}`;   // 隙間を 9 長くし、始まる前は 4 余分にずらす（丸い線端が点で残らない）
      return { el, len };
    };

    // 下書きを敷いてから、線の長さを測って隠す
    const prepare = () => {
      if (reduce) return;
      const draft = document.createElementNS(svg.namespaceURI, 'g');
      draft.setAttribute('class', 'ld-draft');
      draft.innerHTML = svg.innerHTML;
      draft.querySelectorAll(':not(g, .ld-path)').forEach((el) => el.remove());
      svg.prepend(draft);
      const all = [...svg.querySelectorAll('.ld-path')].map(measure);
      lines = all.filter(({ el }) => !draft.contains(el));
      draw();
      // 下書きも線も、走って現れる。終わりの姿は、そのときのスクロール位置のまま
      all.forEach(({ el, len }) =>
        el.animate([{ strokeDashoffset: len + 4, offset: 0 }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' }));
    };

    if (picker) {
      const show = (chip) => {
        svg.innerHTML = SHAPES[chip.textContent];   // svg.innerHTML は SVG 名前空間でパースされる
        [...picker.children].forEach((b) => b.setAttribute('aria-pressed', b === chip));
        prepare();
      };
      Object.keys(SHAPES).forEach((name) => {
        const b = document.createElement('button');
        b.className = 'ld-chip';
        b.type = 'button';
        b.textContent = name;
        b.addEventListener('click', () => show(b));
        picker.append(b);
      });
      // ←→ で隣の札へ（↑↓ はスクロール＝描く操作に残す）
      picker.addEventListener('keydown', (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!step) return;
        const chips = [...picker.children];
        const next = chips.at((chips.indexOf(e.target) + step) % chips.length);
        next.focus();
        next.click();
      });
      show(picker.children[0]);
    } else prepare();

    if (reduce) return;
    root.classList.add('is-live');

    // 位置は、大きさが変わったとき（書体が遅れて届く・画面の向きが変わる）だけ測る
    const resized = new ResizeObserver(() => {
      top = root.getBoundingClientRect().top + scrollY;
      range = Math.max(1, root.offsetHeight - stage.offsetHeight);
      request();
    });
    resized.observe(document.body);
    resized.observe(stage);

    // 画面の外ではスクロールを聞かない
    new IntersectionObserver((entries) => {
      const listen = entries.at(-1).isIntersecting ? addEventListener : removeEventListener;
      listen('scroll', request, { passive: true });
      request();
    }).observe(root);

    // 横になぞった分だけ頁をスクロールする（縦の流しは touch-action でブラウザに任せる）
    stage.addEventListener('pointerdown', (down) => {
      if (down.button || !down.isPrimary || down.target.closest('a, button')) return;
      const from = scrollY;
      const width = svg.getBoundingClientRect().width;
      const end = new AbortController();
      const { signal } = end;
      let dragging = false;
      addEventListener('pointermove', (move) => {
        const dx = move.clientX - down.clientX;
        dragging ||= Math.abs(dx) > 8;
        if (!dragging) return;
        scrollTo({ top: clamp(from + (dx / width) * range, Math.min(from, top), Math.max(from, top + range)), behavior: 'instant' });
      }, { signal });
      ['pointerup', 'pointercancel'].forEach((type) => addEventListener(type, () => end.abort(), { signal }));
    });
  };

  document.querySelectorAll('[data-line-draw]').forEach(init);
})();
