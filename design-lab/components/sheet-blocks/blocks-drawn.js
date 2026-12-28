/* Componente: SheetBlocks — Aba 2 · Desenhados à Mão (#04, #05, #06)
 *
 * Depende de `sheet-blocks.js` (`window.SheetBlocksCore` e `window.registerSheetBlock`).
 *   #04 .block-sketch  -> Caixa esboçada à mão (quinas cruzadas ┼, traço duplo, sombra hachurada 2B)
 *   #05 .block-ornate  -> Moldura dupla à nanquim com filigranas de canto + vão medido para o título
 *   #06 .block-callout -> Aquarela orgânica translúcida + barra chanfrada/hachurada + ícone desenhado
 */
(function (global) {
  'use strict';

  const C = global.SheetBlocksCore;
  if (!C || typeof global.registerSheetBlock !== 'function') return;

  const {
    makeRng,
    drawHandStroke,
    getGraphiteTile,
    createCanvas,
    scheduleMeasure
  } = C;

  function sampleHandLine(x0, y0, x1, y1, rng, bowAmp, jitter) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(8, Math.round(dist / 16));
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = dist || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bow = (rng() - 0.5) * 2 * (bowAmp || 1.6);
    const jit = jitter != null ? jitter : 0.75;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const arch = Math.sin(t * Math.PI) * bow;
      const x = x0 + dx * t + nx * arch + (rng() - 0.5) * jit;
      const y = y0 + dy * t + ny * arch + (rng() - 0.5) * jit;
      const pr = 0.44 + Math.sin(t * Math.PI) * 0.34 + (rng() - 0.5) * 0.08;
      pts.push([x, y, Math.max(0.2, Math.min(0.95, pr))]);
    }
    return pts;
  }

  function resolveInk(el, ctx, prefix) {
    if (el.classList.contains(prefix + '--red'))     return '#841e15';
    if (el.classList.contains(prefix + '--bic'))     return '#173a72';
    if (el.classList.contains(prefix + '--nanquim')) return '#241e18';
    if (el.classList.contains(prefix + '--sepia'))   return '#45311e';
    return ctx.createPattern(getGraphiteTile(), 'repeat');
  }

  /* ==========================================================================
     #04 CAIXA ESBOÇADA À MÃO (.block-sketch)
     4 traços independentes cruzando nos cantos (┼) + variação --double e
     sombra externa hachurada em diagonal a lápis 2B (--hatch)!
     ========================================================================== */
  function renderSketch(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-sketch__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 16;
    const W = w + pad * 2;
    const H = h + pad * 2;
    const { canvas, ctx } = createCanvas('block-sketch__canvas', W, H, -pad, -pad);

    const ink = resolveInk(el, ctx, 'block-sketch');
    const isDouble = el.classList.contains('block-sketch--double');
    const isHatch = el.classList.contains('block-sketch--hatch');

    const x0 = pad + 2;
    const y0 = pad + 2;
    const x1 = pad + w - 2;
    const y1 = pad + h - 2;

    // 1. Sombra externa hachurada em diagonal a lápis 2B (borda direita + base!)
    if (isHatch) {
      const graphite = ctx.createPattern(getGraphiteTile(), 'repeat');
      const depth = 9;
      const step = 5.2;
      // Hachura na borda direita
      for (let hy = y0 + 8; hy <= y1 + depth - 2; hy += step) {
        const j = (rng() - 0.5) * 1.4;
        const p1 = [x1 + 1.5, hy + j, 0.55];
        const p2 = [x1 + depth + (rng() - 0.5) * 1.8, hy + 4.8 + j, 0.34];
        drawHandStroke(ctx, [p1, p2], graphite, 1.45, 0.58, { startTaper: 1, endTaper: 3 });
      }
      // Hachura na borda inferior
      for (let hx = x0 + 8; hx <= x1 + 4; hx += step) {
        const j = (rng() - 0.5) * 1.4;
        const p1 = [hx + j, y1 + 1.5, 0.55];
        const p2 = [hx + 5.0 + j, y1 + depth + (rng() - 0.5) * 1.8, 0.34];
        drawHandStroke(ctx, [p1, p2], graphite, 1.45, 0.58, { startTaper: 1, endTaper: 3 });
      }
    }

    // 2. Os 4 traços independentes com cruzamento arquitetônico nas quinas (┼)
    function drawBoxPass(size, alpha, overshoot, spread) {
      const o = overshoot;
      const s = spread;
      // Topo (esq -> dir)
      drawHandStroke(ctx, sampleHandLine(x0 - o - rng() * 3, y0 + (rng() - 0.5) * s, x1 + o + rng() * 3, y0 + (rng() - 0.5) * s, rng, 1.8, 0.8), ink, size, alpha);
      // Direita (topo -> base)
      drawHandStroke(ctx, sampleHandLine(x1 + (rng() - 0.5) * s, y0 - o - rng() * 2, x1 + (rng() - 0.5) * s, y1 + o + rng() * 3, rng, 1.6, 0.8), ink, size, alpha);
      // Base (dir -> esq)
      drawHandStroke(ctx, sampleHandLine(x1 + o + rng() * 3, y1 + (rng() - 0.5) * s, x0 - o - rng() * 3, y1 + (rng() - 0.5) * s, rng, 1.8, 0.8), ink, size, alpha);
      // Esquerda (base -> topo)
      drawHandStroke(ctx, sampleHandLine(x0 + (rng() - 0.5) * s, y1 + o + rng() * 2, x0 + (rng() - 0.5) * s, y0 - o - rng() * 3, rng, 1.6, 0.8), ink, size, alpha);
    }

    drawBoxPass(2.4, 0.90, 5.5, 1.2);
    if (isDouble) {
      drawBoxPass(1.45, 0.46, 3.0, 5.2);
    }

    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-sketch', (el, ctx) => {
    if (!el.querySelector(':scope > .block-sketch__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-sketch__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }
    const draw = () => renderSketch(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #05 MOLDURA ORNAMENTADA À NANQUIM (.block-ornate)
     Borda dupla artesanal com chanfro interno, filigranas florais/espirais nos
     4 cantos e abertura medida no topo para o título (.block-ornate__badge)!
     ========================================================================== */
  function drawCornerFiligree(ctx, cx, cy, sx, sy, ink, rng) {
    const c1 = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const px = cx + sx * (2.5 + t * 18);
      const py = cy + sy * (11.5 - Math.sin(t * Math.PI) * 5.8 - t * 6.2);
      c1.push([px + (rng() - 0.5) * 0.4, py + (rng() - 0.5) * 0.4, 0.35 + Math.sin(t * Math.PI) * 0.42]);
    }
    drawHandStroke(ctx, c1, ink, 1.55, 0.88, { startTaper: 2, endTaper: 5 });

    const c2 = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const px = cx + sx * (11.5 - Math.sin(t * Math.PI) * 5.8 - t * 6.2);
      const py = cy + sy * (2.5 + t * 18);
      c2.push([px + (rng() - 0.5) * 0.4, py + (rng() - 0.5) * 0.4, 0.35 + Math.sin(t * Math.PI) * 0.42]);
    }
    drawHandStroke(ctx, c2, ink, 1.55, 0.88, { startTaper: 2, endTaper: 5 });

    const dx = cx + sx * 8.5;
    const dy = cy + sy * 8.5;
    drawHandStroke(ctx, [[dx - 3.6, dy, 0.3], [dx, dy, 0.82], [dx + 3.6, dy, 0.3]], ink, 1.4, 0.9, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[dx, dy - 3.6, 0.3], [dx, dy, 0.82], [dx, dy + 3.6, 0.3]], ink, 1.4, 0.9, { startTaper: 2, endTaper: 2 });

    ctx.save();
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(cx + sx * 24, cy + sy * 4.5, 1.25, 0, Math.PI * 2);
    ctx.arc(cx + sx * 4.5, cy + sy * 24, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderOrnate(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-ornate__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 14;
    const W = w + pad * 2;
    const H = h + pad * 2;
    const { canvas, ctx } = createCanvas('block-ornate__canvas', W, H, -pad, -pad);

    const ink = el.classList.contains('block-ornate--red')
      ? '#7e1c14'
      : el.classList.contains('block-ornate--bic')
        ? '#163770'
        : el.classList.contains('block-ornate--sepia')
          ? '#4b331c'
          : '#261e16';

    const x0 = pad + 2;
    const y0 = pad + 2;
    const x1 = pad + w - 2;
    const y1 = pad + h - 2;

    const badge = el.querySelector(':scope > .block-ornate__badge');
    const gapHalf = badge ? Math.min(w * 0.38, badge.offsetWidth * 0.5 + 8) : 0;
    const midX = pad + w * 0.5;

    const insetC = 14;
    if (gapHalf > 0) {
      drawHandStroke(ctx, sampleHandLine(x0 + insetC, y0, midX - gapHalf, y0, rng, 1.1, 0.55), ink, 2.0, 0.90);
      drawHandStroke(ctx, sampleHandLine(midX + gapHalf, y0, x1 - insetC, y0, rng, 1.1, 0.55), ink, 2.0, 0.90);
      [midX - gapHalf - 2, midX + gapHalf + 2].forEach(rx => {
        ctx.save();
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(rx, y0 - 2.6);
        ctx.lineTo(rx + 2.6, y0);
        ctx.lineTo(rx, y0 + 2.6);
        ctx.lineTo(rx - 2.6, y0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    } else {
      drawHandStroke(ctx, sampleHandLine(x0 + insetC, y0, x1 - insetC, y0, rng, 1.2, 0.55), ink, 2.0, 0.90);
    }

    drawHandStroke(ctx, sampleHandLine(x1, y0 + insetC, x1, y1 - insetC, rng, 1.1, 0.55), ink, 2.0, 0.90);
    drawHandStroke(ctx, sampleHandLine(x0, y0 + insetC, x0, y1 - insetC, rng, 1.1, 0.55), ink, 2.0, 0.90);

    drawHandStroke(ctx, sampleHandLine(x0 + insetC, y1, midX - 12, y1, rng, 1.0, 0.55), ink, 2.0, 0.90);
    drawHandStroke(ctx, sampleHandLine(midX + 12, y1, x1 - insetC, y1, rng, 1.0, 0.55), ink, 2.0, 0.90);
    drawHandStroke(ctx, [[midX - 5, y1, 0.3], [midX, y1, 0.85], [midX + 5, y1, 0.3]], ink, 1.5, 0.88, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[midX, y1 - 4.5, 0.3], [midX, y1, 0.85], [midX, y1 + 4.5, 0.3]], ink, 1.5, 0.88, { startTaper: 2, endTaper: 2 });

    const ix0 = x0 + 5.5;
    const iy0 = y0 + 5.5;
    const ix1 = x1 - 5.5;
    const iy1 = y1 - 5.5;
    const iGap = gapHalf > 0 ? gapHalf + 3 : 0;
    if (iGap > 0) {
      drawHandStroke(ctx, sampleHandLine(ix0 + 18, iy0, midX - iGap, iy0, rng, 0.8, 0.45), ink, 1.15, 0.65);
      drawHandStroke(ctx, sampleHandLine(midX + iGap, iy0, ix1 - 18, iy0, rng, 0.8, 0.45), ink, 1.15, 0.65);
    } else {
      drawHandStroke(ctx, sampleHandLine(ix0 + 18, iy0, ix1 - 18, iy0, rng, 0.8, 0.45), ink, 1.15, 0.65);
    }
    drawHandStroke(ctx, sampleHandLine(ix0 + 18, iy1, ix1 - 18, iy1, rng, 0.8, 0.45), ink, 1.15, 0.65);
    drawHandStroke(ctx, sampleHandLine(ix0, iy0 + 18, ix0, iy1 - 18, rng, 0.8, 0.45), ink, 1.15, 0.65);
    drawHandStroke(ctx, sampleHandLine(ix1, iy0 + 18, ix1, iy1 - 18, rng, 0.8, 0.45), ink, 1.15, 0.65);

    drawCornerFiligree(ctx, x0, y0, 1, 1, ink, rng);
    drawCornerFiligree(ctx, x1, y0, -1, 1, ink, rng);
    drawCornerFiligree(ctx, x0, y1, 1, -1, ink, rng);
    drawCornerFiligree(ctx, x1, y1, -1, -1, ink, rng);

    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-ornate', (el, ctx) => {
    if (!el.querySelector(':scope > .block-ornate__inner')) {
      const badge = el.querySelector(':scope > .block-ornate__badge');
      const inner = document.createElement('div');
      inner.className = 'block-ornate__inner';
      Array.from(el.childNodes).forEach(node => {
        if (node !== badge) inner.appendChild(node);
      });
      el.appendChild(inner);
    }
    const draw = () => renderOrnate(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #06 CALLOUT COM BORDA RABISCADA + AQUARELA (.block-callout)
     ========================================================================== */
  const CALLOUT_THEMES = {
    tip:    { wash: 'rgba(136, 198, 128, 0.24)', bar: 'rgba(54, 126, 74, 0.78)',  ink: '#225938', icon: 'star' },
    warn:   { wash: 'rgba(238, 184, 92, 0.28)',  bar: 'rgba(176, 62, 34, 0.82)',  ink: '#8a2216', icon: 'bang' },
    info:   { wash: 'rgba(132, 180, 224, 0.24)', bar: 'rgba(34, 82, 152, 0.78)',  ink: '#193b75', icon: 'info' },
    pencil: { wash: 'rgba(138, 124, 102, 0.14)', bar: null,                        ink: '#3a342d', icon: 'spark' }
  };

  function getCalloutTheme(el) {
    if (el.classList.contains('block-callout--warn'))   return CALLOUT_THEMES.warn;
    if (el.classList.contains('block-callout--info'))   return CALLOUT_THEMES.info;
    if (el.classList.contains('block-callout--pencil')) return CALLOUT_THEMES.pencil;
    return CALLOUT_THEMES.tip;
  }

  function renderCallout(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-callout__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const theme = getCalloutTheme(el);
    const pad = 10;
    const W = w + pad * 2;
    const H = h + pad * 2;
    const { canvas, ctx } = createCanvas('block-callout__canvas', W, H, -pad, -pad);

    const x0 = pad;
    const y0 = pad;
    const x1 = pad + w;
    const y1 = pad + h;

    // 1. Mancha orgânica translúcida estilo aquarela/marca-texto largo
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 + 4, y0 + 2);
    ctx.quadraticCurveTo(x0 + w * 0.5, y0 - 1.5, x1 - 3, y0 + 2.5);
    ctx.quadraticCurveTo(x1 + 2.5, y0 + h * 0.5, x1 - 4, y1 - 2);
    ctx.quadraticCurveTo(x0 + w * 0.5, y1 + 2.0, x0 + 5, y1 - 1.5);
    ctx.closePath();
    ctx.filter = 'blur(2.4px)';
    ctx.fillStyle = theme.wash;
    ctx.fill();
    ctx.filter = 'none';
    ctx.restore();

    // 2. Barra lateral esquerda com ponta chanfrada real (~62°) ou hachurada a lápis 2B!
    const graphite = ctx.createPattern(getGraphiteTile(), 'repeat');
    if (!theme.bar) {
      drawHandStroke(ctx, sampleHandLine(x0 + 6, y0 + 2, x0 + 6, y1 - 2, rng, 1.0, 0.7), graphite, 2.2, 0.85);
      for (let hy = y0 + 5; hy < y1 - 4; hy += 5.2) {
        drawHandStroke(ctx, [[x0 + 1, hy + 2.5, 0.55], [x0 + 11, hy - 1.5, 0.42]], graphite, 1.6, 0.72, { startTaper: 1, endTaper: 2 });
      }
    } else {
      // Polígono chanfrado vertical real de marca-texto (sem pontas finas de "folha"!)
      const bx = x0 + 5.5;
      const hw = 2.6;
      const segs = Math.max(8, Math.round(h / 14));
      const leftSide = [];
      const rightSide = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const y = y0 + 2 + t * (h - 4);
        const wigg = (rng() - 0.5) * 0.75 + Math.sin(t * Math.PI) * 0.4;
        leftSide.push([bx - hw + wigg, y + (i === 0 ? 2.4 : i === segs ? 1.8 : 0)]);
        rightSide.push([bx + hw + wigg, y - (i === 0 ? 1.8 : i === segs ? 2.2 : 0)]);
      }
      ctx.save();
      ctx.fillStyle = theme.bar;
      ctx.beginPath();
      leftSide.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      for (let i = rightSide.length - 1; i >= 0; i--) ctx.lineTo(rightSide[i][0], rightSide[i][1]);
      ctx.closePath();
      ctx.fill();
      // Acúmulo sutil de tinta na parada inferior do marca-texto
      ctx.fillStyle = theme.ink;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(bx - hw, y1 - 5.5, hw * 2, 3.2);
      ctx.restore();
    }

    // 3. Ícone desenhado à mão no canto superior esquerdo
    const ix = x0 + 25;
    const iy = y0 + 25;
    const iconInk = theme.bar ? theme.ink : graphite;
    if (theme.icon === 'bang') {
      const loop = [];
      for (let i = 0; i <= 18; i++) {
        const ang = -Math.PI * 0.5 + (i / 18) * Math.PI * 2.15;
        loop.push([ix + Math.cos(ang) * (9 + (rng() - 0.5) * 0.9), iy + Math.sin(ang) * (9 + (rng() - 0.5) * 0.9), 0.5 + Math.sin((i / 18) * Math.PI) * 0.3]);
      }
      drawHandStroke(ctx, loop, iconInk, 1.65, 0.86, { startTaper: 2, endTaper: 4 });
      drawHandStroke(ctx, [[ix, iy - 5, 0.82], [ix - 0.3, iy + 1.2, 0.65]], iconInk, 2.2, 0.94, { startTaper: 1, endTaper: 2 });
      ctx.fillStyle = iconInk;
      ctx.beginPath();
      ctx.arc(ix - 0.2, iy + 4.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.icon === 'star') {
      drawHandStroke(ctx, [[ix, iy - 9, 0.25], [ix, iy, 0.9], [ix, iy + 9, 0.25]], iconInk, 2.1, 0.92, { startTaper: 3, endTaper: 3 });
      drawHandStroke(ctx, [[ix - 8.5, iy, 0.25], [ix, iy, 0.9], [ix + 8.5, iy, 0.25]], iconInk, 2.1, 0.92, { startTaper: 3, endTaper: 3 });
      drawHandStroke(ctx, [[ix - 4.5, iy - 4.5, 0.3], [ix + 4.5, iy + 4.5, 0.3]], iconInk, 1.2, 0.72, { startTaper: 2, endTaper: 2 });
    } else if (theme.icon === 'info') {
      // Círculo feito à mão (igual ao alerta!) com "i" nítido no centro
      const loop = [];
      for (let i = 0; i <= 18; i++) {
        const ang = -Math.PI * 0.6 + (i / 18) * Math.PI * 2.12;
        loop.push([ix + Math.cos(ang) * (9 + (rng() - 0.5) * 0.85), iy + Math.sin(ang) * (9 + (rng() - 0.5) * 0.85), 0.5 + Math.sin((i / 18) * Math.PI) * 0.3]);
      }
      drawHandStroke(ctx, loop, iconInk, 1.65, 0.86, { startTaper: 2, endTaper: 4 });
      drawHandStroke(ctx, [[ix, iy - 1.0, 0.78], [ix, iy + 5.0, 0.65]], iconInk, 2.1, 0.94, { startTaper: 1, endTaper: 2 });
      ctx.fillStyle = iconInk;
      ctx.beginPath();
      ctx.arc(ix, iy - 4.3, 1.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI) / 3 + 0.25;
        drawHandStroke(ctx, [
          [ix - Math.cos(ang) * 7.5, iy - Math.sin(ang) * 7.5, 0.55],
          [ix + Math.cos(ang) * 7.5, iy + Math.sin(ang) * 7.5, 0.55]
        ], iconInk, 1.9, 0.88, { startTaper: 2, endTaper: 3 });
      }
    }

    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-callout', (el, ctx) => {
    if (!el.querySelector(':scope > .block-callout__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-callout__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }
    const draw = () => renderCallout(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });
})(typeof window !== 'undefined' ? window : globalThis);
