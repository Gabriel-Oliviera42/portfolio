/* Componente: InlineMarks — Página 2 · Ênfase (#04, #05, #06, #07)
 *
 * Depende de `inline-marks.js` (`window.InlineMarksCore` e `window.registerInlineMark`).
 * Todas as 4 marcações são pintadas em Canvas 2x DPR 1:1 com física real de instrumento:
 *   #04 .mark-hl        -> Marca-texto de ponta chanfrada (~62°), acúmulo de corante na parada e falhas secas
 *   #05 .mark-underline -> Sublinhado à mão (arco real de pulso via PerfectFreehand, simples/duplo/ondulado)
 *   #06 .mark-circle    -> Circulado à mão (espiral 400°+ sobrepondo o início, simples ou volta dupla)
 *   #07 .mark-box       -> Caixa esboçada em 4 traços independentes que se cruzam levemente nas 4 quinas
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
    extractTextProfile,
    drawFreehandPath
  } = C;

  // Helper comum de instrumento (lápis 2B com dente do papel vs canetas vermelha/BIC/nanquim)
  function getInkFill(ctx, instrument) {
    if (instrument === 'pencil') return ctx.createPattern(getGraphiteTile(), 'repeat');
    if (instrument === 'red') return '#8d1e15';
    if (instrument === 'bic') return '#163872';
    return '#211b15';
  }

  function detectInstrument(el, fallback) {
    if (el.classList.contains('mark-underline--red') || el.classList.contains('mark-circle--red') || el.classList.contains('mark-box--red')) return 'red';
    if (el.classList.contains('mark-underline--bic') || el.classList.contains('mark-circle--bic') || el.classList.contains('mark-box--bic')) return 'bic';
    if (el.classList.contains('mark-underline--pencil') || el.classList.contains('mark-circle--pencil') || el.classList.contains('mark-box--pencil')) return 'pencil';
    if (el.classList.contains('mark-underline--nanquim') || el.classList.contains('mark-circle--nanquim') || el.classList.contains('mark-box--nanquim')) return 'nanquim';
    return fallback;
  }

  function paintFreehand(ctx, pts, fill, opts) {
    const getStroke = getPerfectFreehand();
    ctx.save();
    ctx.globalAlpha = opts.alpha != null ? opts.alpha : 0.92;
    if (getStroke) {
      const outline = getStroke(pts, {
        size: opts.size,
        thinning: opts.thinning != null ? opts.thinning : 0.48,
        smoothing: opts.smoothing != null ? opts.smoothing : 0.5,
        streamline: opts.streamline != null ? opts.streamline : 0.34,
        simulatePressure: false,
        start: { taper: opts.taperStart != null ? opts.taperStart : 4, cap: true },
        end: { taper: opts.taperEnd != null ? opts.taperEnd : 14, cap: true }
      });
      ctx.fillStyle = fill;
      drawFreehandPath(ctx, outline);
      ctx.fill();
    } else {
      ctx.strokeStyle = fill;
      ctx.lineWidth = opts.size * 0.72;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ==========================================================================
     #04 MARCA-TEXTO GASTO (.mark-hl)
     Ponta chanfrada inclinada (~62°), poça sutil de tinta no início e sobretudo
     na parada direita, estrias secas de feltro gasto e textura de fibra do papel!
     ========================================================================== */
  const HL_PALETTES = {
    amarelo: { body: [246, 224, 62],  pool: [219, 182, 18], alpha: 0.52 },
    verde:   { body: [152, 218, 108], pool: [98, 174, 66],  alpha: 0.44 },
    rosa:    { body: [242, 152, 160], pool: [212, 98, 112], alpha: 0.44 },
    azul:    { body: [130, 206, 220], pool: [78, 158, 180], alpha: 0.42 }
  };

  function getHlPalette(el) {
    if (el.classList.contains('mark-hl--verde')) return HL_PALETTES.verde;
    if (el.classList.contains('mark-hl--rosa'))  return HL_PALETTES.rosa;
    if (el.classList.contains('mark-hl--azul'))  return HL_PALETTES.azul;
    return HL_PALETTES.amarelo;
  }

  function renderHighlighterCanvas(el, textSpan, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-hl__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(textSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const baselineY = measureCssBaseline(el);
    const domW = Math.max(18, textSpan.getBoundingClientRect().width || fs * 3);
    const elW = el.getBoundingClientRect().width || domW;

    const pal = getHlPalette(el);
    const isDouble = el.classList.contains('mark-hl--double');
    const rng = makeRng(seed);

    const padL = Math.max(8, Math.round(fs * 0.44));
    const padR = Math.max(10, Math.round(fs * 0.52));
    const nibH = Math.max(13, Math.round(fs * 0.98)); // largura física da ponta chanfrada
    const padY = 6;
    const W = Math.ceil(domW + padL + padR);
    const H = Math.ceil(nibH + padY * 2);

    const canvasLeft = Math.round((elW - W) * 0.5);
    // Centraliza o traço sobre a altura-x das letras (levemente acima da baseline, como real!)
    const canvasTop = Math.round(baselineY - nibH * 0.8 - padY);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-hl__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = canvasLeft + 'px';
    canvas.style.top = canvasTop + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    function drawChiselPass(yShift, slantPx, xTrimL, xTrimR, passAlpha) {
      const xL = Math.max(3, padL * 0.45 + xTrimL);
      const xR = Math.min(W - 3, W - padR * 0.42 - xTrimR);
      const yT = padY + yShift;
      const yB = padY + nibH + yShift;
      const midTilt = (rng() * 2.2 - 1.1);
      const midBow = (rng() * 2.4 - 1.2);

      // Silhueta chanfrada real (~62°) com micro-ondulação orgânica da tinta absorvendo na fibra
      function traceChiselShape() {
        const segs = 12;
        ctx.beginPath();
        ctx.moveTo(xL + slantPx, yT + (rng() * 0.9 - 0.45));
        for (let i = 1; i <= segs; i++) {
          const t = i / segs;
          const x = (xL + slantPx) + ((xR + slantPx * 0.3) - (xL + slantPx)) * t;
          const y = yT + midTilt * t + Math.sin(t * Math.PI) * midBow + (rng() * 0.9 - 0.45);
          ctx.lineTo(x, y);
        }
        // Parada chanfrada direita
        ctx.quadraticCurveTo(
          xR + slantPx * 0.36 + 1.4,
          (yT + yB) * 0.5 + midTilt * 0.6,
          xR - slantPx * 0.65,
          yB + midTilt
        );
        for (let i = segs - 1; i >= 0; i--) {
          const t = i / segs;
          const x = (xL - slantPx * 0.15) + ((xR - slantPx * 0.65) - (xL - slantPx * 0.15)) * t;
          const y = yB + midTilt * t + Math.sin(t * Math.PI) * midBow * 0.85 + (rng() * 0.9 - 0.45);
          ctx.lineTo(x, y);
        }
        // Pouso chanfrado esquerdo
        ctx.quadraticCurveTo(
          xL - slantPx * 0.16 - 1.1,
          (yT + yB) * 0.5,
          xL + slantPx,
          yT + (rng() * 0.8 - 0.4)
        );
        ctx.closePath();
      }

      const [r, g, b] = pal.body;
      const [pr, pg, pb] = pal.pool;

      ctx.save();
      traceChiselShape();
      ctx.clip();

      // 1. Corpo do corante com leve gradiente vertical (borda superior do feltro levemente mais seca!)
      const vGrad = ctx.createLinearGradient(0, yT, 0, yB);
      vGrad.addColorStop(0, `rgba(${r},${g},${b},${(passAlpha * 0.82).toFixed(3)})`);
      vGrad.addColorStop(0.24, `rgba(${r},${g},${b},${(passAlpha * 0.98).toFixed(3)})`);
      vGrad.addColorStop(0.8, `rgba(${r},${g},${b},${(passAlpha * 1.04).toFixed(3)})`);
      vGrad.addColorStop(1, `rgba(${pr},${pg},${pb},${(passAlpha * 0.94).toFixed(3)})`);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Acúmulo real de tinta na PARADA DIREITA (assinatura clássica de marca-texto real!)
      const stopX = xR - slantPx * 0.2;
      const stopGrad = ctx.createLinearGradient(stopX - 10, 0, stopX + 4, 0);
      stopGrad.addColorStop(0, `rgba(${pr},${pg},${pb},0)`);
      stopGrad.addColorStop(0.58, `rgba(${pr},${pg},${pb},${(passAlpha * 0.48).toFixed(3)})`);
      stopGrad.addColorStop(1, `rgba(${pr},${pg},${pb},${(passAlpha * 0.62).toFixed(3)})`);
      ctx.fillStyle = stopGrad;
      ctx.fillRect(stopX - 12, 0, 20, H);

      // 3. Leve poça inicial na ENTRADA ESQUERDA onde a ponta encostou
      const startGrad = ctx.createLinearGradient(xL - 2, 0, xL + 10, 0);
      startGrad.addColorStop(0, `rgba(${pr},${pg},${pb},${(passAlpha * 0.34).toFixed(3)})`);
      startGrad.addColorStop(1, `rgba(${pr},${pg},${pb},0)`);
      ctx.fillStyle = startGrad;
      ctx.fillRect(xL - 4, 0, 16, H);

      // 4. Estrias finas de feltro gasto (3–5 riscos secos fininhos percorrendo o traço)
      const dryStreaks = 4 + Math.floor(rng() * 3);
      for (let i = 0; i < dryStreaks; i++) {
        const sy = yT + (0.12 + rng() * 0.76) * nibH;
        const isDrier = rng() < 0.6;
        ctx.save();
        if (isDrier) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = `rgba(0,0,0,${(0.16 + rng() * 0.16).toFixed(2)})`;
        } else {
          ctx.strokeStyle = `rgba(${pr},${pg},${pb},${(passAlpha * 0.24).toFixed(2)})`;
        }
        ctx.lineWidth = 0.7 + rng() * 1.1;
        ctx.beginPath();
        ctx.moveTo(xL - 2, sy);
        ctx.quadraticCurveTo((xL + xR) * 0.5, sy + midBow * 0.8, xR + 4, sy + midTilt);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Micro-grão sutil de papel absorvendo o corante
      ctx.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < Math.round(W * 0.35); k++) {
        const gx = xL + rng() * (xR - xL);
        const gy = yT + rng() * nibH;
        ctx.fillStyle = `rgba(0,0,0,${(0.06 + rng() * 0.08).toFixed(2)})`;
        ctx.fillRect(gx, gy, 1.2, 1.2);
      }

      ctx.restore();
    }

    const slantPx = Math.max(3.5, nibH * (0.28 + rng() * 0.08));
    drawChiselPass(0, slantPx, 0, 0, pal.alpha);

    // Em --double, uma 2ª passada em ângulo sutil (~1.8°) cria sobreposição orgânica real!
    if (isDouble) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.rotate((rng() > 0.5 ? 1 : -1) * 0.028);
      ctx.translate(-W * 0.5, -H * 0.5);
      drawChiselPass(rng() > 0.5 ? 1.8 : -1.6, slantPx * 0.9, 3 + rng() * 3, 2 + rng() * 4, pal.alpha * 0.58);
      ctx.restore();
    }

    el.insertBefore(canvas, textSpan);
  }

  registerInlineMark('.mark-hl', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-hl__text';
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderHighlighterCanvas(el, txt, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #05 SUBLINHADO À MÃO (.mark-underline)
     Escala 1:1 em pixels reais via PerfectFreehand:
       - padrão   : arco natural de pulso com afunilamento na saída
       - --double : 2 traços realmente distintos (2º mais curto e ligeiramente deslocado)
       - --wavy   : rabisco ondulado orgânico à mão (passo e altura variáveis por curva!)
     ========================================================================== */
  function renderUnderlineCanvas(el, textSpan, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-underline__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(textSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const baselineY = measureCssBaseline(el);
    const domW = Math.max(16, textSpan.getBoundingClientRect().width || fs * 3);

    const isDouble = el.classList.contains('mark-underline--double');
    const isWavy = el.classList.contains('mark-underline--wavy');
    const inst = detectInstrument(el, 'red');
    const rng = makeRng(seed);

    const padL = 5;
    const padR = 8;
    const W = Math.ceil(domW + padL + padR);
    const H = isDouble ? 18 : isWavy ? 17 : 14;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-underline__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = (-padL) + 'px';
    canvas.style.top = Math.round(baselineY - 1) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const fill = getInkFill(ctx, inst);

    const x0 = padL - 2;
    const x1 = padL + domW + 3;
    const span = Math.max(12, x1 - x0);
    const baseSize = inst === 'pencil' ? Math.max(2.1, fs * 0.125) : Math.max(1.75, fs * 0.105);

    if (isWavy) {
      // Ondulado feito à mão: cada meio-ciclo tem largura e crista próprios (nunca senoide robótica!)
      const avgHalf = Math.max(4.6, fs * 0.28);
      const pts = [];
      let curX = x0;
      let dirY = rng() > 0.5 ? -1 : 1;
      const baseMid = 7.4;
      const drift = (rng() * 1.8 - 0.9);
      pts.push([curX, baseMid + (rng() * 1.2 - 0.6), 0.64]);

      while (curX < x1 - 2) {
        const halfW = avgHalf * (0.76 + rng() * 0.5);
        const nextX = Math.min(x1, curX + halfW);
        const prog = (curX - x0) / span;
        const amp = Math.max(1.8, fs * 0.125) * (0.72 + rng() * 0.55) * (0.82 + Math.sin(prog * Math.PI) * 0.26);
        const peakX = curX + (nextX - curX) * (0.52 + rng() * 0.14); // leve inclinação cursiva pra direita
        const peakY = baseMid + drift * (prog - 0.5) + dirY * amp;
        const pPeak = Math.max(0.24, 0.66 - prog * 0.22 + (dirY > 0 ? 0.08 : -0.05));

        pts.push([(curX + peakX) * 0.5, (pts[pts.length - 1][1] + peakY) * 0.5, pPeak * 0.92]);
        pts.push([peakX, peakY, pPeak]);
        curX = nextX;
        dirY = -dirY;
      }
      pts.push([x1 + 1.5, baseMid + drift * 0.5 + (rng() * 1.4 - 0.7), 0.2]);

      paintFreehand(ctx, pts, fill, {
        size: baseSize * 0.94,
        thinning: 0.48,
        smoothing: 0.54,
        streamline: 0.34,
        taperStart: 3,
        taperEnd: 12,
        alpha: inst === 'pencil' ? 0.9 : 0.92
      });
    } else {
      function makeArcPoints(sx, ex, yStart, yEnd, bow) {
        const segs = Math.max(10, Math.round((ex - sx) / 8));
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const x = sx + (ex - sx) * t;
          const y = yStart + (yEnd - yStart) * t + Math.sin(t * Math.PI) * bow + (rng() * 0.55 - 0.27);
          const p = 0.74 - t * 0.36 + Math.sin(t * Math.PI) * 0.1;
          pts.push([x, y, Math.max(0.18, Math.min(0.92, p))]);
        }
        return pts;
      }

      const y1L = 4.6 + (rng() * 1.4 - 0.7);
      const y1R = 4.0 + (rng() * 1.8 - 0.9);
      const bow1 = (rng() > 0.35 ? -1 : 1) * (1.2 + rng() * 1.5);
      paintFreehand(ctx, makeArcPoints(x0, x1, y1L, y1R, bow1), fill, {
        size: baseSize,
        thinning: 0.52,
        taperStart: 3,
        taperEnd: 16,
        alpha: inst === 'pencil' ? 0.92 : 0.94
      });

      if (isDouble) {
        const x2L = x0 + 3 + rng() * 5;
        const x2R = x1 - 2 - rng() * 6;
        const y2L = y1L + 4.4 + (rng() * 1.2 - 0.6);
        const y2R = y1R + 4.0 + (rng() * 1.4 - 0.7);
        const bow2 = bow1 * 0.55 + (rng() * 1.4 - 0.7);
        paintFreehand(ctx, makeArcPoints(x2L, Math.max(x2L + 10, x2R), y2L, y2R, bow2), fill, {
          size: baseSize * 0.88,
          thinning: 0.56,
          taperStart: 4,
          taperEnd: 18,
          alpha: inst === 'pencil' ? 0.82 : 0.85
        });
      }
    }

    el.appendChild(canvas);
  }

  registerInlineMark('.mark-underline', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-underline__text';
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderUnderlineCanvas(el, txt, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #06 CIRCULADO À MÃO (.mark-circle)
     Espiral real de ~405°–445° (ou ~650° em --double) com separação orgânica
     visível onde a ponta final cruza sobre o início!
     ========================================================================== */
  function renderCircleCanvas(el, textSpan, text, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-circle__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(textSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const baselineY = measureCssBaseline(el);
    const prof = extractTextProfile(text, fontStr, fs);

    const domW = Math.max(14, textSpan.getBoundingClientRect().width || prof.rawW);
    const elW = el.getBoundingClientRect().width || domW;
    const inkTopRel = Math.min(prof.minRelY, -fs * 0.62);
    const inkBotRel = Math.max(prof.maxRelY, fs * 0.14);
    const inkH = inkBotRel - inkTopRel;
    const inkCenterRelY = (inkTopRel + inkBotRel) * 0.5;

    const isDouble = el.classList.contains('mark-circle--double');
    const inst = detectInstrument(el, 'red');
    const rng = makeRng(seed);

    const rx = domW * 0.5 + Math.max(8, fs * 0.44);
    const ry = Math.max(inkH * 0.64 + 4.5, fs * 0.66);
    const pad = 12;
    const W = Math.ceil((rx + pad) * 2);
    const H = Math.ceil((ry + pad) * 2);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-circle__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((elW - W) * 0.5) + 'px';
    canvas.style.top = Math.round(baselineY + inkCenterRelY - H * 0.5) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const fill = getInkFill(ctx, inst);

    const cx = W * 0.5;
    const cy = H * 0.5;
    const tilt = (rng() * 0.09 - 0.045);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    const dir = rng() > 0.2 ? -1 : 1;
    const startAngle = -Math.PI * (0.55 + rng() * 0.2);
    const totalSweep = isDouble
      ? Math.PI * (3.55 + rng() * 0.4)
      : Math.PI * (2.25 + rng() * 0.24);

    const steps = isDouble ? 68 : 44;
    const pts = [];
    const ph1 = rng() * Math.PI * 2;
    const ph2 = rng() * Math.PI * 2;
    // Separação visível entre o início e o rabicho que ultrapassa a origem (ou entre as 2 voltas!)
    const spiralOut = (rng() > 0.5 ? 1 : -1) * (isDouble ? (4.2 + rng() * 1.4) : (3.4 + rng() * 1.5));
    const loopShiftX = isDouble ? (rng() * 3.4 - 1.7) : (rng() * 2.2 - 1.1);
    const loopShiftY = isDouble ? (rng() * 2.8 - 1.4) : (rng() * 1.8 - 0.9);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAngle + dir * totalSweep * t;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const wideFactor = Math.min(1, Math.max(0, (rx / ry - 1.4) * 0.35));
      const sqC = Math.sign(c) * Math.pow(Math.abs(c), 1 - wideFactor * 0.18);
      const sqS = Math.sign(s) * Math.pow(Math.abs(s), 1 - wideFactor * 0.14);

      const wob = 1 + Math.sin(a * 2 + ph1) * 0.065 + Math.cos(a * 3 + ph2) * 0.032;
      const dr = (t - 0.45) * spiralOut;
      const lx = sqC * (rx * wob + dr) + loopShiftX * (t - 0.5);
      const ly = sqS * (ry * wob + dr * 0.72) + loopShiftY * (t - 0.5);

      const x = cx + lx * cosT - ly * sinT + (rng() * 0.55 - 0.27);
      const y = cy + lx * sinT + ly * cosT + (rng() * 0.55 - 0.27);
      const p = t > 0.84 ? 0.64 * (1 - (t - 0.84) / 0.16 * 0.68) : (0.5 + Math.sin(t * Math.PI) * 0.24);
      pts.push([x, y, Math.max(0.18, Math.min(0.88, p))]);
    }

    const baseSize = inst === 'pencil' ? Math.max(2.0, fs * 0.116) : Math.max(1.7, fs * 0.098);
    paintFreehand(ctx, pts, fill, {
      size: baseSize,
      thinning: 0.54,
      smoothing: 0.52,
      streamline: 0.36,
      taperStart: 4,
      taperEnd: 18,
      alpha: inst === 'pencil' ? 0.9 : 0.92
    });

    el.appendChild(canvas);
  }

  registerInlineMark('.mark-circle', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-circle__text';
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderCircleCanvas(el, txt, raw, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #07 CAIXA RABISCADA À MÃO (.mark-box)
     4 traços independentes (topo, direita, base, esquerda) com cruzamento real
     de 2–4px nas quinas (estilo esboço de ficha/arquitetura) + opção --sketch!
     ========================================================================== */
  function renderBoxCanvas(el, textSpan, text, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-box__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(textSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const baselineY = measureCssBaseline(el);
    const prof = extractTextProfile(text, fontStr, fs);

    const domW = Math.max(16, textSpan.getBoundingClientRect().width || prof.rawW);
    const elW = el.getBoundingClientRect().width || domW;
    const inkTopRel = Math.min(prof.minRelY, -fs * 0.62);
    const inkBotRel = Math.max(prof.maxRelY, fs * 0.14);
    const inkH = inkBotRel - inkTopRel;
    const inkCenterRelY = (inkTopRel + inkBotRel) * 0.5;

    const isSketch = el.classList.contains('mark-box--sketch');
    const inst = detectInstrument(el, 'pencil');
    const rng = makeRng(seed);

    const boxPadX = Math.max(6, Math.round(fs * 0.34));
    const boxPadY = Math.max(4, Math.round(fs * 0.24));
    const outerPad = 8;

    const boxW = Math.ceil(domW + boxPadX * 2);
    const boxH = Math.ceil(inkH + boxPadY * 2);
    const W = boxW + outerPad * 2;
    const H = boxH + outerPad * 2;

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-box__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = Math.round((elW - W) * 0.5) + 'px';
    canvas.style.top = Math.round(baselineY + inkCenterRelY - H * 0.5) + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const fill = getInkFill(ctx, inst);

    const xL = outerPad;
    const xR = outerPad + boxW;
    const yT = outerPad;
    const yB = outerPad + boxH;

    // 4 cantos com desalinhamento orgânico natural de traço livre
    const cTL = [xL + (rng() * 2.8 - 1.4), yT + (rng() * 2.4 - 1.2)];
    const cTR = [xR + (rng() * 2.8 - 1.4), yT + (rng() * 2.4 - 1.2)];
    const cBR = [xR + (rng() * 2.8 - 1.4), yB + (rng() * 2.4 - 1.2)];
    const cBL = [xL + (rng() * 2.8 - 1.4), yB + (rng() * 2.4 - 1.2)];

    function drawSide(p0, p1, overshoot0, overshoot1, size, alpha) {
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      const sx = p0[0] - ux * overshoot0;
      const sy = p0[1] - uy * overshoot0;
      const ex = p1[0] + ux * overshoot1;
      const ey = p1[1] + uy * overshoot1;

      const bow = (rng() * 2.4 - 1.2);
      const segs = Math.max(7, Math.round(len / 9));
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const b = Math.sin(t * Math.PI) * bow;
        const x = sx + (ex - sx) * t + nx * b + (rng() * 0.45 - 0.22);
        const y = sy + (ey - sy) * t + ny * b + (rng() * 0.45 - 0.22);
        const p = 0.68 - t * 0.22 + Math.sin(t * Math.PI) * 0.12;
        pts.push([x, y, Math.max(0.2, Math.min(0.88, p))]);
      }

      paintFreehand(ctx, pts, fill, {
        size,
        thinning: 0.48,
        smoothing: 0.48,
        streamline: 0.32,
        taperStart: 3,
        taperEnd: 8,
        alpha
      });
    }

    const baseSize = inst === 'pencil' ? Math.max(2.0, fs * 0.118) : Math.max(1.65, fs * 0.098);
    const alphaMain = inst === 'pencil' ? 0.9 : 0.92;

    drawSide(cTL, cTR, 2.4 + rng() * 2.2, 2.8 + rng() * 2.8, baseSize, alphaMain);
    drawSide(cTR, cBR, 2.0 + rng() * 2.0, 2.4 + rng() * 2.6, baseSize * 0.96, alphaMain);
    drawSide(cBL, cBR, 2.6 + rng() * 2.4, 2.8 + rng() * 2.6, baseSize * 1.02, alphaMain);
    drawSide(cTL, cBL, 2.2 + rng() * 2.2, 2.4 + rng() * 2.4, baseSize * 0.95, alphaMain);

    if (isSketch) {
      const off = () => rng() * 4.2 - 2.1;
      drawSide([cTL[0] + off(), cTL[1] + off()], [cTR[0] + off(), cTR[1] + off()], 1.8, 3.6, baseSize * 0.82, alphaMain * 0.62);
      drawSide([cBL[0] + off(), cBL[1] + off()], [cBR[0] + off(), cBR[1] + off()], 3.2, 2.0, baseSize * 0.84, alphaMain * 0.66);
      drawSide([cTR[0] + off(), cTR[1] + off()], [cBR[0] + off(), cBR[1] + off()], 1.6, 2.8, baseSize * 0.78, alphaMain * 0.56);
    }

    el.appendChild(canvas);
  }

  registerInlineMark('.mark-box', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-box__text';
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderBoxCanvas(el, txt, raw, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });
})(typeof window !== 'undefined' ? window : globalThis);
