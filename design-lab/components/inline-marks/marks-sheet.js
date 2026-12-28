/* Componente: InlineMarks — Página 3 · Ficha & Carimbos (#08, #09, #10)
 *
 * Depende de `inline-marks.js` (`window.InlineMarksCore` e `window.registerInlineMark`).
 *   #08 .mark-stamp -> Carimbo de borracha real em Canvas 2x DPR (pressão desigual, halo de borda,
 *                      falhas de almofada seca e poros do papel com multiply)
 *   #09 .mark-check -> Quadradinho de ficha (impresso ou desenhado) + ✓ / ✗ / sombreado 2B clicável
 *                      com traço riscado à mão no rótulo quando descartado
 *   #10 .mark-slot  -> Campo de ficha preenchido a lápis 2B (arrastar interpolado apaga pixel-a-pixel
 *                      com textura de borracha; duplo-clique reescreve na hora!)
 */
(function (global) {
  'use strict';

  const C = global.InlineMarksCore;
  if (!C || typeof global.registerInlineMark !== 'function') return;

  const {
    makeRng,
    getPerfectFreehand,
    scheduleMeasurement,
    getGraphiteTile,
    measureCssBaseline,
    drawFreehandPath
  } = C;

  /* ==========================================================================
     #08 CARIMBO DE TINTA GASTA (.mark-stamp)
     ========================================================================== */
  const STAMP_INKS = {
    ok:    { main: '#1e5a3b', dark: '#133d27' },
    alert: { main: '#8c1f17', dark: '#61120c' },
    bic:   { main: '#193b75', dark: '#0f2752' },
    sepia: { main: '#3c2e21', dark: '#241b13' }
  };

  function getStampPalette(el) {
    if (el.classList.contains('mark-stamp--ok'))    return STAMP_INKS.ok;
    if (el.classList.contains('mark-stamp--alert')) return STAMP_INKS.alert;
    if (el.classList.contains('mark-stamp--bic'))   return STAMP_INKS.bic;
    return STAMP_INKS.sepia;
  }

  function renderStampCanvas(el, srSpan, text, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-stamp__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 13;
    const baselineY = measureCssBaseline(el);
    const srW = Math.max(24, srSpan.getBoundingClientRect().width || text.length * fs * 0.72);
    const elW = el.getBoundingClientRect().width || srW;

    const pal = getStampPalette(el);
    const isRound = el.classList.contains('mark-stamp--round');
    const rng = makeRng(seed);

    const padX = isRound ? Math.max(20, Math.round(fs * 1.48)) : Math.max(10, Math.round(fs * 0.76));
    const padY = isRound ? Math.max(10, Math.round(fs * 0.72)) : Math.max(6, Math.round(fs * 0.46));
    const boxW = Math.ceil(srW + padX * 2);
    const boxH = Math.ceil(fs * 1.24 + padY * 2);
    const margin = 10;
    const W = boxW + margin * 2;
    const H = boxH + margin * 2;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-stamp__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((elW - W) * 0.5) + 'px';
    canvas.style.top = Math.round(baselineY - fs * 0.36 - H * 0.5) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const off = document.createElement('canvas');
    off.width = Math.round(W * dpr);
    off.height = Math.round(H * dpr);
    const octx = off.getContext('2d');
    octx.scale(dpr, dpr);

    const cx = W * 0.5;
    const cy = H * 0.5;
    const tilt = ((rng() > 0.5 ? 1 : -1) * (1.7 + rng() * 2.2)) * Math.PI / 180;

    octx.save();
    octx.translate(cx, cy);
    octx.rotate(tilt);

    function roundRectPath(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y);
      c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r);
      c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    const hw = boxW * 0.5;
    const hh = boxH * 0.5;

    // 1. Moldura dupla de borracha (com leve esmagamento de tinta na beirada externa)
    octx.strokeStyle = pal.main;
    octx.fillStyle = pal.main;
    if (isRound) {
      octx.lineWidth = 2.3;
      octx.beginPath();
      octx.ellipse(0, 0, hw - 1, hh - 1, 0, 0, Math.PI * 2);
      octx.stroke();

      octx.lineWidth = 0.85;
      octx.beginPath();
      octx.ellipse(0, 0, hw - 4.5, hh - 4.3, 0, 0, Math.PI * 2);
      octx.stroke();

      // Estrelinhas laterais de selo de guilda (bem espaçadas dentro do oval interno)
      octx.globalAlpha = 0.88;
      octx.font = `600 ${Math.round(fs * 0.68)}px ${cs.fontFamily}`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText('★', -hw + 11.5, 0.5);
      octx.fillText('★', hw - 11.5, 0.5);
      octx.globalAlpha = 1;
    } else {
      octx.lineWidth = 2.25;
      roundRectPath(octx, -hw + 1, -hh + 1, boxW - 2, boxH - 2, 3.5);
      octx.stroke();

      octx.lineWidth = 0.85;
      roundRectPath(octx, -hw + 4.4, -hh + 4.4, boxW - 8.8, boxH - 8.8, 2);
      octx.stroke();

      // Leve esmagamento orgânico de tinta aderido na própria borda (sem artefatos flutuantes!)
      octx.globalAlpha = 0.22;
      octx.lineWidth = 3.1;
      roundRectPath(octx, -hw + 1.1, -hh + 1.1, boxW - 2.2, boxH - 2.2, 3.5);
      octx.stroke();
      octx.globalAlpha = 1;
    }

    // 2. Tipografia do carimbo com halo microscópico de esmagamento de tinta
    const upper = text.toUpperCase();
    octx.font = `600 ${fs.toFixed(1)}px ${cs.fontFamily}`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    const chars = Array.from(upper);
    const tracking = fs * 0.1;
    const totalCharsW = chars.reduce((acc, ch) => acc + octx.measureText(ch).width, 0) + tracking * Math.max(0, chars.length - 1);
    let drawX = -totalCharsW * 0.5;
    chars.forEach(ch => {
      const cw = octx.measureText(ch).width;
      const xPos = drawX + cw * 0.5;
      octx.lineWidth = 0.65;
      octx.strokeStyle = pal.dark;
      octx.globalAlpha = 0.34;
      octx.strokeText(ch, xPos, 0.5);
      octx.globalAlpha = 0.94;
      octx.fillStyle = pal.main;
      octx.fillText(ch, xPos, 0.5);
      drawX += cw + tracking;
    });
    octx.restore();

    // 3. Pressão desigual da mão ao carimbar (um canto mais carregado, o oposto mais seco)
    octx.save();
    octx.globalCompositeOperation = 'destination-out';
    const dryOnRight = rng() > 0.45;
    const dryGrad = octx.createLinearGradient(
      dryOnRight ? W * 0.22 : W * 0.78,
      rng() * H * 0.4,
      dryOnRight ? W * 0.95 : W * 0.05,
      H * (0.6 + rng() * 0.4)
    );
    dryGrad.addColorStop(0, 'rgba(0,0,0,0.03)');
    dryGrad.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    dryGrad.addColorStop(1, 'rgba(0,0,0,0.34)');
    octx.fillStyle = dryGrad;
    octx.fillRect(0, 0, W, H);

    // 4. Falhas orgânicas de almofada seca
    const dryPatches = 5 + Math.floor(rng() * 5);
    for (let i = 0; i < dryPatches; i++) {
      const px = margin + rng() * boxW;
      const py = margin + rng() * boxH;
      const rx = 2.2 + rng() * 5.0;
      const ry = 1.4 + rng() * 3.2;
      const g = octx.createRadialGradient(px, py, 0.2, px, py, Math.max(rx, ry));
      g.addColorStop(0, `rgba(0,0,0,${(0.32 + rng() * 0.34).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      octx.fill();
    }

    // 5. Micro-poros do papel atravessando a tinta do carimbo
    const speckles = Math.round(boxW * boxH * 0.095);
    for (let k = 0; k < speckles; k++) {
      const sx = margin + rng() * boxW;
      const sy = margin + rng() * boxH;
      const sz = 0.55 + rng() * 1.05;
      octx.fillStyle = `rgba(0,0,0,${(0.22 + rng() * 0.50).toFixed(2)})`;
      octx.fillRect(sx, sy, sz, sz);
    }
    octx.restore();

    ctx.drawImage(off, 0, 0, W, H);
    el.appendChild(canvas);
  }

  registerInlineMark('.mark-stamp', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const sr = document.createElement('span');
    sr.className = 'mark-stamp__sr';
    sr.setAttribute('data-no-hand', '');
    sr.textContent = raw;
    el.appendChild(sr);

    const draw = () => renderStampCanvas(el, sr, raw, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #09 QUADRADINHO DE CHECK INTERATIVO (.mark-check)
     ========================================================================== */
  function getCheckState(el) {
    if (el.classList.contains('is-done'))   return 'done';
    if (el.classList.contains('is-cross'))  return 'cross';
    if (el.classList.contains('is-filled')) return 'filled';
    return 'empty';
  }

  function paintMarkStroke(ctx, pts, fill, size, alpha, endTaper) {
    const getStroke = getPerfectFreehand();
    ctx.save();
    ctx.globalAlpha = alpha;
    if (getStroke) {
      const outline = getStroke(pts, {
        size,
        thinning: 0.46,
        smoothing: 0.42,
        streamline: 0.25,
        simulatePressure: false,
        start: { taper: 2.5, cap: true },
        end: { taper: endTaper != null ? endTaper : 7, cap: true }
      });
      ctx.fillStyle = fill;
      drawFreehandPath(ctx, outline);
      ctx.fill();
    } else {
      ctx.strokeStyle = fill;
      ctx.lineWidth = size * 0.72;
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderCheckLabelStrike(el, lblEl, seed) {
    const old = lblEl.querySelector(':scope > .mark-check__strike');
    if (old) old.remove();
    if (!el.classList.contains('is-cross') || el.offsetParent === null) return;

    const rect = lblEl.getBoundingClientRect();
    const w = Math.max(12, Math.ceil(rect.width));
    const h = Math.max(16, Math.ceil(rect.height));
    const fs = parseFloat(getComputedStyle(lblEl).fontSize) || 18;
    const baselineY = measureCssBaseline(lblEl);

    const padX = 5;
    const W = w + padX * 2;
    const H = Math.ceil(fs * 1.15);
    const dpr = Math.min(2, global.devicePixelRatio || 1);

    const canvas = document.createElement('canvas');
    canvas.className = 'mark-check__strike';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = (-padX) + 'px';
    canvas.style.top = Math.round(baselineY - fs * 0.72) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const rng = makeRng(seed + 71);
    const midY = H * 0.48;
    const ink = el.classList.contains('mark-check--bic') ? '#163770' : '#881e15';
    const steps = Math.max(7, Math.round(w / 10));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = padX - 2.5 + t * (w + 5);
      const arc = Math.sin(t * Math.PI) * -1.8;
      const y = midY + (t - 0.5) * -1.4 + arc + (rng() - 0.5) * 1.1;
      const pr = 0.45 + Math.sin(t * Math.PI) * 0.35;
      pts.push([x, y, pr]);
    }
    paintMarkStroke(ctx, pts, ink, Math.max(1.85, fs * 0.095), 0.84, 8);
    lblEl.appendChild(canvas);
  }

  function renderCheckCanvas(el, boxEl, lblEl, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = boxEl.querySelector(':scope > .mark-check__canvas');
    if (oldCanvas) oldCanvas.remove();

    const rect = boxEl.getBoundingClientRect();
    const boxSize = Math.max(14, Math.round(rect.width || 16));
    const pad = 8; // espaço pro rabo do ✓ e pontas do ✗ escaparem pra fora da caixa!
    const W = boxSize + pad * 2;
    const H = boxSize + pad * 2;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-check__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = (-pad) + 'px';
    canvas.style.top = (-pad) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const rng = makeRng(seed);
    const isHandBox = el.classList.contains('mark-check--hand');
    const state = getCheckState(el);
    const graphite = ctx.createPattern(getGraphiteTile(), 'repeat');

    const x0 = pad;
    const y0 = pad;
    const x1 = pad + boxSize;
    const y1 = pad + boxSize;

    // 1. Caixinha (impressa com leve falha tipográfica OU rabiscada em 4 traços)
    if (isHandBox) {
      const s = Math.max(1.5, boxSize * 0.095);
      paintMarkStroke(ctx, [[x0 - 1, y0 + 0.5, 0.65], [x1 + 1.4, y0 - 0.3, 0.55]], graphite, s, 0.86, 3);
      paintMarkStroke(ctx, [[x1 + 0.2, y0 - 1, 0.65], [x1 - 0.4, y1 + 1.3, 0.52]], graphite, s, 0.86, 3);
      paintMarkStroke(ctx, [[x0 - 1.2, y1 + 0.2, 0.62], [x1 + 1.2, y1 - 0.4, 0.54]], graphite, s, 0.86, 3);
      paintMarkStroke(ctx, [[x0 + 0.3, y0 - 1, 0.64], [x0 - 0.3, y1 + 1.2, 0.52]], graphite, s, 0.86, 3);
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(54, 44, 33, 0.84)';
      ctx.lineWidth = 1.35;
      ctx.lineJoin = 'round';
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, boxSize - 1, boxSize - 1);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(0,0,0,0.30)';
        ctx.fillRect(x0 + rng() * boxSize, y0 + rng() * boxSize, 0.9, 0.9);
      }
      ctx.restore();
    }

    // 2. Marcação feita à mão dentro/escapando da caixa
    const markInk = el.classList.contains('mark-check--red')
      ? '#881e15'
      : el.classList.contains('mark-check--bic')
        ? '#163770'
        : graphite;

    if (state === 'done') {
      // Visto (✓) natural com rabo escapando claramente 4-6px acima da quina superior direita!
      const pts = [
        [x0 + boxSize * (0.14 + rng() * 0.06), y0 + boxSize * (0.48 + rng() * 0.06), 0.58],
        [x0 + boxSize * (0.37 + rng() * 0.06), y0 + boxSize * (0.83 + rng() * 0.05), 0.90],
        [x0 + boxSize * (0.64 + rng() * 0.05), y0 + boxSize * (0.34 + rng() * 0.06), 0.78],
        [x1 + 4.4 + rng() * 2.0, y0 - 4.6 - rng() * 1.8, 0.24]
      ];
      paintMarkStroke(ctx, pts, markInk, Math.max(2.4, boxSize * 0.175), 0.95, 9);
    } else if (state === 'cross') {
      const crossInk = el.classList.contains('mark-check--bic') ? '#163770' : '#881e15';
      const p1 = [
        [x0 - 1.6, y0 - 1.4, 0.68],
        [x0 + boxSize * 0.5 + (rng() - 0.5), y0 + boxSize * 0.5 + (rng() - 0.5), 0.80],
        [x1 + 2.2, y1 + 1.8, 0.34]
      ];
      const p2 = [
        [x1 + 2.4, y0 - 2.0, 0.66],
        [x0 + boxSize * 0.5 + (rng() - 0.5), y0 + boxSize * 0.5 + (rng() - 0.5), 0.78],
        [x0 - 1.8, y1 + 2.0, 0.32]
      ];
      paintMarkStroke(ctx, p1, crossInk, Math.max(2.15, boxSize * 0.15), 0.92, 6);
      paintMarkStroke(ctx, p2, crossInk, Math.max(2.05, boxSize * 0.145), 0.90, 6);
    } else if (state === 'filled') {
      // Sombreado firme a lápis 2B (5 passadas diagonais reais cobrindo ~88% do quadrado,
      // com micropontinhas do papel aparecendo nos cantinhos, igual ficha de RPG D&D!)
      const m = 1.6;
      const inX0 = x0 + m;
      const inY0 = y0 + m;
      const inX1 = x1 - m;
      const inY1 = y1 - m;
      const span = inX1 - inX0;
      const strokeW = Math.max(3.0, span * 0.26);

      // Clip suave ao redor da caixinha (+0.8px de folga orgânica do lápis)
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 0.6, y0 + 0.6, boxSize - 1.2, boxSize - 1.2);
      ctx.clip();

      const diagonals = [
        [[inX0 - 1, inY0 + span * 0.26, 0.72], [inX0 + span * 0.32, inY0 - 1, 0.66]],
        [[inX0 - 1, inY0 + span * 0.62, 0.82], [inX0 + span * 0.66, inY0 - 1, 0.78]],
        [[inX0 - 1, inY1 + 0.5, 0.90],         [inX1 + 0.5, inY0 - 1, 0.86]],
        [[inX0 + span * 0.26, inY1 + 1, 0.86], [inX1 + 1, inY0 + span * 0.24, 0.84]],
        [[inX0 + span * 0.60, inY1 + 1, 0.76], [inX1 + 1, inY0 + span * 0.58, 0.74]]
      ];
      diagonals.forEach(([a, b], idx) => {
        const j = (rng() - 0.5) * 1.1;
        const midX = (a[0] + b[0]) * 0.5 + (rng() - 0.5) * 1.0;
        const midY = (a[1] + b[1]) * 0.5 + (rng() - 0.5) * 1.0;
        const seg = idx % 2 === 0
          ? [[a[0] + j, a[1], a[2]], [midX, midY, 0.88], [b[0], b[1] + j, b[2]]]
          : [[b[0], b[1] + j, b[2]], [midX, midY, 0.88], [a[0] + j, a[1], a[2]]];
        paintMarkStroke(ctx, seg, graphite, strokeW, 0.90, 2);
      });
      // Segunda passada cruzada sutil no miolo p/ dar densidade real de grafite 2B
      paintMarkStroke(
        ctx,
        [[inX0 + span * 0.15, inY0 + span * 0.22, 0.74], [inX1 - span * 0.15, inY1 - span * 0.18, 0.68]],
        graphite,
        strokeW * 0.85,
        0.55,
        3
      );
      ctx.restore();
    }

    boxEl.appendChild(canvas);
    renderCheckLabelStrike(el, lblEl, seed);
  }

  registerInlineMark('.mark-check', (el, ctx) => {
    const labelText = el.textContent.trim();
    const isInteractive = el.hasAttribute('data-interactive');
    el.textContent = '';

    const box = document.createElement('span');
    box.className = 'mark-check__box';
    box.setAttribute('aria-hidden', 'true');
    el.appendChild(box);

    const lbl = document.createElement('span');
    lbl.className = 'mark-check__label';
    lbl.textContent = labelText;
    el.appendChild(lbl);

    const draw = () => renderCheckCanvas(el, box, lbl, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);

    if (isInteractive) {
      el.setAttribute('role', 'checkbox');
      el.setAttribute('tabindex', '0');
      const cycleMode = el.dataset.cycle || 'toggle';

      function syncAria() {
        const st = getCheckState(el);
        el.setAttribute('aria-checked', st === 'done' || st === 'filled' ? 'true' : st === 'cross' ? 'mixed' : 'false');
      }
      syncAria();

      function toggle() {
        const st = getCheckState(el);
        el.classList.remove('is-done', 'is-cross', 'is-filled');
        let next = 'done';
        if (cycleMode === 'tri') {
          next = st === 'empty' ? 'done' : st === 'done' ? 'filled' : st === 'filled' ? 'cross' : 'empty';
        } else {
          next = st === 'empty' ? 'done' : 'empty';
        }
        if (next !== 'empty') el.classList.add('is-' + next);
        syncAria();
        draw();
        if (ctx.sfx) {
          if (next === 'empty') ctx.sfx.eraserThud && ctx.sfx.eraserThud();
          else ctx.sfx.pencilTap && ctx.sfx.pencilTap();
        }
      }

      el.addEventListener('click', toggle);
      el.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          toggle();
        }
      });
    }
  });

  /* ==========================================================================
     #10 CAMPO DE LÁPIS APAGÁVEL / EDITÁVEL (.mark-slot)
     ========================================================================== */
  function renderSlotCanvases(el, txtSpan, seed) {
    if (el.offsetParent === null) return;
    const oldFrame = el.querySelector(':scope > .mark-slot__frame');
    const oldPencil = el.querySelector(':scope > .mark-slot__pencil');
    if (oldFrame) oldFrame.remove();
    if (oldPencil) oldPencil.remove();

    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 20;
    const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const baselineY = measureCssBaseline(el);
    const elRect = el.getBoundingClientRect();
    const elW = Math.max(46, Math.ceil(elRect.width || fs * 3.4));
    const isBox = el.classList.contains('mark-slot--box');
    const isWorn = el.classList.contains('mark-slot--worn');
    const rng = makeRng(seed);

    const padX = 8;
    const padT = Math.ceil(fs * 0.94);
    const padB = Math.ceil(fs * 0.42);
    const W = elW + padX * 2;
    const H = padT + padB;
    const dpr = Math.min(2, global.devicePixelRatio || 1);

    const leftPx = -padX;
    const topPx = Math.round(baselineY - padT);

    // 1. Moldura impressa da ficha (intacta quando o lápis é apagado!)
    const fCanvas = document.createElement('canvas');
    fCanvas.className = 'mark-slot__frame';
    fCanvas.setAttribute('aria-hidden', 'true');
    fCanvas.width = Math.round(W * dpr);
    fCanvas.height = Math.round(H * dpr);
    fCanvas.style.width = W + 'px';
    fCanvas.style.height = H + 'px';
    fCanvas.style.left = leftPx + 'px';
    fCanvas.style.top = topPx + 'px';

    const fctx = fCanvas.getContext('2d');
    fctx.scale(dpr, dpr);

    // Em --worn: riscos fibrosos sutis de borracha esfregada várias vezes no papel (não um círculo cinza!)
    if (isWorn) {
      fctx.save();
      const rubY = padT - fs * 0.32;
      for (let i = 0; i < 14; i++) {
        const ry = rubY + (rng() - 0.5) * fs * 0.65;
        const rx0 = padX + 4 + rng() * (elW * 0.25);
        const rx1 = padX + elW * (0.55 + rng() * 0.4);
        fctx.strokeStyle = `rgba(66, 56, 44, ${(0.035 + rng() * 0.045).toFixed(3)})`;
        fctx.lineWidth = 0.8 + rng() * 1.4;
        fctx.beginPath();
        fctx.moveTo(rx0, ry);
        fctx.quadraticCurveTo((rx0 + rx1) * 0.5, ry + (rng() - 0.5) * 2.2, rx1, ry + (rng() - 0.5) * 1.4);
        fctx.stroke();
      }
      // Micro-fantasma de algum número/traço antigo mal apagado no fundo do campo
      fctx.globalAlpha = 0.09;
      fctx.font = fontStr;
      fctx.fillStyle = '#4a4238';
      fctx.textAlign = 'center';
      fctx.textBaseline = 'alphabetic';
      fctx.fillText(el.dataset.ghost || '30fps', W * 0.5 - 2.5, padT - 2.2);
      fctx.restore();
    }

    const lineY = padT + 2.5;
    const fx0 = padX + 2;
    const fx1 = padX + elW - 2;
    fctx.strokeStyle = 'rgba(72, 56, 36, 0.58)';
    fctx.lineWidth = 1.1;

    if (isBox) {
      const boxTop = padT - fs * 0.84;
      const corner = 5.5;
      fctx.beginPath();
      fctx.moveTo(fx0, boxTop + corner);
      fctx.lineTo(fx0, boxTop);
      fctx.lineTo(fx0 + corner, boxTop);
      fctx.moveTo(fx1 - corner, boxTop);
      fctx.lineTo(fx1, boxTop);
      fctx.lineTo(fx1, boxTop + corner);
      fctx.moveTo(fx0, lineY - corner);
      fctx.lineTo(fx0, lineY);
      fctx.lineTo(fx1, lineY);
      fctx.lineTo(fx1, lineY - corner);
      fctx.stroke();
    } else {
      fctx.setLineDash([2.5, 2.5]);
      fctx.beginPath();
      fctx.moveTo(fx0, lineY);
      fctx.lineTo(fx1, lineY);
      fctx.stroke();
      fctx.setLineDash([]);
    }

    // 2. Texto escrito a Lápis 2B (apagável pixel-a-pixel com interpolação suave!)
    const pCanvas = document.createElement('canvas');
    pCanvas.className = 'mark-slot__pencil';
    pCanvas.setAttribute('aria-hidden', 'true');
    pCanvas.width = Math.round(W * dpr);
    pCanvas.height = Math.round(H * dpr);
    pCanvas.style.width = W + 'px';
    pCanvas.style.height = H + 'px';
    pCanvas.style.left = leftPx + 'px';
    pCanvas.style.top = topPx + 'px';

    const pctx = pCanvas.getContext('2d');
    pctx.scale(dpr, dpr);

    const text = txtSpan.textContent.trim();
    const tilt = (rng() * 1.8 - 0.9) * Math.PI / 180;
    pctx.save();
    pctx.translate(W * 0.5, padT);
    pctx.rotate(tilt);
    pctx.font = fontStr;
    pctx.textAlign = 'center';
    pctx.textBaseline = 'alphabetic';
    pctx.fillStyle = pctx.createPattern(getGraphiteTile(), 'repeat');
    pctx.fillText(text, 0, -1);
    pctx.globalAlpha = 0.25;
    pctx.fillStyle = '#2d2924';
    pctx.fillText(text, 0.25, -0.75);
    pctx.restore();

    el.insertBefore(fCanvas, txtSpan);
    el.insertBefore(pCanvas, txtSpan);
    el._slotPencilCanvas = pCanvas;
    el._slotFrameCanvas = fCanvas;
    el._slotDpr = dpr;
  }

  registerInlineMark('.mark-slot', (el, ctx) => {
    const initialText = el.textContent.trim();
    const erasable = el.hasAttribute('data-erasable');
    const editable = el.hasAttribute('data-editable') || erasable;

    el.textContent = '';
    const txt = document.createElement('span');
    txt.className = 'mark-slot__text';
    txt.setAttribute('data-no-hand', '');
    txt.textContent = initialText;
    el.appendChild(txt);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'mark-slot__reset';
    resetBtn.title = 'Reescrever campo a lápis';
    resetBtn.setAttribute('aria-label', 'Reescrever campo a lápis');
    resetBtn.textContent = '↻';
    el.appendChild(resetBtn);

    const draw = () => {
      el.classList.remove('is-rubbed');
      renderSlotCanvases(el, txt, ctx.seed);
    };
    scheduleMeasurement(draw);
    ctx.onResize(draw);

    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      draw();
      if (ctx.sfx && ctx.sfx.pencilTap) ctx.sfx.pencilTap();
    });

    // Apagamento contínuo interpolado pixel-a-pixel com leve manchinha de grafite esfregado!
    if (erasable) {
      let rubbing = false;
      let lastLocal = null;

      function stampEraser(pctx, fctx, x, y, dpr) {
        // 1. Remove grafite progressivamente no canvas de lápis (~2-3 passadas limpam!)
        pctx.save();
        pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const r = 10.5;
        const grad = pctx.createRadialGradient(x, y, 0.8, x, y, r);
        grad.addColorStop(0, 'rgba(0,0,0,0.58)');
        grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        pctx.globalCompositeOperation = 'destination-out';
        pctx.fillStyle = grad;
        pctx.beginPath();
        pctx.arc(x, y, r, 0, Math.PI * 2);
        pctx.fill();
        pctx.restore();

        // 2. Micro-rastro esfumaçado no papel onde a borracha passou (quase imperceptível, ultra-real!)
        if (fctx) {
          fctx.save();
          fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const sg = fctx.createRadialGradient(x, y, 1, x, y, r * 1.15);
          sg.addColorStop(0, 'rgba(70, 62, 50, 0.018)');
          sg.addColorStop(1, 'rgba(70, 62, 50, 0)');
          fctx.fillStyle = sg;
          fctx.beginPath();
          fctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
          fctx.fill();
          fctx.restore();
        }
      }

      function rubTo(clientX, clientY) {
        const pCanvas = el._slotPencilCanvas;
        const fCanvas = el._slotFrameCanvas;
        if (!pCanvas) return;
        const rect = pCanvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const pctx = pCanvas.getContext('2d');
        const fctx = fCanvas ? fCanvas.getContext('2d') : null;
        const dpr = el._slotDpr || 1;

        if (!lastLocal) {
          stampEraser(pctx, fctx, x, y, dpr);
        } else {
          const dist = Math.hypot(x - lastLocal.x, y - lastLocal.y);
          const steps = Math.max(1, Math.ceil(dist / 3.5));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const ix = lastLocal.x + (x - lastLocal.x) * t;
            const iy = lastLocal.y + (y - lastLocal.y) * t;
            stampEraser(pctx, fctx, ix, iy, dpr);
          }
          if (ctx.sfx && ctx.sfx.setStrokeMotion) {
            ctx.sfx.setStrokeMotion('eraser', dist);
          }
        }

        el.classList.add('is-rubbed');
        lastLocal = { x, y };
      }

      el.addEventListener('pointerdown', (e) => {
        if (el.classList.contains('is-editing') || e.target === resetBtn) return;
        if (e.detail >= 2) return;
        rubbing = true;
        lastLocal = null;
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
        rubTo(e.clientX, e.clientY);
      });

      el.addEventListener('pointermove', (e) => {
        if (!rubbing) return;
        rubTo(e.clientX, e.clientY);
      });

      const stopRub = () => {
        if (!rubbing) return;
        rubbing = false;
        lastLocal = null;
        if (ctx.sfx && ctx.sfx.stopStrokeSound) ctx.sfx.stopStrokeSound();
      };
      el.addEventListener('pointerup', stopRub);
      el.addEventListener('pointercancel', stopRub);
    }

    // Duplo-clique para reescrever direto na ficha!
    if (editable) {
      el.title = 'Arraste para apagar a borracha · Duplo-clique para reescrever';
      el.addEventListener('dblclick', (e) => {
        if (e.target === resetBtn) return;
        el.classList.add('is-editing');
        txt.contentEditable = 'true';
        txt.focus();
        const sel = global.getSelection && global.getSelection();
        if (sel) {
          const range = document.createRange();
          range.selectNodeContents(txt);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      });

      function finishEdit() {
        if (!el.classList.contains('is-editing')) return;
        txt.contentEditable = 'false';
        if (!txt.textContent.trim()) txt.textContent = initialText;
        el.classList.remove('is-editing');
        draw();
        if (ctx.sfx && ctx.sfx.pencilTap) ctx.sfx.pencilTap();
      }

      txt.addEventListener('blur', finishEdit);
      txt.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finishEdit();
        } else if (e.key === 'Escape') {
          txt.textContent = initialText;
          finishEdit();
        }
      });
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
