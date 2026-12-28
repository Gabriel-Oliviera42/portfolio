/* Componente: SheetBlocks — Aba 4 · Desenhos de Canto & Extras (#10, #11, #12)
 *
 * Depende de `sheet-blocks.js` (`window.SheetBlocksCore` e `window.registerSheetBlock`).
 *   #10 .block-doodle -> Moldura leve + rabisco artesanal feito a lápis 2B no canto
 *                        (compass, d20, sword, coffee, quill, stars)
 *   #11 .block-photo  -> Foto / Polaroid vintage presa com cantoneiras de álbum ou fita crepe
 *   #12 .block-folded -> Bilhete dobrado interativo (clique desdobra com vinco central real!)
 */
(function (global) {
  'use strict';

  const C = global.SheetBlocksCore;
  if (!C || typeof global.registerSheetBlock !== 'function') return;

  const {
    makeRng,
    drawHandStroke,
    getGraphiteTile,
    getPaperGrainTile,
    drawMaskingTapeStrip,
    createCanvas,
    scheduleMeasure
  } = C;

  function handSeg(x0, y0, x1, y1, rng, steps) {
    const n = steps || 6;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([
        x0 + (x1 - x0) * t + (rng() - 0.5) * 0.85,
        y0 + (y1 - y0) * t + (rng() - 0.5) * 0.85,
        0.46 + Math.sin(t * Math.PI) * 0.34
      ]);
    }
    return pts;
  }

  /* ==========================================================================
     #10 DESENHOS DE CANTO A LÁPIS 2B (.block-doodle)
     ========================================================================== */
  function drawDoodleCompass(ctx, ink, rng) {
    const cx = 34, cy = 36, r = 20;
    // Círculo externo esboçado à mão com pequena sobreposição
    const ring = [];
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI * 0.5 + (i / 24) * Math.PI * 2.08;
      ring.push([cx + Math.cos(a) * (r + (rng() - 0.5) * 1.1), cy + Math.sin(a) * (r + (rng() - 0.5) * 1.1), 0.45 + Math.sin((i / 24) * Math.PI) * 0.3]);
    }
    drawHandStroke(ctx, ring, ink, 1.5, 0.78);

    // Pontas cardeais principais (N/S/L/O) em forma de agulha
    const longR = 23, midR = 5.5;
    // Agulha Norte (mais escura/sombreada)
    drawHandStroke(ctx, [[cx, cy - longR, 0.3], [cx + midR * 0.8, cy, 0.75]], ink, 1.5, 0.88, { startTaper: 1, endTaper: 1 });
    drawHandStroke(ctx, [[cx, cy - longR, 0.3], [cx - midR * 0.8, cy, 0.75]], ink, 1.5, 0.88, { startTaper: 1, endTaper: 1 });
    drawHandStroke(ctx, [[cx + 1.2, cy - longR + 4, 0.6], [cx + 2.2, cy - 2, 0.8]], ink, 2.2, 0.72);
    // Sul, Leste, Oeste
    drawHandStroke(ctx, [[cx, cy + longR - 2, 0.3], [cx + midR * 0.7, cy, 0.7]], ink, 1.4, 0.82);
    drawHandStroke(ctx, [[cx, cy + longR - 2, 0.3], [cx - midR * 0.7, cy, 0.7]], ink, 1.4, 0.82);
    drawHandStroke(ctx, [[cx + longR - 2, cy, 0.3], [cx, cy - midR * 0.7, 0.7]], ink, 1.4, 0.82);
    drawHandStroke(ctx, [[cx + longR - 2, cy, 0.3], [cx, cy + midR * 0.7, 0.7]], ink, 1.4, 0.82);
    drawHandStroke(ctx, [[cx - longR + 2, cy, 0.3], [cx, cy - midR * 0.7, 0.7]], ink, 1.4, 0.82);
    drawHandStroke(ctx, [[cx - longR + 2, cy, 0.3], [cx, cy + midR * 0.7, 0.7]], ink, 1.4, 0.82);

    // Diagonais menores (NE/NO/SE/SO)
    [0.785, 2.356, 3.927, 5.498].forEach(a => {
      drawHandStroke(ctx, [[cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 0.5], [cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 0.3]], ink, 1.15, 0.65);
    });

    // Letra "N" rabiscada no topo!
    drawHandStroke(ctx, [[cx - 3.2, cy - longR - 2, 0.7], [cx - 3.2, cy - longR - 9, 0.7]], ink, 1.35, 0.9);
    drawHandStroke(ctx, [[cx - 3.2, cy - longR - 9, 0.7], [cx + 3.0, cy - longR - 2, 0.7]], ink, 1.35, 0.9);
    drawHandStroke(ctx, [[cx + 3.0, cy - longR - 2, 0.7], [cx + 3.0, cy - longR - 9, 0.7]], ink, 1.35, 0.9);
  }

  function drawDoodleD20(ctx, ink, rng) {
    const cx = 34, cy = 35, r = 23;
    // Hexágono externo do icosaedro
    const outer = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI) / 3;
      outer.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    for (let i = 0; i < 6; i++) {
      const a = outer[i];
      const b = outer[(i + 1) % 6];
      drawHandStroke(ctx, handSeg(a[0], a[1], b[0], b[1], rng, 5), ink, 1.75, 0.88);
    }
    // Triângulo interno da face principal (apontando pra cima!)
    const ir = r * 0.56;
    const inner = [
      [cx, cy - ir],
      [cx + Math.cos(Math.PI / 6) * ir, cy + Math.sin(Math.PI / 6) * ir],
      [cx - Math.cos(Math.PI / 6) * ir, cy + Math.sin(Math.PI / 6) * ir]
    ];
    for (let i = 0; i < 3; i++) {
      const a = inner[i];
      const b = inner[(i + 1) % 3];
      drawHandStroke(ctx, handSeg(a[0], a[1], b[0], b[1], rng, 5), ink, 1.55, 0.86);
    }
    // Arestas ligando os vértices internos aos externos (geometria real de d20!)
    const edges = [
      [inner[0], outer[0]], [inner[0], outer[1]], [inner[0], outer[5]],
      [inner[1], outer[1]], [inner[1], outer[2]], [inner[1], outer[3]],
      [inner[2], outer[3]], [inner[2], outer[4]], [inner[2], outer[5]]
    ];
    edges.forEach(([p1, p2]) => {
      drawHandStroke(ctx, handSeg(p1[0], p1[1], p2[0], p2[1], rng, 4), ink, 1.15, 0.64);
    });

    // "20" manuscrito dentro da face central + duas faíscas!
    ctx.save();
    ctx.font = '700 13px Caveat, cursive';
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('20', cx, cy + 1.5);
    ctx.restore();

    // Estrelinhas de acerto crítico ao lado
    drawHandStroke(ctx, [[56, 13, 0.3], [62, 13, 0.3]], ink, 1.2, 0.72);
    drawHandStroke(ctx, [[59, 10, 0.3], [59, 16, 0.3]], ink, 1.2, 0.72);
  }

  function drawDoodleSword(ctx, ink, rng) {
    // Espada inclinada em 45° (ponta no topo direito, pomo no canto inferior esquerdo!)
    // Lâmina (2 arestas convergindo na ponta + nervura central)
    drawHandStroke(ctx, handSeg(25, 41, 56, 10, rng, 7), ink, 1.7, 0.88);
    drawHandStroke(ctx, handSeg(29, 45, 56, 10, rng, 7), ink, 1.7, 0.88);
    drawHandStroke(ctx, handSeg(27, 43, 49, 17, rng, 5), ink, 1.0, 0.56);
    // Guarda cruzada levemente curvada
    drawHandStroke(ctx, [[17, 36, 0.5], [27, 43, 0.82], [35, 53, 0.5]], ink, 2.3, 0.92);
    // Punho enrolado + pomo redondo
    drawHandStroke(ctx, handSeg(25, 45, 14, 56, rng, 4), ink, 2.6, 0.88);
    const pomo = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pomo.push([12 + Math.cos(a) * 3.5, 58 + Math.sin(a) * 3.5, 0.65]);
    }
    drawHandStroke(ctx, pomo, ink, 1.6, 0.88);
    // Pequenas estrelinhas de aventura ao redor da lâmina
    [[24, 18, 4.5], [50, 38, 3.8]].forEach(([sx, sy, sz]) => {
      drawHandStroke(ctx, [[sx - sz, sy, 0.3], [sx + sz, sy, 0.3]], ink, 1.2, 0.74);
      drawHandStroke(ctx, [[sx, sy - sz, 0.3], [sx, sy + sz, 0.3]], ink, 1.2, 0.74);
    });
  }

  function drawDoodleCoffee(ctx, ink, rng) {
    // Caneca rústica fumegante esboçada a lápis 2B!
    const topL = 16, topR = 44, topY = 30, botY = 56;
    // Boca elíptica da caneca
    const rim = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      rim.push([30 + Math.cos(a) * 14, topY + Math.sin(a) * 4.2, 0.55 + Math.sin(a) * 0.2]);
    }
    drawHandStroke(ctx, rim, ink, 1.6, 0.86);
    // Laterais e fundo arredondado da caneca
    drawHandStroke(ctx, handSeg(topL, topY, topL + 2, botY, rng, 5), ink, 1.75, 0.88);
    drawHandStroke(ctx, handSeg(topR, topY, topR - 2, botY, rng, 5), ink, 1.75, 0.88);
    drawHandStroke(ctx, [[topL + 2, botY, 0.6], [30, botY + 4.2, 0.8], [topR - 2, botY, 0.6]], ink, 1.75, 0.88);
    // Alça curva na direita
    drawHandStroke(ctx, [[topR - 1, topY + 6, 0.6], [topR + 10, topY + 11, 0.78], [topR + 8, topY + 20, 0.72], [topR - 2, topY + 22, 0.55]], ink, 1.85, 0.86);
    // Pequenas hachuras de sombreamento no lado esquerdo da caneca
    for (let hy = topY + 8; hy <= botY - 4; hy += 4.5) {
      drawHandStroke(ctx, [[topL + 3, hy, 0.5], [topL + 9, hy - 1.5, 0.35]], ink, 1.1, 0.55);
    }
    // 3 fios sinuosos de vapor subindo!
    [23, 30, 37].forEach((vx, idx) => {
      const steam = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        steam.push([vx + Math.sin(t * Math.PI * 2 + idx) * 2.6, topY - 6 - t * 16, 0.35 + Math.sin(t * Math.PI) * 0.35]);
      }
      drawHandStroke(ctx, steam, ink, 1.3, 0.72, { startTaper: 3, endTaper: 4 });
    });
  }

  function drawDoodleQuill(ctx, ink, rng) {
    // Pena de tinteiro esboçada na diagonal + gotinha de tinta!
    drawHandStroke(ctx, [[15, 56, 0.8], [28, 38, 0.75], [44, 21, 0.6], [56, 10, 0.3]], ink, 1.8, 0.90);
    // Contorno das barbas da pena
    drawHandStroke(ctx, [[22, 46, 0.5], [24, 28, 0.72], [38, 15, 0.65], [56, 10, 0.3]], ink, 1.5, 0.82);
    drawHandStroke(ctx, [[24, 47, 0.5], [42, 40, 0.72], [52, 24, 0.62], [56, 10, 0.3]], ink, 1.5, 0.82);
    // Fios internos das barbas
    for (let k = 0; k < 5; k++) {
      const t = 0.28 + k * 0.14;
      const sx = 15 + 41 * t;
      const sy = 56 - 46 * t;
      drawHandStroke(ctx, [[sx, sy, 0.5], [sx - 7, sy - 4, 0.3]], ink, 1.0, 0.58);
      drawHandStroke(ctx, [[sx, sy, 0.5], [sx + 7, sy + 2, 0.3]], ink, 1.0, 0.58);
    }
    // Gotinhas de nanquim perto da ponta
    ctx.save();
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(10, 58, 2.2, 0, Math.PI * 2);
    ctx.arc(16, 61, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDoodleStars(ctx, ink, rng) {
    // Lua crescente + constelação rabiscada!
    const moonOuter = [];
    for (let i = 0; i <= 14; i++) {
      const a = -1.1 + (i / 14) * 3.8;
      moonOuter.push([28 + Math.cos(a) * 14, 34 + Math.sin(a) * 14, 0.5 + Math.sin((i / 14) * Math.PI) * 0.35]);
    }
    drawHandStroke(ctx, moonOuter, ink, 1.75, 0.86);
    const moonInner = [];
    for (let i = 0; i <= 12; i++) {
      const a = -0.9 + (i / 12) * 3.2;
      moonInner.push([33 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, 0.45 + Math.sin((i / 12) * Math.PI) * 0.3]);
    }
    drawHandStroke(ctx, moonInner, ink, 1.55, 0.82);
    // Estrelinhas ao redor
    [[48, 20, 6.5], [52, 42, 4.8], [39, 52, 4.0]].forEach(([sx, sy, sz]) => {
      drawHandStroke(ctx, [[sx - sz, sy, 0.25], [sx, sy, 0.85], [sx + sz, sy, 0.25]], ink, 1.5, 0.86);
      drawHandStroke(ctx, [[sx, sy - sz, 0.25], [sx, sy, 0.85], [sx, sy + sz, 0.25]], ink, 1.5, 0.86);
    });
  }

  function renderDoodleBlock(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-doodle__frame, :scope > .block-doodle__art').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 10;
    const W = w + pad * 2;
    const H = h + pad * 2;

    // 1. Moldura aberta artesanal (cantoneiras esboçadas a lápis 2B deixando o canto do desenho livre!)
    const { canvas: frame, ctx } = createCanvas('block-doodle__frame', W, H, -pad, -pad);
    const ink = el.classList.contains('block-doodle--bic')
      ? '#163770'
      : el.classList.contains('block-doodle--red')
        ? '#841e15'
        : ctx.createPattern(getGraphiteTile(), 'repeat');

    const x0 = pad + 2;
    const y0 = pad + 2;
    const x1 = pad + w - 2;
    const y1 = pad + h - 2;

    // Topo completo + esquerda completa + direita parando antes do doodle + base parando antes do doodle!
    drawHandStroke(ctx, handSeg(x0 - 4, y0, x1 + 4, y0, rng, 12), ink, 2.0, 0.82);
    drawHandStroke(ctx, handSeg(x0, y0 - 4, x0, y1 + 4, rng, 10), ink, 2.0, 0.82);
    drawHandStroke(ctx, handSeg(x1, y0 - 3, x1, Math.max(y0 + 18, y1 - 58), rng, 8), ink, 1.8, 0.78);
    drawHandStroke(ctx, handSeg(x0 - 3, y1, Math.max(x0 + 24, x1 - 66), y1, rng, 10), ink, 1.8, 0.78);

    el.insertBefore(frame, el.firstChild);

    // 2. Canvas dedicado do desenho de canto (68x68px em 2x DPR com leve animação no hover!)
    const artSize = 68;
    const { canvas: art, ctx: actx } = createCanvas('block-doodle__art', artSize, artSize, 0, 0);
    art.style.left = 'auto';
    art.style.top = 'auto';
    const artInk = el.classList.contains('block-doodle--bic')
      ? '#163770'
      : el.classList.contains('block-doodle--red')
        ? '#841e15'
        : actx.createPattern(getGraphiteTile(), 'repeat');

    const kind = (el.dataset.doodle || 'compass').toLowerCase();
    if (kind === 'd20')         drawDoodleD20(actx, artInk, rng);
    else if (kind === 'sword')  drawDoodleSword(actx, artInk, rng);
    else if (kind === 'coffee') drawDoodleCoffee(actx, artInk, rng);
    else if (kind === 'quill')  drawDoodleQuill(actx, artInk, rng);
    else if (kind === 'stars')  drawDoodleStars(actx, artInk, rng);
    else                        drawDoodleCompass(actx, artInk, rng);

    el.appendChild(art);
  }

  registerSheetBlock('.block-doodle', (el, ctx) => {
    if (!el.querySelector(':scope > .block-doodle__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-doodle__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }
    const draw = () => renderDoodleBlock(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #11 MOLDURA DE FOTO / POLAROID COM CANTONEIRAS (.block-photo)
     ========================================================================== */
  function renderPhoto(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-photo__bg, :scope > .block-photo__mounts').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 16;
    const W = w + pad * 2;
    const H = h + pad * 2;

    // 1. Papel fotográfico fosco off-white com sombra real
    const { canvas: bg, ctx } = createCanvas('block-photo__bg', W, H, -pad, -pad);
    const x0 = pad;
    const y0 = pad;

    ctx.save();
    ctx.shadowColor = 'rgba(34, 22, 10, 0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 1.6;
    ctx.shadowOffsetY = 3.5;
    const pg = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    pg.addColorStop(0, '#fcf9f0');
    pg.addColorStop(1, '#f0e8d4');
    ctx.fillStyle = pg;
    ctx.fillRect(x0, y0, w, h);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = ctx.createPattern(getPaperGrainTile(), 'repeat');
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(136, 116, 84, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    ctx.restore();

    el.insertBefore(bg, el.firstChild);

    // 2. Fixação física: 4 cantoneiras triangulares de álbum OU tira de fita crepe no topo!
    const { canvas: mounts, ctx: mctx } = createCanvas('block-photo__mounts', W, H, -pad, -pad);
    if (el.classList.contains('block-photo--tape')) {
      drawMaskingTapeStrip(mctx, pad + w * 0.5, pad + 2, Math.min(78, w * 0.38), 19, (rng() - 0.5) * 0.1, rng);
    } else {
      // 4 cantoneiras triangulares clássicas de álbum de papel kraft escuro/carvão!
      const sz = 20;
      const corners = [
        [x0 - 2, y0 - 2, 1, 1],
        [x0 + w + 2, y0 - 2, -1, 1],
        [x0 - 2, y0 + h + 2, 1, -1],
        [x0 + w + 2, y0 + h + 2, -1, -1]
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        mctx.save();
        mctx.shadowColor = 'rgba(26, 16, 8, 0.28)';
        mctx.shadowBlur = 2.5;
        mctx.shadowOffsetX = sx * 0.8;
        mctx.shadowOffsetY = sy * 1.1;
        mctx.fillStyle = '#332a22';
        mctx.beginPath();
        mctx.moveTo(cx, cy);
        mctx.lineTo(cx + sx * sz, cy);
        mctx.lineTo(cx, cy + sy * sz);
        mctx.closePath();
        mctx.fill();
        mctx.restore();

        // Filete sutil de espessura de papel da cantoneira
        mctx.strokeStyle = 'rgba(255, 244, 222, 0.22)';
        mctx.lineWidth = 0.8;
        mctx.beginPath();
        mctx.moveTo(cx + sx * (sz - 1), cy + sy * 1);
        mctx.lineTo(cx + sx * 1, cy + sy * (sz - 1));
        mctx.stroke();
      });
    }
    el.appendChild(mounts);
  }

  registerSheetBlock('.block-photo', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const tilt = ((rng() > 0.5 ? 1 : -1) * (0.7 + rng() * 1.1)).toFixed(2) + 'deg';
    el.style.setProperty('--block-tilt', tilt);

    const draw = () => renderPhoto(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #12 BILHETE DOBRADO INTERATIVO (.block-folded)
     Papel dobrado ao meio preso com fita crepe no topo; clicar desdobra o papel
     revelando o conteúdo oculto + vinco horizontal realista na dobra!
     ========================================================================== */
  function renderFolded(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-folded__bg, :scope > .block-folded__tape').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 14;
    const W = w + pad * 2;
    const H = h + pad * 2;
    const isOpen = el.classList.contains('is-open');
    const trigger = el.querySelector('.block-folded__trigger');
    const foldY = trigger ? (pad + trigger.offsetHeight) : (pad + 48);

    const { canvas: bg, ctx } = createCanvas('block-folded__bg', W, H, -pad, -pad);
    const x0 = pad;
    const y0 = pad;

    // 1. Sombra do papel dobrado (mais encorpada quando fechado!)
    ctx.save();
    ctx.shadowColor = isOpen ? 'rgba(38, 24, 10, 0.20)' : 'rgba(38, 24, 10, 0.28)';
    ctx.shadowBlur = isOpen ? 5 : 7;
    ctx.shadowOffsetX = 1.0;
    ctx.shadowOffsetY = isOpen ? 2.2 : 3.6;
    const fg = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    fg.addColorStop(0, '#f5ebd1');
    fg.addColorStop(1, '#ede0be');
    ctx.fillStyle = fg;
    ctx.fillRect(x0, y0, w, h);
    ctx.restore();

    // 2. Textura de papel + vinco horizontal físico na linha da dobra!
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    ctx.fillStyle = ctx.createPattern(getPaperGrainTile(), 'repeat');
    ctx.fillRect(x0, y0, w, h);

    if (isOpen) {
      // Sombra suave da dobra aberta atravessando o bilhete no meio
      const crease = ctx.createLinearGradient(0, foldY - 8, 0, foldY + 12);
      crease.addColorStop(0, 'rgba(92, 66, 30, 0)');
      crease.addColorStop(0.45, 'rgba(92, 66, 30, 0.12)');
      crease.addColorStop(0.55, 'rgba(255, 250, 236, 0.55)');
      crease.addColorStop(1, 'rgba(92, 66, 30, 0)');
      ctx.fillStyle = crease;
      ctx.fillRect(x0, foldY - 8, w, 20);
    } else {
      // Borda inferior dupla sugerindo folha dobrada embaixo!
      ctx.fillStyle = 'rgba(136, 108, 66, 0.22)';
      ctx.fillRect(x0 + 2, y0 + h - 3, w - 4, 2.5);
    }

    ctx.strokeStyle = 'rgba(136, 112, 74, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    ctx.restore();

    el.insertBefore(bg, el.firstChild);

    // 3. Tirinha de fita crepe segurando o bilhete dobrado no topo
    const { canvas: tape, ctx: tctx } = createCanvas('block-folded__tape', W, H, -pad, -pad);
    drawMaskingTapeStrip(tctx, pad + w * 0.5, pad + 1, Math.min(72, w * 0.28), 16, (rng() - 0.5) * 0.06, rng);
    el.appendChild(tape);
  }

  registerSheetBlock('.block-folded', (el, ctx) => {
    const trigger = el.querySelector('.block-folded__trigger');
    const panel = el.querySelector('.block-folded__panel');
    if (panel && !panel.parentElement.classList.contains('block-folded__collapse')) {
      const wrap = document.createElement('div');
      wrap.className = 'block-folded__collapse';
      panel.parentNode.insertBefore(wrap, panel);
      wrap.appendChild(panel);
    }

    const draw = () => renderFolded(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);

    if (trigger) {
      const hint = trigger.querySelector('.block-folded__hint');
      function sync() {
        const open = el.classList.contains('is-open');
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (hint) hint.textContent = open ? 'Dobrar ▴' : 'Desdobrar ▾';
      }
      sync();

      trigger.addEventListener('click', () => {
        el.classList.toggle('is-open');
        sync();
        if (ctx.sfx && ctx.sfx.bookmarkClick) ctx.sfx.bookmarkClick('paper');
        // Redesenha ao início e ao final da transição de altura!
        draw();
        setTimeout(draw, 350);
      });
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
