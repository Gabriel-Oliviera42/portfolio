/* Componente: InlineMarks — Página 4 · Extras (#11, #12, #13)
 *
 * Depende de `inline-marks.js` (`window.InlineMarksCore` e `window.registerInlineMark`).
 *   #11 .mark-tape-label -> Fita crepe / kraft / washi rasgada à mão em Canvas 2x DPR
 *   #12 .mark-note / .mark-margin-wrap -> Nota manuscrita + seta curva à mão (PerfectFreehand)
 *   #13 .mark-redacted   -> Tarja de marcador chanfrado preto / lápis 2B revelável ao clicar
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
     UTILITÁRIO COMPARTILHADO: TRAÇO & SETA À MÃO (PerfectFreehand)
     ========================================================================== */
  function paintFreehand(ctx, pts, fill, size, alpha, startTaper, endTaper) {
    const getStroke = getPerfectFreehand();
    ctx.save();
    ctx.globalAlpha = alpha;
    if (getStroke) {
      const outline = getStroke(pts, {
        size,
        thinning: 0.48,
        smoothing: 0.45,
        streamline: 0.30,
        simulatePressure: false,
        start: { taper: startTaper != null ? startTaper : 3, cap: true },
        end: { taper: endTaper != null ? endTaper : 6, cap: true }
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

  function drawHandArrow(ctx, x0, y0, cx, cy, x1, y1, ink, size, rng) {
    const steps = 16;
    const shaft = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1 + (rng() - 0.5) * 0.65;
      const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1 + (rng() - 0.5) * 0.65;
      const pr = 0.42 + Math.sin(t * Math.PI) * 0.34;
      shaft.push([x, y, pr]);
    }
    paintFreehand(ctx, shaft, ink, size, 0.90, 4, 3);

    // Tangente real na ponta da seta (derivada da quadrática em t = 1)
    const tx = x1 - cx;
    const ty = y1 - cy;
    const angle = Math.atan2(ty, tx);
    const barbLen1 = 6.5 + rng() * 2.4;
    const barbLen2 = 6.2 + rng() * 2.2;
    const spread1 = 2.52 + (rng() - 0.5) * 0.16; // ~144°
    const spread2 = 2.58 + (rng() - 0.5) * 0.16;

    const b1x = x1 + Math.cos(angle + spread1) * barbLen1;
    const b1y = y1 + Math.sin(angle + spread1) * barbLen1;
    const b2x = x1 + Math.cos(angle - spread2) * barbLen2;
    const b2y = y1 + Math.sin(angle - spread2) * barbLen2;

    // Dois traços independentes para a ponta da seta (assimétricos como feitos à mão!)
    paintFreehand(ctx, [[x1, y1, 0.72], [(x1 + b1x) * 0.5, (y1 + b1y) * 0.5, 0.58], [b1x, b1y, 0.25]], ink, size * 0.92, 0.92, 1, 5);
    paintFreehand(ctx, [[x1, y1, 0.70], [(x1 + b2x) * 0.5, (y1 + b2y) * 0.5, 0.55], [b2x, b2y, 0.22]], ink, size * 0.88, 0.90, 1, 5);
  }

  /* ==========================================================================
     #11 FITA CREPE / ETIQUETA RASGADA (.mark-tape-label)
     Fita adesiva física com extremidades rasgadas à mão, textura de papel crepe /
     kraft / washi translúcida (deixando a pauta vazar sutilmente por baixo!).
     ========================================================================== */
  const TAPE_STYLES = {
    crepe: {
      c0: 'rgba(239, 227, 194, 0.88)',
      c1: 'rgba(232, 217, 180, 0.84)',
      c2: 'rgba(241, 229, 198, 0.89)',
      ridgeDark: 'rgba(154, 132, 88, 0.10)',
      ridgeLight: 'rgba(255, 251, 238, 0.18)',
      fringe: 'rgba(255, 250, 236, 0.58)',
      edge: 'rgba(148, 126, 84, 0.24)',
      kind: 'crepe'
    },
    kraft: {
      c0: 'rgba(198, 162, 114, 0.90)',
      c1: 'rgba(187, 149, 100, 0.88)',
      c2: 'rgba(202, 167, 120, 0.91)',
      ridgeDark: 'rgba(104, 70, 32, 0.12)',
      ridgeLight: 'rgba(238, 214, 174, 0.14)',
      fringe: 'rgba(232, 206, 166, 0.52)',
      edge: 'rgba(108, 74, 34, 0.30)',
      kind: 'kraft'
    },
    washi: {
      c0: 'rgba(188, 208, 179, 0.78)',
      c1: 'rgba(176, 199, 168, 0.74)',
      c2: 'rgba(192, 212, 184, 0.80)',
      ridgeDark: 'rgba(84, 108, 76, 0.10)',
      ridgeLight: 'rgba(248, 252, 244, 0.24)',
      fringe: 'rgba(242, 248, 238, 0.62)',
      edge: 'rgba(92, 118, 84, 0.24)',
      kind: 'washi'
    },
    red: {
      c0: 'rgba(218, 164, 150, 0.80)',
      c1: 'rgba(208, 151, 137, 0.76)',
      c2: 'rgba(222, 169, 155, 0.82)',
      ridgeDark: 'rgba(132, 56, 42, 0.10)',
      ridgeLight: 'rgba(255, 242, 236, 0.22)',
      fringe: 'rgba(252, 236, 228, 0.58)',
      edge: 'rgba(138, 62, 48, 0.25)',
      kind: 'washi'
    }
  };

  function getTapeStyle(el) {
    if (el.classList.contains('mark-tape-label--kraft')) return TAPE_STYLES.kraft;
    if (el.classList.contains('mark-tape-label--washi')) return TAPE_STYLES.washi;
    if (el.classList.contains('mark-tape-label--red'))   return TAPE_STYLES.red;
    return TAPE_STYLES.crepe;
  }

  function renderTapeCanvas(el, textSpan, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-tape-label__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 18;
    const baselineY = measureCssBaseline(el);
    const txtW = Math.max(26, textSpan.getBoundingClientRect().width || fs * 3);
    const elW = el.getBoundingClientRect().width || txtW;

    const style = getTapeStyle(el);
    const rng = makeRng(seed);
    const tiltDeg = (rng() > 0.5 ? 1 : -1) * (0.75 + rng() * 1.15);
    el.style.setProperty('--tape-tilt', tiltDeg.toFixed(2) + 'deg');

    const padX = Math.max(13, Math.round(fs * 0.72));
    const tapeW = Math.ceil(txtW + padX * 2);
    const tapeH = Math.ceil(fs * 1.44);
    const margin = 9;
    const W = tapeW + margin * 2;
    const H = tapeH + margin * 2;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-tape-label__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((elW - W) * 0.5) + 'px';
    canvas.style.top = Math.round(baselineY - fs * 0.34 - H * 0.5) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(tiltDeg * Math.PI / 180);

    const x0 = -tapeW * 0.5;
    const x1 = tapeW * 0.5;
    const y0 = -tapeH * 0.5;
    const y1 = tapeH * 0.5;

    // Pontos das bordas rasgadas à mão (esquerda e direita)
    const tearSteps = 7;
    const rightTear = [];
    const leftTear = [];
    for (let i = 0; i <= tearSteps; i++) {
      const t = i / tearSteps;
      const y = y0 + t * tapeH;
      const jR = (i === 0 || i === tearSteps) ? (rng() - 0.5) * 1.6 : (rng() - 0.5) * 5.2;
      const jL = (i === 0 || i === tearSteps) ? (rng() - 0.5) * 1.6 : (rng() - 0.5) * 5.2;
      rightTear.push([x1 + jR, y]);
      leftTear.push([x0 + jL, y]);
    }

    function traceTapePoly(c) {
      c.beginPath();
      c.moveTo(leftTear[0][0], leftTear[0][1]);
      // Borda superior levemente orgânica (tensão de fita colada)
      const topMidX = (leftTear[0][0] + rightTear[0][0]) * 0.5;
      c.quadraticCurveTo(topMidX, y0 + (rng() - 0.5) * 1.2, rightTear[0][0], rightTear[0][1]);
      // Rasgado direito
      for (let i = 1; i <= tearSteps; i++) c.lineTo(rightTear[i][0], rightTear[i][1]);
      // Borda inferior levemente orgânica
      const botMidX = (leftTear[tearSteps][0] + rightTear[tearSteps][0]) * 0.5;
      c.quadraticCurveTo(botMidX, y1 + (rng() - 0.5) * 1.2, leftTear[tearSteps][0], leftTear[tearSteps][1]);
      // Rasgado esquerdo (subindo)
      for (let i = tearSteps - 1; i >= 0; i--) c.lineTo(leftTear[i][0], leftTear[i][1]);
      c.closePath();
    }

    // 1. Sombra de contato fina e natural (fita colada em cima do papel!)
    ctx.save();
    ctx.shadowColor = 'rgba(42, 26, 10, 0.22)';
    ctx.shadowBlur = 2.4;
    ctx.shadowOffsetX = 0.7;
    ctx.shadowOffsetY = 1.4;
    const baseGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    baseGrad.addColorStop(0, style.c0);
    baseGrad.addColorStop(0.5, style.c1);
    baseGrad.addColorStop(1, style.c2);
    ctx.fillStyle = baseGrad;
    traceTapePoly(ctx);
    ctx.fill();
    ctx.restore();

    // 2. Textura interna recortada ao polígono da fita
    ctx.save();
    traceTapePoly(ctx);
    ctx.clip();

    if (style.kind === 'crepe') {
      // Micro-rugas transversais típicas de fita crepe!
      for (let rx = x0 - 4; rx < x1 + 4; rx += 2.3 + rng() * 1.6) {
        const lean = (rng() - 0.5) * 2.4;
        ctx.strokeStyle = rng() > 0.45 ? style.ridgeDark : style.ridgeLight;
        ctx.lineWidth = 0.6 + rng() * 0.7;
        ctx.beginPath();
        ctx.moveTo(rx, y0 - 1);
        ctx.quadraticCurveTo(rx + lean, 0, rx + lean * 0.5, y1 + 1);
        ctx.stroke();
      }
    } else if (style.kind === 'kraft') {
      // Fibras longitudinais de papel pardo + pontinhos de celulose
      for (let i = 0; i < 24; i++) {
        const fy = y0 + rng() * tapeH;
        const fx = x0 + rng() * tapeW * 0.7;
        const fl = 10 + rng() * 28;
        ctx.strokeStyle = rng() > 0.35 ? style.ridgeDark : style.ridgeLight;
        ctx.lineWidth = 0.55 + rng() * 0.5;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + fl, fy + (rng() - 0.5) * 1.2);
        ctx.stroke();
      }
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = 'rgba(84, 52, 20, 0.16)';
        ctx.fillRect(x0 + rng() * tapeW, y0 + rng() * tapeH, 0.9, 0.9);
      }
    } else {
      // Washi: fios delicados de papel kozo (papel de arroz translúcido)
      for (let i = 0; i < 18; i++) {
        const fx = x0 + rng() * tapeW;
        const fy = y0 + rng() * tapeH;
        const ang = rng() * Math.PI * 2;
        const len = 5 + rng() * 12;
        ctx.strokeStyle = rng() > 0.4 ? style.ridgeLight : style.ridgeDark;
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(
          fx + Math.cos(ang) * len * 0.5 + (rng() - 0.5) * 2,
          fy + Math.sin(ang) * len * 0.5 + (rng() - 0.5) * 2,
          fx + Math.cos(ang) * len,
          fy + Math.sin(ang) * len
        );
        ctx.stroke();
      }
    }

    // Leve vinco / relevo de cola nas bordas superior e inferior
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.34)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x0 - 4, y0 + 0.6);
    ctx.lineTo(x1 + 4, y0 + 0.6);
    ctx.stroke();

    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x0 - 4, y1 - 0.5);
    ctx.lineTo(x1 + 4, y1 - 0.5);
    ctx.stroke();
    ctx.restore();

    // 3. Fiarpinha clara fibrosa nas duas pontas rasgadas à mão!
    ctx.save();
    ctx.strokeStyle = style.fringe;
    ctx.lineWidth = 1.15;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    rightTear.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
    ctx.stroke();
    ctx.beginPath();
    leftTear.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    el.appendChild(canvas);
  }

  registerInlineMark('.mark-tape-label', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-tape-label__text';
    txt.setAttribute('data-no-hand', '');
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderTapeCanvas(el, txt, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #12 NOTA DE MARGEM + SETA À MÃO (.mark-note & .mark-margin-wrap)
     ========================================================================== */
  function getNoteInk(el, ctx) {
    if (el.classList.contains('mark-note--red') || el.classList.contains('mark-margin-note--red')) {
      return '#8c1f17';
    }
    if (el.classList.contains('mark-note--bic') || el.classList.contains('mark-margin-note--bic')) {
      return '#193b75';
    }
    return ctx.createPattern(getGraphiteTile(), 'repeat');
  }

  // Modo A: Callout inline compacto (.mark-note)
  function renderInlineNoteCanvas(el, anchorEl, slotEl, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-note__canvas');
    if (oldCanvas) oldCanvas.remove();

    const elRect = el.getBoundingClientRect();
    const aRect = anchorEl.getBoundingClientRect();
    const sRect = slotEl.getBoundingClientRect();
    if (!aRect.width || !sRect.width) return;

    const fs = parseFloat(getComputedStyle(anchorEl).fontSize) || 18;
    const baselineY = measureCssBaseline(anchorEl);
    const padX = 6;
    const padY = 12;
    const W = Math.ceil((sRect.right - aRect.left) + padX * 2);
    const H = Math.ceil(Math.max(aRect.height, fs * 1.4) + padY * 2);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-note__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((aRect.left - elRect.left) - padX) + 'px';
    canvas.style.top = Math.round((aRect.top - elRect.top) - padY) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const rng = makeRng(seed);
    const ink = getNoteInk(el, ctx);
    const baseInCanvas = padY + baselineY;

    // 1. Sublinhado sutil à mão sob a palavra-âncora
    const ulSteps = Math.max(6, Math.round(aRect.width / 10));
    const ulPts = [];
    for (let i = 0; i <= ulSteps; i++) {
      const t = i / ulSteps;
      const x = padX - 1 + t * (aRect.width + 2);
      const y = baseInCanvas + 2.6 + Math.sin(t * Math.PI) * 1.1 + (rng() - 0.5) * 0.8;
      ulPts.push([x, y, 0.45 + Math.sin(t * Math.PI) * 0.30]);
    }
    paintFreehand(ctx, ulPts, ink, Math.max(1.5, fs * 0.085), 0.82, 3, 5);

    // 2. Seta curva à mão saindo da anotação à direita e apontando para o termo!
    const xStart = padX + (sRect.right - aRect.left) - 3;
    const yStart = baseInCanvas - fs * 0.36;
    const xEnd = padX + aRect.width + 4.5;
    const yEnd = baseInCanvas - fs * 0.16;
    const cx = (xStart + xEnd) * 0.5 + 2;
    const cy = Math.min(yStart, yEnd) - Math.max(6, fs * 0.38);

    drawHandArrow(ctx, xStart, yStart, cx, cy, xEnd, yEnd, ink, Math.max(1.65, fs * 0.088), rng);
    el.appendChild(canvas);
  }

  registerInlineMark('.mark-note', (el, ctx) => {
    const raw = el.textContent.trim();
    const noteText = el.dataset.note || '';
    const rng = makeRng(ctx.seed);
    const tilt = ((rng() > 0.5 ? 1 : -1) * (1.4 + rng() * 1.8)).toFixed(2) + 'deg';
    el.style.setProperty('--note-tilt', tilt);

    el.textContent = '';

    const anchor = document.createElement('span');
    anchor.className = 'mark-note__anchor';
    anchor.textContent = raw;
    el.appendChild(anchor);

    const slot = document.createElement('span');
    slot.className = 'mark-note__arrow-slot';
    slot.setAttribute('aria-hidden', 'true');
    el.appendChild(slot);

    const aside = document.createElement('span');
    aside.className = 'mark-note__aside';
    aside.setAttribute('data-no-hand', '');
    aside.textContent = noteText;
    el.appendChild(aside);

    const draw = () => renderInlineNoteCanvas(el, anchor, slot, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  // Modo B: Parágrafo com nota de margem real + seta dinâmica responsiva!
  function renderMarginWrap(wrap, seed) {
    if (wrap.offsetParent === null) return;
    const oldCanvas = wrap.querySelector(':scope > .mark-margin-canvas');
    if (oldCanvas) oldCanvas.remove();

    const wRect = wrap.getBoundingClientRect();
    if (!wRect.width || !wRect.height) return;

    const W = Math.ceil(wRect.width);
    const H = Math.ceil(wRect.height);
    const padY = 26;
    const dpr = Math.min(2, global.devicePixelRatio || 1);

    const canvas = document.createElement('canvas');
    canvas.className = 'mark-margin-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round((H + padY * 2) * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = (H + padY * 2) + 'px';
    canvas.style.top = (-padY) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.translate(0, padY);

    const rng = makeRng(seed);
    const notes = wrap.querySelectorAll('.mark-margin-note[data-for]');
    notes.forEach((note, idx) => {
      const targetId = note.dataset.for;
      const anchor = wrap.querySelector(`.mark-margin-anchor[data-note-id="${targetId}"]`);
      if (!anchor) return;

      const ink = getNoteInk(note, ctx);
      const nRect = note.getBoundingClientRect();
      const rects = anchor.getClientRects();
      if (!rects.length) return;
      const lastR = rects[rects.length - 1];

      // 1. Sublinhado orgânico sob cada linha do trecho-âncora
      Array.from(rects).forEach(r => {
        const ax0 = r.left - wRect.left;
        const ax1 = r.right - wRect.left;
        const ay = (r.bottom - wRect.top) - 2.5;
        const steps = Math.max(6, Math.round((ax1 - ax0) / 12));
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          pts.push([
            ax0 - 1 + t * (ax1 - ax0 + 2),
            ay + Math.sin(t * Math.PI) * 1.1 + (rng() - 0.5) * 0.8,
            0.46 + Math.sin(t * Math.PI) * 0.28
          ]);
        }
        paintFreehand(ctx, pts, ink, 1.75, 0.82, 3, 5);
      });

      // 2. Roteamento inteligente sem cruzar texto e sem cortes!
      const paraEl = wrap.querySelector('p, .sheet-p');
      const pRect = paraEl ? paraEl.getBoundingClientRect() : wRect;
      const noteIsRight = nRect.left > lastR.right - 12;

      const aRight = lastR.right - wRect.left;
      const aMidX = (lastR.left + lastR.right) * 0.5 - wRect.left;
      const aMidY = (lastR.top + lastR.bottom) * 0.5 - wRect.top;
      const aBot = (lastR.bottom - wRect.top) - 1;

      const nLeft = nRect.left - wRect.left;
      const nTop = nRect.top - wRect.top;
      const nMidY = (nRect.top + nRect.bottom) * 0.5 - wRect.top;
      const nBot = nRect.bottom - wRect.top;

      if (noteIsRight) {
        const nearRightEdge = (pRect.right - lastR.right) < 64;
        const onLastLine = (pRect.bottom - lastR.bottom) < 22;
        if (nearRightEdge || onLastLine) {
          // Espaço livre à direita da palavra: arco limpo direto até ela!
          const x0 = nLeft - 6;
          const y0 = nMidY + 2;
          const x1 = aRight + 10;
          const y1 = aMidY + 3;
          const span = Math.abs(x0 - x1);
          const sag = Math.min(18, Math.max(8, span * 0.11));
          const cx = (x0 + x1) * 0.5;
          const cy = Math.max(y0, y1) + sag;
          drawHandArrow(ctx, x0, y0, cx, cy, x1, y1, ink, 1.85, rng);
        } else {
          // Âncora no meio do parágrafo: contorna suavemente por baixo
          const x0 = nLeft - 4;
          const y0 = nBot - 6;
          const x1 = aMidX + 4;
          const y1 = aBot + 5;
          const cx = (x0 + x1) * 0.5 + 10;
          const cy = Math.max(y0, y1) + 16;
          drawHandArrow(ctx, x0, y0, cx, cy, x1, y1, ink, 1.8, rng);
        }
      } else {
        // Mobile: seta curva subindo suavemente (⤴) da nota até a palavra sublinhada!
        const x0 = nLeft - 8;
        const y0 = nTop + 18;
        const x1 = Math.min(W - 14, aMidX + 6);
        const y1 = aBot + 5;
        const cx = Math.min(x0, x1) - 14;
        const cy = Math.max(y0, y1) + 4;
        drawHandArrow(ctx, x0, y0, cx, cy, x1, y1, ink, 1.8, rng);
      }
    });

    wrap.appendChild(canvas);
  }

  registerInlineMark('.mark-margin-wrap', (wrap, ctx) => {
    const rng = makeRng(ctx.seed);
    wrap.querySelectorAll('.mark-margin-note').forEach(note => {
      const tilt = ((rng() > 0.5 ? 1 : -1) * (1.4 + rng() * 1.6)).toFixed(2) + 'deg';
      note.style.setProperty('--note-tilt', tilt);
    });
    const draw = () => renderMarginWrap(wrap, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #13 TRECHO CENSURADO / SEGREDO REVELÁVEL (.mark-redacted)
     Duas passadas de pincel marcador permanente chanfrado (ou sombreado denso
     de lápis 2B), com sangramento orgânico na fibra — clica para revelar!
     ========================================================================== */
  function renderRedactedCanvas(el, textSpan, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-redacted__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 18;
    const baselineY = measureCssBaseline(el);
    const txtW = Math.max(22, textSpan.getBoundingClientRect().width || fs * 3);
    const elW = el.getBoundingClientRect().width || txtW;

    const isPencil = el.classList.contains('mark-redacted--pencil');
    const isInk = el.classList.contains('mark-redacted--ink');
    const rng = makeRng(seed);

    const padX = 9;
    const bandH = Math.ceil(fs * 1.16);
    const padY = 6;
    const W = Math.ceil(txtW + padX * 2);
    const H = bandH + padY * 2;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-redacted__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((elW - W) * 0.5) + 'px';
    canvas.style.top = Math.round(baselineY - fs * 0.78 - padY) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    if (isPencil) {
      // Censura realista a Lápis 2B: miolo sombreado denso + hachuras diagonais apertadas
      // feitas com a lateral do grafite (zero formato de "centopeia" bolhosa!).
      const graphite = ctx.createPattern(getGraphiteTile(), 'repeat');
      const x0 = padX - 4;
      const x1 = W - padX + 4;
      const yTop = padY + 1.5;
      const yBot = H - padY - 1.5;
      const midY = (yTop + yBot) * 0.5;

      // 1. Base densa de grafite deitado (3 passadas horizontais superpostas levemente inclinadas)
      for (let p = 0; p < 3; p++) {
        const yOff = (p - 1) * (bandH * 0.24);
        const pts = [];
        const segs = Math.max(7, Math.round((x1 - x0) / 14));
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const x = (p % 2 === 0) ? (x0 + t * (x1 - x0)) : (x1 - t * (x1 - x0));
          pts.push([x + (rng() - 0.5) * 1.5, midY + yOff + (rng() - 0.5) * 1.6, 0.80 + rng() * 0.16]);
        }
        paintFreehand(ctx, pts, graphite, Math.max(6.2, bandH * 0.44), 0.72, 4, 5);
      }

      // 2. Hachuras diagonais rápidas e juntas (~4.5px de passo) dando textura real de grafite 2B!
      const step = 4.4;
      const slant = 5.2;
      for (let hx = x0 + 2; hx <= x1 - 2; hx += step) {
        const jTop = (rng() - 0.5) * 2.6;
        const jBot = (rng() - 0.5) * 2.6;
        const p1 = [hx + slant * 0.5 + (rng() - 0.5) * 1.1, yTop + jTop, 0.62 + rng() * 0.22];
        const pm = [hx + (rng() - 0.5) * 0.8, midY + (rng() - 0.5) * 1.2, 0.88];
        const p2 = [hx - slant * 0.5 + (rng() - 0.5) * 1.1, yBot + jBot, 0.56 + rng() * 0.22];
        paintFreehand(ctx, [p1, pm, p2], graphite, Math.max(2.9, fs * 0.16), 0.78, 2, 2);
      }

      // 3. Reforço suave de pressão no centro para cobrir 100% da letra sem vazar
      const corePts = [
        [x0 + 1, midY + (rng() - 0.5), 0.76],
        [(x0 + x1) * 0.5, midY + (rng() - 0.5) * 1.2, 0.90],
        [x1 - 1, midY + (rng() - 0.5), 0.74]
      ];
      paintFreehand(ctx, corePts, '#2b2722', Math.max(6.0, bandH * 0.42), 0.34, 5, 5);

      el.appendChild(canvas);
      return;
    }

    // Marcador permanente chanfrado (preto nanquim ou azul-noite --ink)
    const inkMain = isInk ? '#122446' : '#181614';
    const inkBleed = isInk ? 'rgba(18, 36, 70, 0.24)' : 'rgba(24, 20, 16, 0.24)';

    const off = document.createElement('canvas');
    off.width = Math.round(W * dpr);
    off.height = Math.round(H * dpr);
    const octx = off.getContext('2d');
    octx.scale(dpr, dpr);

    function drawChiselPass(yCenter, halfH, xL, xR, slant, alpha) {
      const topPts = [];
      const botPts = [];
      const segs = Math.max(6, Math.round((xR - xL) / 14));
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const x = xL + t * (xR - xL);
        const arch = Math.sin(t * Math.PI) * -0.8;
        topPts.push([x + slant, yCenter - halfH + arch + (rng() - 0.5) * 1.25]);
        botPts.push([x - slant, yCenter + halfH + arch + (rng() - 0.5) * 1.25]);
      }
      octx.save();
      octx.globalAlpha = alpha;
      octx.fillStyle = inkMain;
      octx.shadowColor = inkBleed;
      octx.shadowBlur = 1.4;
      octx.beginPath();
      topPts.forEach((pt, idx) => (idx === 0 ? octx.moveTo(pt[0], pt[1]) : octx.lineTo(pt[0], pt[1])));
      for (let i = botPts.length - 1; i >= 0; i--) octx.lineTo(botPts[i][0], botPts[i][1]);
      octx.closePath();
      octx.fill();
      octx.restore();
    }

    const xL1 = padX - 4.2 + rng() * 1.4;
    const xR1 = W - padX + 4.4 - rng() * 1.4;
    const xL2 = padX - 2.6 + rng() * 1.8;
    const xR2 = W - padX + 5.6 - rng() * 1.4;
    const midY = H * 0.5;
    drawChiselPass(midY - bandH * 0.13, bandH * 0.35, xL1, xR1, 2.3, 0.94);
    drawChiselPass(midY + bandH * 0.14, bandH * 0.35, xL2, xR2, 2.0, 0.96);

    // Riscos secos sutis de ponta de feltro + micro-poros perto das bordas
    octx.save();
    octx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 4; i++) {
      const sy = padY + (i < 2 ? rng() * 2.8 : bandH - rng() * 2.8);
      octx.strokeStyle = `rgba(0,0,0,${(0.14 + rng() * 0.15).toFixed(2)})`;
      octx.lineWidth = 0.65 + rng() * 0.65;
      octx.beginPath();
      octx.moveTo(xL1 + rng() * 16, sy);
      octx.lineTo(xR2 - rng() * 10, sy + (rng() - 0.5) * 1.0);
      octx.stroke();
    }
    const exitFade = octx.createLinearGradient(xR2 - 8, 0, xR2 + 2, 0);
    exitFade.addColorStop(0, 'rgba(0,0,0,0)');
    exitFade.addColorStop(1, 'rgba(0,0,0,0.20)');
    octx.fillStyle = exitFade;
    octx.fillRect(xR2 - 8, 0, 12, H);
    octx.restore();

    ctx.drawImage(off, 0, 0, W, H);
    el.appendChild(canvas);
  }

  registerInlineMark('.mark-redacted', (el, ctx) => {
    const raw = el.textContent.trim();
    const isInteractive = el.hasAttribute('data-interactive');
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-redacted__text';
    txt.setAttribute('data-no-hand', '');
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderRedactedCanvas(el, txt, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);

    if (isInteractive) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.title = 'Clique para revelar ou ocultar o trecho censurado';

      function syncAria() {
        const open = el.classList.contains('is-revealed');
        el.setAttribute('aria-expanded', open ? 'true' : 'false');
        el.setAttribute('aria-label', open ? `Ocultar segredo: ${raw}` : 'Revelar trecho censurado');
        txt.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      syncAria();

      function toggle() {
        const open = el.classList.toggle('is-revealed');
        syncAria();
        if (ctx.sfx) {
          if (open) ctx.sfx.pencilTap && ctx.sfx.pencilTap();
          else ctx.sfx.eraserThud && ctx.sfx.eraserThud();
        }
      }

      el.addEventListener('click', toggle);
      el.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          toggle();
        }
      });
    } else {
      txt.setAttribute('aria-hidden', 'true');
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
