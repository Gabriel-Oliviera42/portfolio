/* Componente: SheetBlocks — Aba 3 · Blocos de Ficha RPG (#07, #08, #09)
 *
 * Depende de `sheet-blocks.js` (`window.SheetBlocksCore` e `window.registerSheetBlock`).
 *   #07 .block-stat    -> Moldura impressa gasta de atributo D&D (cantos côncavos, escudo CA ou hexágono)
 *   #08 .block-dossier -> Painel de missão chanfrado + aba de tinta sólida carimbada com poros do papel
 *   #09 .block-ribbon  -> Pergaminho / faixa dobrada à mão com hachuras diagonais nas dobras traseiras!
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

  // Aplica micro-poros sutis de impressão tipográfica (efeito ficha impressa vivida!)
  function distressLetterpress(ctx, x0, y0, w, h, rng, density) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const count = Math.round(w * h * (density || 0.012));
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = `rgba(0,0,0,${(0.18 + rng() * 0.34).toFixed(2)})`;
      ctx.fillRect(x0 + rng() * w, y0 + rng() * h, 0.8 + rng() * 0.9, 0.8 + rng() * 0.9);
    }
    ctx.restore();
  }

  /* ==========================================================================
     #07 CAIXA DE ATRIBUTO / STAT BLOCK D&D (.block-stat)
     ========================================================================== */
  function traceScallopedFrame(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w - r, y + r, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w - r, y + h - r, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x + r, y + h - r, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x + r, y + r, x + r, y);
    ctx.closePath();
  }

  function traceShield(ctx, x, y, w, h) {
    const cx = x + w * 0.5;
    ctx.beginPath();
    // Topo de escudo com leve pico central e orelhas laterais clássicas de ficha D&D
    ctx.moveTo(cx, y);
    ctx.quadraticCurveTo(x + w * 0.78, y + 6, x + w, y + 4);
    ctx.lineTo(x + w - 2, y + h * 0.54);
    ctx.quadraticCurveTo(x + w - 6, y + h * 0.84, cx, y + h);
    ctx.quadraticCurveTo(x + 6, y + h * 0.84, x + 2, y + h * 0.54);
    ctx.lineTo(x, y + 4);
    ctx.quadraticCurveTo(x + w * 0.22, y + 6, cx, y);
    ctx.closePath();
  }

  function traceOctagon(ctx, x, y, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  }

  function renderStat(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-stat__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 8;
    const W = w + pad * 2;
    const H = h + pad * 2;
    const { canvas, ctx } = createCanvas('block-stat__canvas', W, H, -pad, -pad);

    const off = document.createElement('canvas');
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    off.width = Math.round(W * dpr);
    off.height = Math.round(H * dpr);
    const octx = off.getContext('2d');
    octx.scale(dpr, dpr);

    const isShield = el.classList.contains('block-stat--shield');
    const isHex = el.classList.contains('block-stat--hex');
    const ink = '#33271b';
    const x0 = pad + 2;
    const y0 = pad + 2;
    const bw = w - 4;
    const bh = h - 4;

    // Fundo ultra-sutil sombreado como caixa impressa de ficha
    octx.fillStyle = 'rgba(130, 96, 48, 0.045)';
    if (isShield) traceShield(octx, x0, y0, bw, bh);
    else if (isHex) traceOctagon(octx, x0, y0, bw, bh, 14);
    else traceScallopedFrame(octx, x0, y0, bw, bh, 11);
    octx.fill();

    // Borda externa firme + borda interna fina
    octx.strokeStyle = ink;
    octx.lineWidth = 2.0;
    octx.lineJoin = 'round';
    octx.stroke();

    octx.lineWidth = 0.85;
    octx.globalAlpha = 0.72;
    if (isShield) traceShield(octx, x0 + 4, y0 + 4.5, bw - 8, bh - 9);
    else if (isHex) traceOctagon(octx, x0 + 4, y0 + 4, bw - 8, bh - 8, 12);
    else traceScallopedFrame(octx, x0 + 4, y0 + 4, bw - 8, bh - 8, 9.5);
    octx.stroke();

    // Pequenos pontos/rebites tipográficos nos cantos da placa
    if (!isShield) {
      octx.globalAlpha = 0.78;
      octx.fillStyle = ink;
      const offC = isHex ? 9 : 7.5;
      [[x0 + offC, y0 + offC], [x0 + bw - offC, y0 + offC], [x0 + offC, y0 + bh - offC], [x0 + bw - offC, y0 + bh - offC]].forEach(([px, py]) => {
        octx.beginPath();
        octx.arc(px, py, 1.25, 0, Math.PI * 2);
        octx.fill();
      });
    }

    // Linha divisória sutil abaixo do label impresso no topo
    const lbl = el.querySelector('.block-stat__label');
    if (lbl) {
      const divY = pad + lbl.offsetTop + lbl.offsetHeight + 4;
      octx.globalAlpha = 0.36;
      octx.lineWidth = 0.85;
      octx.beginPath();
      octx.moveTo(x0 + 18, divY);
      octx.lineTo(x0 + bw - 18, divY);
      octx.stroke();
    }

    distressLetterpress(octx, x0, y0, bw, bh, rng, 0.015);
    ctx.drawImage(off, 0, 0, W, H);
    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-stat', (el, ctx) => {
    const draw = () => renderStat(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #08 PAINEL DE MISSÃO / DOSSIÊ (.block-dossier)
     Moldura chanfrada de ficha + aba superior de tinta carimbada com poros!
     ========================================================================== */
  const DOSSIER_THEMES = {
    sepia: { main: '#3d2d1d', tabBg: '#3c2c1c', tint: 'rgba(128, 92, 44, 0.045)' },
    red:   { main: '#7f1d15', tabBg: '#841f16', tint: 'rgba(154, 46, 32, 0.045)' },
    ok:    { main: '#1e5437', tabBg: '#1e5638', tint: 'rgba(42, 114, 72, 0.045)' }
  };

  function getDossierTheme(el) {
    if (el.classList.contains('block-dossier--red')) return DOSSIER_THEMES.red;
    if (el.classList.contains('block-dossier--ok'))  return DOSSIER_THEMES.ok;
    return DOSSIER_THEMES.sepia;
  }

  function renderDossier(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-dossier__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const theme = getDossierTheme(el);
    const padX = 10;
    const padT = 20;
    const padB = 10;
    const W = w + padX * 2;
    const H = h + padT + padB;
    const { canvas, ctx } = createCanvas('block-dossier__canvas', W, H, -padX, -padT);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const off = document.createElement('canvas');
    off.width = Math.round(W * dpr);
    off.height = Math.round(H * dpr);
    const octx = off.getContext('2d');
    octx.scale(dpr, dpr);

    const x0 = padX + 1.5;
    const y0 = padT + 1.5;
    const bw = w - 3;
    const bh = h - 3;
    const ch = 12;

    // 1. Caixa chanfrada principal
    octx.fillStyle = theme.tint;
    traceOctagon(octx, x0, y0, bw, bh, ch);
    octx.fill();

    octx.strokeStyle = theme.main;
    octx.lineWidth = 1.9;
    octx.lineJoin = 'round';
    octx.stroke();

    // Linha tracejada interna recuada em 4.5px (visual de ficha técnica/dossiê!)
    octx.save();
    octx.strokeStyle = theme.main;
    octx.globalAlpha = 0.42;
    octx.lineWidth = 0.85;
    octx.setLineDash([4, 3]);
    traceOctagon(octx, x0 + 4.5, y0 + 4.5, bw - 9, bh - 9, ch - 2);
    octx.stroke();
    octx.restore();

    // Pequenas cruzes de registro (+) nas quinas externas inferiores
    octx.strokeStyle = theme.main;
    octx.globalAlpha = 0.55;
    octx.lineWidth = 0.9;
    [[x0 + 4, y0 + bh - 4], [x0 + bw - 4, y0 + bh - 4]].forEach(([rx, ry]) => {
      octx.beginPath();
      octx.moveTo(rx - 3, ry);
      octx.lineTo(rx + 3, ry);
      octx.moveTo(rx, ry - 3);
      octx.lineTo(rx, ry + 3);
      octx.stroke();
    });
    octx.globalAlpha = 1;

    // 2. Aba de tinta sólida carimbada sob .block-dossier__tab (com borda chanfrada + desgaste!)
    const tab = el.querySelector(':scope > .block-dossier__tab');
    if (tab) {
      const tx = padX + tab.offsetLeft;
      const ty = padT + tab.offsetTop;
      const tw = tab.offsetWidth;
      const th = tab.offsetHeight;
      octx.fillStyle = theme.tabBg;
      octx.beginPath();
      octx.moveTo(tx + 5, ty);
      octx.lineTo(tx + tw - 5, ty);
      octx.lineTo(tx + tw, ty + 5);
      octx.lineTo(tx + tw, ty + th);
      octx.lineTo(tx, ty + th);
      octx.lineTo(tx, ty + 5);
      octx.closePath();
      octx.fill();
    }

    // Poros tipográficos do papel atravessando a borda e a aba carimbada!
    distressLetterpress(octx, x0 - 4, padT - 18, bw + 8, bh + 22, rng, 0.018);

    ctx.drawImage(off, 0, 0, W, H);
    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-dossier', (el, ctx) => {
    if (!el.querySelector(':scope > .block-dossier__inner')) {
      const tab = el.querySelector(':scope > .block-dossier__tab');
      const inner = document.createElement('div');
      inner.className = 'block-dossier__inner';
      Array.from(el.childNodes).forEach(node => {
        if (node !== tab) inner.appendChild(node);
      });
      el.appendChild(inner);
    }
    const draw = () => renderDossier(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #09 PERGAMINHO / FAIXA DOBRADA À MÃO (.block-ribbon)
     Faixa central levemente arqueada + pontas dobradas atrás com recorte em V
     e hachuras diagonais feitas à mão nos triângulos de sombra da dobra!
     ========================================================================== */
  function renderRibbon(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-ribbon__canvas').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const padX = 12;
    const padY = 14;
    const W = w + padX * 2;
    const H = h + padY * 2;
    const { canvas, ctx } = createCanvas('block-ribbon__canvas', W, H, -padX, -padY);

    const isPencil = el.classList.contains('block-ribbon--pencil');
    const isRed = el.classList.contains('block-ribbon--red');
    const ink = isPencil
      ? ctx.createPattern(getGraphiteTile(), 'repeat')
      : isRed
        ? '#7f1d15'
        : '#352617';

    const tailW = Math.min(34, Math.max(22, w * 0.09));
    const bx0 = padX + tailW;
    const bx1 = padX + w - tailW;
    const by0 = padY + 4;
    const by1 = padY + h - 6;
    const bh = by1 - by0;
    const drop = 7; // quanto as pontas traseiras descem abaixo da faixa principal!
    const notch = 10;

    function arcPts(xA, yA, xB, yB, archH) {
      const steps = Math.max(8, Math.round(Math.abs(xB - xA) / 18));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = xA + (xB - xA) * t;
        const y = yA + (yB - yA) * t - Math.sin(t * Math.PI) * archH + (rng() - 0.5) * 0.65;
        pts.push([x, y, 0.48 + Math.sin(t * Math.PI) * 0.34]);
      }
      return pts;
    }

    // 1. Leve lavagem de pergaminho sob o corpo da faixa (translúcida p/ não matar a pauta)
    ctx.save();
    ctx.fillStyle = isRed ? 'rgba(164, 48, 34, 0.06)' : 'rgba(138, 102, 48, 0.08)';
    ctx.beginPath();
    ctx.moveTo(bx0, by0);
    ctx.quadraticCurveTo((bx0 + bx1) * 0.5, by0 - 5, bx1, by0);
    ctx.lineTo(bx1, by1);
    ctx.quadraticCurveTo((bx0 + bx1) * 0.5, by1 - 5, bx0, by1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Pontas traseiras (esquerda e direita) dobradas com recorte em V!
    const lOut = padX + 2;
    const rOut = padX + w - 2;

    // Ponta esquerda (2 traços independentes no recorte em V para quina firme!)
    const lxMid = lOut + notch;
    const lyMid = by0 + drop + bh * 0.5;
    drawHandStroke(ctx, [[bx0, by0 + drop, 0.58], [lOut, by0 + drop + 0.5, 0.72]], ink, 1.85, 0.84);
    drawHandStroke(ctx, [[lOut, by0 + drop + 0.5, 0.72], [lxMid, lyMid, 0.76]], ink, 1.85, 0.84, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[lxMid, lyMid, 0.76], [lOut, by1 + drop, 0.68]], ink, 1.85, 0.84, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[lOut, by1 + drop, 0.65], [bx0 + 12, by1 + drop - 0.5, 0.72]], ink, 1.85, 0.84);

    // Ponta direita
    const rxMid = rOut - notch;
    drawHandStroke(ctx, [[bx1, by0 + drop, 0.58], [rOut, by0 + drop + 0.5, 0.72]], ink, 1.85, 0.84);
    drawHandStroke(ctx, [[rOut, by0 + drop + 0.5, 0.72], [rxMid, lyMid, 0.76]], ink, 1.85, 0.84, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[rxMid, lyMid, 0.76], [rOut, by1 + drop, 0.68]], ink, 1.85, 0.84, { startTaper: 2, endTaper: 2 });
    drawHandStroke(ctx, [[rOut, by1 + drop, 0.65], [bx1 - 12, by1 + drop - 0.5, 0.72]], ink, 1.85, 0.84);

    // 3. Triângulos de dobra traseira com hachuras diagonais artesanais!
    // Dobra esquerda: (bx0, by1) -> (bx0 + 12, by1) -> (bx0 + 12, by1 + drop)
    drawHandStroke(ctx, [[bx0, by1, 0.65], [bx0 + 12, by1 + drop, 0.72]], ink, 1.75, 0.86);
    drawHandStroke(ctx, [[bx0 + 12, by1, 0.6], [bx0 + 12, by1 + drop, 0.7]], ink, 1.4, 0.80);
    for (let k = 3; k <= 10; k += 2.8) {
      drawHandStroke(ctx, [[bx0 + k, by1 + 0.5, 0.55], [bx0 + 11.5, by1 + (k / 12) * drop, 0.45]], ink, 1.2, 0.68, { startTaper: 1, endTaper: 1 });
    }
    // Dobra direita: (bx1, by1) -> (bx1 - 12, by1) -> (bx1 - 12, by1 + drop)
    drawHandStroke(ctx, [[bx1, by1, 0.65], [bx1 - 12, by1 + drop, 0.72]], ink, 1.75, 0.86);
    drawHandStroke(ctx, [[bx1 - 12, by1, 0.6], [bx1 - 12, by1 + drop, 0.7]], ink, 1.4, 0.80);
    for (let k = 3; k <= 10; k += 2.8) {
      drawHandStroke(ctx, [[bx1 - k, by1 + 0.5, 0.55], [bx1 - 11.5, by1 + (k / 12) * drop, 0.45]], ink, 1.2, 0.68, { startTaper: 1, endTaper: 1 });
    }

    // 4. Faixa frontal principal (topo e base levemente arqueados + laterais verticais!)
    drawHandStroke(ctx, arcPts(bx0, by0, bx1, by0, 4.2), ink, 2.25, 0.92);
    drawHandStroke(ctx, arcPts(bx0, by1, bx1, by1, 4.2), ink, 2.25, 0.92);
    drawHandStroke(ctx, [[bx0, by0 - 0.5, 0.72], [bx0 - 0.5, by1 + 0.5, 0.68]], ink, 2.1, 0.90);
    drawHandStroke(ctx, [[bx1, by0 - 0.5, 0.72], [bx1 + 0.5, by1 + 0.5, 0.68]], ink, 2.1, 0.90);

    // Linhas duplas finas internas acompanhando o arco
    drawHandStroke(ctx, arcPts(bx0 + 6, by0 + 3.8, bx1 - 6, by0 + 3.8, 3.9), ink, 1.0, 0.52);
    drawHandStroke(ctx, arcPts(bx0 + 6, by1 - 3.8, bx1 - 6, by1 - 3.8, 3.9), ink, 1.0, 0.52);

    el.insertBefore(canvas, el.firstChild);
  }

  registerSheetBlock('.block-ribbon', (el, ctx) => {
    if (!el.querySelector(':scope > .block-ribbon__text')) {
      const span = document.createElement('span');
      span.className = 'block-ribbon__text';
      span.textContent = el.textContent.trim();
      el.textContent = '';
      el.appendChild(span);
    }
    const draw = () => renderRibbon(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });
})(typeof window !== 'undefined' ? window : globalThis);
