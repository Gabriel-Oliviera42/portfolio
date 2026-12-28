/* Componente extensível: InlineMarks — Página 1 · Memória & Correção (#01, #02, #03)
 *
 * - #01 .mark-erased   : Palimpsesto real com erosão SVG + grão seco de borracha + tooltip histórico
 * - #02 .mark-strike / .mark-fix : Rabisco fechado SOMENTE de Lápis 2B em canvas 2x DPR com ponta
 *                                  fina/média real (PerfectFreehand + dente do papel), cobrindo 100%
 *                                  da caixa da palavra em múltiplas passadas diagonais apertadas
 * - #03 .mark-whiteout : Corretivo líquido ("Errorex") pintado por feixe de cerdas em canvas 2x DPR,
 *                        moldado ao perfil real das letras tampadas embaixo (`data-under`), plano,
 *                        fosco, sem contorno desenhado e 100% único para cada palavra!
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const registry = [];

  function hashText(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    let s = (seed || 1) >>> 0;
    return function next() {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function getPerfectFreehand() {
    if (global.PerfectFreehand && typeof global.PerfectFreehand.getStroke === 'function') {
      return global.PerfectFreehand.getStroke;
    }
    if (typeof global.getStroke === 'function') return global.getStroke;
    return null;
  }

  function createSvg(className, viewBox, preserveAspectRatio) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', viewBox);
    if (preserveAspectRatio) svg.setAttribute('preserveAspectRatio', preserveAspectRatio);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }

  function updateTooltipAlignment(el, scope) {
    const sheet = (scope && scope.closest ? scope.closest('.paper-sheet') : null) || el.closest('.paper-sheet');
    if (!sheet) return;
    const sRect = sheet.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (!sRect.width) return;
    const needsRight = (eRect.left + 260 > sRect.right - 12) || ((eRect.left - sRect.left) / sRect.width > 0.46);
    el.classList.toggle('is-tip-right', needsRight);
  }

  function scheduleMeasurement(fn) {
    requestAnimationFrame(fn);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(fn));
    }
  }

  function registerInlineMark(selector, hydrateFn) {
    if (!selector || typeof hydrateFn !== 'function') return;
    registry.push({ selector, hydrateFn });
  }

  /* ==========================================================================
     TEXTURAS PROCEDURAIS COMPARTILHADAS DE CANVAS (cacheadas uma única vez)
     ========================================================================== */
  let cachedGraphiteTile = null;
  let cachedChalkTile = null;

  // Textura procedural de grafite 2B no dente do papel (igual ao pencil-canvas.js aprovado)
  function getGraphiteTile() {
    if (cachedGraphiteTile) return cachedGraphiteTile;
    const size = 64;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const rng = makeRng(1337);

    const tooth = new Float32Array(16 * 16);
    for (let i = 0; i < tooth.length; i++) tooth[i] = rng();

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fine = rng();
        const paperPeak = tooth[Math.floor(y / 4) * 16 + Math.floor(x / 4)];
        const grain = fine * 0.64 + paperPeak * 0.36;
        const idx = (y * size + x) * 4;
        // Grafite 2B autêntico (cinza-chumbo quente com poros de papel visíveis)
        const tone = 38 + Math.floor(grain * 42);
        data[idx] = tone;
        data[idx + 1] = tone - 1;
        data[idx + 2] = tone - 3;
        data[idx + 3] = grain < 0.14 ? 72 : grain < 0.32 ? 175 : grain < 0.72 ? 232 : 250;
      }
    }
    ctx.putImageData(img, 0, 0);
    cachedGraphiteTile = tile;
    return tile;
  }

  // Micro-textura fosca seca de corretivo líquido (giz/titânio plano, zero brilho plástico)
  function getChalkTile() {
    if (cachedChalkTile) return cachedChalkTile;
    const size = 96;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const rng = makeRng(7331);

    const rowShift = new Float32Array(size);
    for (let y = 0; y < size; y++) rowShift[y] = (rng() - 0.5) * 5.0;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = (rng() - 0.5) * 8.5 + rowShift[y];
        const idx = (y * size + x) * 4;
        data[idx]     = Math.max(226, Math.min(252, Math.round(244 + n)));
        data[idx + 1] = Math.max(222, Math.min(250, Math.round(240 + n * 0.96)));
        data[idx + 2] = Math.max(210, Math.min(242, Math.round(230 + n * 0.9)));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cachedChalkTile = tile;
    return tile;
  }

  /* ==========================================================================
     RASTERIZADOR DE PERFIL REAL DAS LETRAS (lê os pixels exatos da palavra)
     ========================================================================== */
  function measureCssBaseline(hostEl) {
    let probe = hostEl.querySelector(':scope > .mark-baseline-probe');
    if (!probe) {
      probe = document.createElement('span');
      probe.className = 'mark-baseline-probe';
      probe.setAttribute('aria-hidden', 'true');
      probe.setAttribute('data-no-hand', '');
      hostEl.appendChild(probe);
    }
    const hRect = hostEl.getBoundingClientRect();
    const pRect = probe.getBoundingClientRect();
    return pRect.bottom - hRect.top;
  }

  function extractTextProfile(text, fontStr, fs) {
    const scratch = document.createElement('canvas');
    const sctx = scratch.getContext('2d', { willReadFrequently: true });
    sctx.font = fontStr;
    const rawW = Math.max(12, Math.ceil(sctx.measureText(text).width));
    const padX = 12;
    const baseY = Math.round(fs * 1.45);
    const W = rawW + padX * 2;
    const H = Math.round(fs * 2.25);
    scratch.width = W;
    scratch.height = H;

    sctx.font = fontStr;
    sctx.textBaseline = 'alphabetic';
    sctx.fillStyle = '#000000';
    sctx.fillText(text, padX, baseY);

    const img = sctx.getImageData(0, 0, W, H).data;
    const colTop = new Float32Array(rawW);
    const colBot = new Float32Array(rawW);
    const colHas = new Uint8Array(rawW);

    let minX = rawW;
    let maxX = 0;
    let minY = H;
    let maxY = 0;

    for (let x = 0; x < rawW; x++) {
      const sx = x + padX;
      let top = H;
      let bot = -1;
      for (let y = 0; y < H; y++) {
        if (img[(y * W + sx) * 4 + 3] > 28) {
          if (y < top) top = y;
          if (y > bot) bot = y;
        }
      }
      if (bot >= top) {
        colHas[x] = 1;
        colTop[x] = top - baseY;
        colBot[x] = bot - baseY;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (top < minY) minY = top;
        if (bot > maxY) maxY = bot;
      }
    }

    if (maxX <= minX) {
      return {
        rawW,
        minX: 0,
        maxX: rawW,
        minRelY: -fs * 0.72,
        maxRelY: fs * 0.2,
        colTop,
        colBot,
        colHas,
        scratch,
        padX,
        baseY
      };
    }

    return {
      rawW,
      minX,
      maxX,
      minRelY: minY - baseY,
      maxRelY: maxY - baseY,
      colTop,
      colBot,
      colHas,
      scratch,
      padX,
      baseY
    };
  }

  function drawFreehandPath(ctx, outline) {
    if (!outline || outline.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1]);
    for (let i = 1; i < outline.length - 1; i++) {
      const p0 = outline[i];
      const p1 = outline[i + 1];
      ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
    }
    const last = outline[outline.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.closePath();
  }

  /* ==========================================================================
     #01 PALIMPSESTO REAL (.mark-erased)
     ========================================================================== */
  function buildRubSvg(rng, wearLevel) {
    const svg = createSvg('mark-erased__rub', '0 0 200 56', 'none');
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('filter', 'url(#palimpsest-rub)');

    const intensity = wearLevel === 'heavy' ? 1.15 : wearLevel === 'light' ? 0.6 : 0.9;
    const tilt = (-3.5 - rng() * 3.5).toFixed(1);

    const cloud = document.createElementNS(SVG_NS, 'path');
    cloud.setAttribute(
      'd',
      `M 14 ${(22 + rng() * 4).toFixed(1)} C 54 ${(12 + rng() * 4).toFixed(1)}, 144 ${(11 + rng() * 5).toFixed(1)}, 184 ${(20 + rng() * 4).toFixed(1)} ` +
      `C 194 ${(28 + rng() * 3).toFixed(1)}, 184 ${(38 + rng() * 3).toFixed(1)}, 162 ${(40 + rng() * 3).toFixed(1)} ` +
      `C 118 ${(43 + rng() * 3).toFixed(1)}, 42 ${(42 + rng() * 3).toFixed(1)}, 14 ${(35 + rng() * 3).toFixed(1)} ` +
      `C 6 ${(30 + rng() * 2).toFixed(1)}, 7 ${(25 + rng() * 2).toFixed(1)}, 14 ${(22 + rng() * 4).toFixed(1)} Z`
    );
    cloud.setAttribute('fill', '#4a4236');
    cloud.setAttribute('fill-opacity', (0.085 * intensity).toFixed(3));
    cloud.setAttribute('transform', `rotate(${tilt} 100 28)`);
    g.appendChild(cloud);

    const abrade = document.createElementNS(SVG_NS, 'ellipse');
    abrade.setAttribute('cx', (100 + (rng() * 12 - 6)).toFixed(1));
    abrade.setAttribute('cy', (28 + (rng() * 4 - 2)).toFixed(1));
    abrade.setAttribute('rx', '68');
    abrade.setAttribute('ry', '12.5');
    abrade.setAttribute('fill', '#fbf3df');
    abrade.setAttribute('fill-opacity', (0.35 * intensity).toFixed(3));
    abrade.setAttribute('transform', `rotate(${tilt} 100 28)`);
    g.appendChild(abrade);

    svg.appendChild(g);
    return svg;
  }

  registerInlineMark('.mark-erased', (el, ctx) => {
    const currentText = el.textContent.trim();
    const rawOld = (el.dataset.old || '').trim();
    const olds = rawOld ? rawOld.split('|').map(s => s.trim()).filter(Boolean) : [];
    const rng = makeRng(ctx.seed);

    const count = olds.length;
    const wearLevel = el.dataset.wear || (count >= 3 ? 'heavy' : count === 1 ? 'light' : 'medium');

    el.textContent = '';
    el.appendChild(buildRubSvg(rng, wearLevel));

    olds.forEach((oldVal, idx) => {
      const ghost = document.createElement('span');
      const isLatest = idx === count - 1;
      ghost.className = 'mark-erased__ghost' + (isLatest ? '' : ' mark-erased__ghost--older');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.setAttribute('data-no-hand', '');
      ghost.textContent = oldVal;

      const recency = count === 1 ? 1 : idx / (count - 1);
      const op = (0.28 + recency * 0.24).toFixed(2);
      const dir = idx % 2 === 0 ? -1 : 1;
      const gx = (dir * (2.4 + rng() * 3.2)).toFixed(1);
      const gy = ((idx % 2 === 0 ? -1 : 1) * (1.6 + rng() * 2.0)).toFixed(1);
      const grot = (dir * (1.1 + rng() * 1.8)).toFixed(1);

      ghost.style.setProperty('--ghost-op', op);
      ghost.style.setProperty('--ghost-x', gx + 'px');
      ghost.style.setProperty('--ghost-y', gy + 'px');
      ghost.style.setProperty('--ghost-rot', grot + 'deg');
      el.appendChild(ghost);
    });

    const cur = document.createElement('span');
    cur.className = 'mark-erased__current';
    cur.textContent = currentText;
    el.appendChild(cur);

    if (olds.length > 0) {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', `${currentText} (anteriormente: ${olds.join(', ')})`);

      const tip = document.createElement('span');
      tip.className = 'mark-tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.setAttribute('data-no-hand', '');
      tip.textContent = 'Histórico: ' + olds.join(' → ') + ' → ' + currentText;
      el.appendChild(tip);

      const align = () => updateTooltipAlignment(el, ctx.scope);
      requestAnimationFrame(align);
      el.addEventListener('mouseenter', align);
      el.addEventListener('focus', align);
    }
  });

  /* ==========================================================================
     #02 RABISCO FECHADO DE LÁPIS 2B EM CANVAS 2x DPR (.mark-strike & .mark-fix)
     Ponta real de lápis 2B (fina/média, SEM bolotas de giz de cera e SEM faixas
     horizontais artificiais): 3 passadas diagonais super apertadas (↗ ↙ ↗ ↙)
     + sombreado diagonal interno que COBRE 100% da palavra com pontas de lápis
     escapando organicamente nas bordas!
     ========================================================================== */
  function renderPencilScribbleCanvas(hostEl, textSpan, text, seed) {
    if (hostEl.offsetParent === null) return;
    const oldCanvas = hostEl.querySelector(':scope > .mark-strike__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(textSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const baselineY = measureCssBaseline(hostEl);
    const profile = extractTextProfile(text, fontStr, fs);

    const domW = Math.max(16, textSpan.getBoundingClientRect().width || profile.rawW);
    const padL = Math.max(9, Math.round(fs * 0.46));
    const padR = Math.max(11, Math.round(fs * 0.56));
    const padT = Math.max(7, Math.round(fs * 0.36));
    const padB = Math.max(7, Math.round(fs * 0.34));

    const inkTopRel = Math.min(profile.minRelY, -fs * 0.62);
    const inkBotRel = Math.max(profile.maxRelY, fs * 0.14);
    const inkH = inkBotRel - inkTopRel;

    const W = Math.ceil(domW + padL + padR);
    const H = Math.ceil(inkH + padT + padB);

    const canvasLeft = -padL;
    const canvasTop = Math.round(baselineY + inkTopRel - padT);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-strike__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = canvasLeft + 'px';
    canvas.style.top = canvasTop + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const rng = makeRng(seed);
    const pattern = ctx.createPattern(getGraphiteTile(), 'repeat');
    const getStroke = getPerfectFreehand();

    const x0 = padL - 2;
    const x1 = padL + domW + 2;
    const yTop = padT;
    const yBot = padT + inkH;
    const span = Math.max(12, x1 - x0);

    function strokeGraphite(pts, size, alpha, thinning) {
      ctx.save();
      ctx.fillStyle = pattern;
      ctx.globalAlpha = alpha;
      if (getStroke) {
        const outline = getStroke(pts, {
          size,
          thinning: thinning == null ? 0.54 : thinning,
          smoothing: 0.44,
          streamline: 0.24,
          simulatePressure: false,
          start: { taper: 5, cap: true },
          end: { taper: 12, cap: true }
        });
        drawFreehandPath(ctx, outline);
        ctx.fill();
      } else {
        ctx.strokeStyle = pattern;
        ctx.lineWidth = size * 0.7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.stroke();
      }
      ctx.restore();
    }

    function sampleSegment(pts, ax, ay, bx, by, bowX, bowY, p0, p1, steps) {
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const arc = Math.sin(t * Math.PI);
        pts.push([
          ax + (bx - ax) * t + bowX * arc + (rng() * 0.7 - 0.35),
          ay + (by - ay) * t + bowY * arc + (rng() * 0.7 - 0.35),
          Math.max(0.18, Math.min(0.96, p0 + (p1 - p0) * t + (rng() * 0.08 - 0.04)))
        ]);
      }
    }

    // Constrói uma passada diagonal completa (↗ ↙ ↗ ↙) com pontas naturais de lápis escapando
    function makeDiagonalPass(opts) {
      const { reverse, stride, slantMul, yTight, overshootChance, pBase } = opts;
      const slant = inkH * slantMul;
      const loops = Math.max(6, Math.round(span / stride));
      const pts = [];
      const phase = rng() * Math.PI * 2;

      const xFrom = reverse ? x1 + 1 : x0 - 1;
      const xTo = reverse ? x0 - 1 : x1 + 1;

      let cx = xFrom + (reverse ? slant * 0.18 : -slant * 0.24);
      let cy = yBot - inkH * yTight + (rng() * 3 - 1.5);
      pts.push([cx, cy, pBase * 0.65]);

      for (let i = 0; i < loops; i++) {
        const prog = (i + 0.5) / loops;
        const nextProg = (i + 1) / loops;
        const wave = Math.sin(prog * Math.PI * 2.7 + phase) * 2.0;
        const stepX = xFrom + (xTo - xFrom) * prog + (rng() * stride * 0.45 - stride * 0.225);
        const nextX = xFrom + (xTo - xFrom) * nextProg;

        const localSlant = slant * (0.86 + rng() * 0.3);
        const topOver = rng() < overshootChance ? -(2.2 + rng() * 3.0) : (rng() * 2.2 - 1.1);
        const botOver = rng() < overshootChance ? (2.0 + rng() * 2.8) : (rng() * 2.2 - 1.1);

        // Sobe na diagonal (↗)
        const topX = Math.max(1.5, Math.min(W - 1.5, stepX + localSlant * 0.58));
        const topY = Math.max(1.2, yTop + inkH * yTight + wave + topOver);
        sampleSegment(pts, cx, cy, topX, topY, -0.9, -0.3, pBase * 0.72, pBase * 0.92, 4);

        // Desce na diagonal (↙) voltando um pouco no X para entrelaçar e fechar 100%!
        const botX = Math.max(1.5, Math.min(W - 1.5, nextX - localSlant * 0.36 + (rng() * 1.4 - 0.7)));
        const botY = Math.min(H - 1.2, yBot - inkH * yTight + wave * 0.7 + botOver);
        sampleSegment(pts, topX, topY, botX, botY, 0.9, 0.3, pBase * 0.88, pBase, 4);

        cx = botX;
        cy = botY;
      }

      // Rabicho rápido de saída do lápis (só na ida pra direita; na volta encerra rente sem furar a palavra anterior!)
      if (!reverse) {
        const tailX = Math.max(1.2, Math.min(W - 1.2, cx + slant * 0.44));
        const tailY = Math.max(1.5, yTop + inkH * (0.14 + rng() * 0.24));
        sampleSegment(pts, cx, cy, tailX, tailY, -0.5, -0.2, pBase * 0.72, 0.16, 4);
      } else {
        const endX = Math.max(x0 - 2, cx - slant * 0.14);
        const endY = Math.min(H - 1.5, yBot - inkH * (0.18 + rng() * 0.2));
        sampleSegment(pts, cx, cy, endX, endY, 0.4, 0.2, pBase * 0.68, 0.16, 3);
      }
      return pts;
    }

    // 1. Sombreado diagonal super denso no miolo (traços finos paralelos bem juntinhos,
    //    SEM retângulo sólido nem borda de giz de cera — é lápis puro fechando tudo!)
    const coreStride = Math.max(1.9, fs * 0.105);
    const coreLead = Math.max(2.1, fs * 0.125);
    const passCore = makeDiagonalPass({
      reverse: false,
      stride: coreStride,
      slantMul: 0.44 + rng() * 0.08,
      yTight: 0.04,
      overshootChance: 0.08,
      pBase: 0.86
    });
    strokeGraphite(passCore, coreLead, 0.84, 0.44);

    // 2. Passada 1 firme ida (esquerda -> direita): pontas diagonais visíveis nas bordas!
    const leadMain = Math.max(2.0, fs * 0.12);
    const pass1 = makeDiagonalPass({
      reverse: false,
      stride: Math.max(2.5, fs * 0.145),
      slantMul: 0.5 + rng() * 0.1,
      yTight: -0.02,
      overshootChance: 0.34,
      pBase: 0.92
    });
    strokeGraphite(pass1, leadMain, 0.88, 0.56);

    // 3. Passada 2 volta (direita -> esquerda): inclinação ligeiramente diferente fechando qualquer micro-vão!
    const pass2 = makeDiagonalPass({
      reverse: true,
      stride: Math.max(2.6, fs * 0.15),
      slantMul: 0.38 + rng() * 0.1,
      yTight: 0.02,
      overshootChance: 0.26,
      pBase: 0.88
    });
    strokeGraphite(pass2, leadMain * 0.96, 0.84, 0.56);

    hostEl.appendChild(canvas);
  }

  registerInlineMark('.mark-strike', (el, ctx) => {
    const raw = el.textContent.trim();
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-strike__txt';
    txt.setAttribute('data-no-hand', '');
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderPencilScribbleCanvas(el, txt, raw, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  registerInlineMark('.mark-fix', (el, ctx) => {
    const newText = el.textContent.trim();
    const wrongText = (el.dataset.wrong || '').trim();

    el.textContent = '';

    if (wrongText) {
      const wrong = document.createElement('span');
      wrong.className = 'mark-fix__wrong';

      const wtxt = document.createElement('span');
      wtxt.className = 'mark-fix__wrong-txt';
      wtxt.setAttribute('data-no-hand', '');
      wtxt.textContent = wrongText;
      wrong.appendChild(wtxt);
      el.appendChild(wrong);

      const draw = () => renderPencilScribbleCanvas(wrong, wtxt, wrongText, ctx.seed ^ 0x51a9);
      scheduleMeasurement(draw);
      ctx.onResize(draw);
    }

    const ins = document.createElement('span');
    ins.className = 'mark-fix__ins';
    ins.textContent = newText;
    el.appendChild(ins);

    if (wrongText) {
      el.setAttribute('aria-label', `${newText} (corrigido de: ${wrongText})`);
    }
  });

  /* ==========================================================================
     #03 CORRETIVO LÍQUIDO / "ERROREX" POR FEIXE DE CERDAS EM CANVAS 2x DPR
     ZERO contorno desenhado, ZERO ponta em "3" repetida, ZERO efeito 3D!
     A tinta é literalmente pincelada fio-a-fio seguindo a silhueta REAL das
     letras embaixo (`data-under`): sobe sobre b/d/t/h/í, desce sob g/q/p/y/ç,
     e termina em cerdas desiguais secando plano no papel!
     ========================================================================== */
  function buildLetterMoldedProfile(underProf, curW, fs, rng, isThick) {
    const coverW = Math.max(curW, underProf.rawW);
    const padL = Math.max(8, Math.round(fs * 0.44));
    const padR = Math.max(10, Math.round(fs * 0.56));
    const W = Math.ceil(coverW + padL + padR);
    const underOffX = Math.round((coverW - underProf.rawW) * 0.5) + padL;

    const rawTop = new Float32Array(W);
    const rawBot = new Float32Array(W);
    const hasUnder = new Uint8Array(W);

    const baseTop = -fs * 0.62;
    const baseBot = fs * 0.14;
    const marginTop = fs * (isThick ? 0.27 : 0.21);
    const marginBot = fs * (isThick ? 0.25 : 0.19);

    for (let x = 0; x < W; x++) {
      const ux = x - underOffX;
      if (ux >= 0 && ux < underProf.rawW && underProf.colHas[ux]) {
        hasUnder[x] = 1;
        rawTop[x] = Math.min(underProf.colTop[ux] - marginTop, baseTop - marginTop * 0.45);
        rawBot[x] = Math.max(underProf.colBot[ux] + marginBot, baseBot + marginBot * 0.4);
      } else {
        rawTop[x] = baseTop - marginTop * 0.6;
        rawBot[x] = baseBot + marginBot * 0.55;
      }
    }

    // Dilatação do tamanho físico do pincelzinho (~4mm) mantendo picos de b/d/t e vales de g/q/p/y
    const dilR = Math.max(4, Math.round(fs * 0.22));
    const dilTop = new Float32Array(W);
    const dilBot = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      let bestT = rawTop[x];
      let bestB = rawBot[x];
      const a = Math.max(0, x - dilR);
      const b = Math.min(W - 1, x + dilR);
      for (let k = a; k <= b; k++) {
        if (hasUnder[k]) {
          if (rawTop[k] < bestT) bestT = rawTop[k];
          if (rawBot[k] > bestB) bestB = rawBot[k];
        }
      }
      dilTop[x] = bestT;
      dilBot[x] = bestB;
    }

    // Suavização líquida natural + leve inclinação manual da pincelada
    const smR = Math.max(4, Math.round(fs * 0.26));
    const topArr = new Float32Array(W);
    const botArr = new Float32Array(W);
    const slope = (rng() * 2.2 - 1.1) * (fs * 0.06);
    const phT = rng() * Math.PI * 2;
    const phB = rng() * Math.PI * 2;

    for (let x = 0; x < W; x++) {
      let sT = 0;
      let sB = 0;
      let wSum = 0;
      const a = Math.max(0, x - smR);
      const b = Math.min(W - 1, x + smR);
      for (let k = a; k <= b; k++) {
        const d = (k - x) / (smR + 0.5);
        const w = Math.exp(-d * d * 2.4);
        sT += dilTop[k] * w;
        sB += dilBot[k] * w;
        wSum += w;
      }
      const p = x / Math.max(1, W - 1);
      const drift = (p - 0.5) * slope;
      topArr[x] = sT / wSum + drift + Math.sin(p * Math.PI * 3.3 + phT) * (fs * 0.04);
      botArr[x] = sB / wSum + drift + Math.sin(p * Math.PI * 2.8 + phB) * (fs * 0.04);
    }

    return { W, padL, padR, underOffX, topArr, botArr };
  }

  // Gera a máscara orgânica de pincelada real via dezenas de cerdas horizontais acompanhando o perfil das letras!
  function buildBristleMaskCanvas(W, H, baseY, env, rng, xShift, yShift) {
    const mask = document.createElement('canvas');
    mask.width = W;
    mask.height = H;
    const mctx = mask.getContext('2d');

    const xBodyStart = Math.max(4, env.padL * 0.42 + xShift);
    const xBodyEnd = Math.min(W - 5, W - env.padR * 0.58 + xShift);
    const bodySpan = Math.max(10, xBodyEnd - xBodyStart);

    // 1. Pinta cada segmento horizontal de cerda somente nas colunas cobertas pelo perfil das letras!
    //    Nas pontas esquerda e direita, cada cerda começa/termina num X orgânico diferente (cerdas reais!).
    const stepY = 1.05;
    for (let y = 3; y < H - 3; y += stepY) {
      const relY = y - baseY - yShift;
      // Encontra intervalos [segA, segB] onde relY está dentro de [topArr[x], botArr[x]]
      let inSeg = false;
      let segA = 0;

      // Variação natural de cada cerda nas pontas (pouso suave à esquerda, arrasto seco irregular à direita)
      const leftJitter = (rng() * 4.5 - 2.2) + Math.sin(y * 0.35 + rng()) * 1.4;
      const rightDrag = (rng() * 7.5 - 2.5) + (rng() < 0.25 ? 3.5 : 0);

      for (let x = Math.floor(xBodyStart); x <= Math.ceil(xBodyEnd) + 1; x++) {
        const xi = Math.max(0, Math.min(W - 1, x));
        const inside = (x <= xBodyEnd) && (relY >= env.topArr[xi]) && (relY <= env.botArr[xi]);
        if (inside && !inSeg) {
          segA = x;
          inSeg = true;
        } else if (!inside && inSeg) {
          const segB = x - 1;
          if (segB - segA >= 3) {
            const isLeftEdge = segA <= xBodyStart + 3;
            const isRightEdge = segB >= xBodyEnd - 3;
            const sx = Math.max(1.5, segA + (isLeftEdge ? leftJitter : (rng() * 2 - 1)));
            const ex = Math.min(W - 1.5, segB + (isRightEdge ? rightDrag : (rng() * 2 - 1)));

            // Miolo 100% opaco; pontinha seca da cerda à direita levemente quebrada
            mctx.strokeStyle = '#ffffff';
            mctx.lineCap = 'round';
            mctx.lineWidth = 1.65 + rng() * 0.85;
            mctx.globalAlpha = 0.96;
            mctx.beginPath();
            mctx.moveTo(sx, y + (rng() * 0.5 - 0.25));
            const midX = (sx + ex) * 0.5;
            mctx.quadraticCurveTo(midX, y + (rng() * 0.9 - 0.45), ex, y + (rng() * 0.6 - 0.3));
            mctx.stroke();

            // Micro-fiapo de cerda seca escapando bem no fim direito (em ~30% das linhas)
            if (isRightEdge && rng() < 0.32 && ex + 4 < W) {
              mctx.lineWidth = 0.8 + rng() * 0.6;
              mctx.globalAlpha = 0.42 + rng() * 0.32;
              mctx.beginPath();
              mctx.moveTo(ex - 1, y);
              mctx.lineTo(Math.min(W - 1, ex + 2 + rng() * 4.5), y + (rng() * 0.8 - 0.4));
              mctx.stroke();
            }
          }
          inSeg = false;
        }
      }
    }

    // 2. Micro-toques extras orgânicos de ponta de pincel nos picos (b/d/t/g/q) para ar 100% pintado à mão
    const dabs = Math.max(2, Math.round(bodySpan / 36));
    for (let d = 0; d < dabs; d++) {
      const dx = Math.round(xBodyStart + (d + 0.3 + rng() * 0.4) * (bodySpan / dabs));
      const xi = Math.max(0, Math.min(W - 1, dx));
      const useTop = rng() > 0.45;
      const dy = baseY + yShift + (useTop ? env.topArr[xi] + 2 : env.botArr[xi] - 2);
      mctx.fillStyle = '#ffffff';
      mctx.globalAlpha = 0.85;
      mctx.beginPath();
      mctx.ellipse(dx, dy, 4 + rng() * 4, 2 + rng() * 1.4, (rng() * 0.24 - 0.12), 0, Math.PI * 2);
      mctx.fill();
    }

    return mask;
  }

  function renderWhiteoutCanvas(el, curSpan, text, underText, isThick, seed) {
    if (el.offsetParent === null) return;
    const oldCanvas = el.querySelector(':scope > .mark-whiteout__canvas');
    if (oldCanvas) oldCanvas.remove();

    const cs = getComputedStyle(curSpan);
    const fs = parseFloat(cs.fontSize) || 18;
    const fontStr = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const baselineY = measureCssBaseline(el);

    const curW = Math.max(16, curSpan.getBoundingClientRect().width || fs * 2.5);
    const underSource = underText || text;
    const underProf = extractTextProfile(underSource, fontStr, fs);

    if (underProf.rawW > curW + 4) {
      el.style.minWidth = Math.ceil(underProf.rawW + fs * 0.65) + 'px';
      el.style.textAlign = 'center';
    }

    const rng = makeRng(seed);
    const env = buildLetterMoldedProfile(underProf, curW, fs, rng, isThick);

    let minTop = 0;
    let maxBot = 0;
    for (let x = 0; x < env.W; x++) {
      if (env.topArr[x] < minTop) minTop = env.topArr[x];
      if (env.botArr[x] > maxBot) maxBot = env.botArr[x];
    }

    const extraPad = 6;
    const canvasBaseY = Math.ceil(-minTop + extraPad);
    const H = Math.ceil(canvasBaseY + maxBot + extraPad);
    const W = env.W;

    const elW = el.getBoundingClientRect().width || curW;
    const canvasLeft = Math.round((elW - W) * 0.5);
    const canvasTop = Math.round(baselineY - canvasBaseY);

    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = 'mark-whiteout__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = canvasLeft + 'px';
    canvas.style.top = canvasTop + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Renderiza 1 demão de corretivo fosco usando a máscara real de cerdas (ZERO contorno de nuvem!)
    function renderSingleCoat(xShift, yShift, showUnderGhost, opacity) {
      const mask = buildBristleMaskCanvas(W, H, canvasBaseY, env, rng, xShift, yShift);

      // Camada temporária da pincelada preenchida com giz/titânio fosco + estrias + vulto interno
      const coat = document.createElement('canvas');
      coat.width = Math.round(W * dpr);
      coat.height = Math.round(H * dpr);
      const cctx = coat.getContext('2d');
      cctx.scale(dpr, dpr);

      // 1. Máscara de cerdas reais
      cctx.drawImage(mask, 0, 0);

      // 2. Preenche SOMENTE dentro da máscara com textura fosca de dióxido de titânio
      cctx.globalCompositeOperation = 'source-in';
      cctx.fillStyle = cctx.createPattern(getChalkTile(), 'repeat');
      cctx.fillRect(0, 0, W, H);

      // 3. Mantém recorte dentro da tinta para estrias sutis e rastro real da palavra antiga
      cctx.globalCompositeOperation = 'source-atop';

      // Rastro ultradiscreto das letras REAIS tampadas por baixo (aparece de leve em 1 demão!)
      if (showUnderGhost && underText) {
        cctx.save();
        cctx.globalAlpha = isThick ? 0.025 : 0.085;
        cctx.filter = 'blur(0.75px)';
        const drawX = env.underOffX - underProf.padX;
        const drawY = canvasBaseY - underProf.baseY + 0.6;
        cctx.drawImage(underProf.scratch, drawX, drawY);
        cctx.restore();
      }

      // Estrias finas foscas horizontais (variação sutil de espessura de tinta acrílica seca)
      const streaks = isThick ? 14 : 10;
      for (let i = 0; i < streaks; i++) {
        const y = extraPad + ((i + 0.5) / streaks) * (H - extraPad * 2) + (rng() * 1.8 - 0.9);
        const light = i % 2 === 0;
        cctx.strokeStyle = light ? 'rgba(253, 251, 246, 0.42)' : 'rgba(220, 210, 188, 0.24)';
        cctx.lineWidth = light ? (0.9 + rng() * 1.1) : (0.6 + rng() * 0.7);
        cctx.beginPath();
        cctx.moveTo(0, y);
        cctx.quadraticCurveTo(W * 0.5, y + (rng() * 1.8 - 0.9), W, y + (rng() * 1.4 - 0.7));
        cctx.stroke();
      }

      // 4. Micro-sombra direcional quase invisível só pra baixo (+0.6px) mostrando espessura de papel da tinta seca
      ctx.save();
      ctx.globalAlpha = 0.14 * opacity;
      ctx.filter = 'blur(0.45px)';
      // Tinge máscara num tom sépia-papel bem suave para micro-borda inferior
      const sh = document.createElement('canvas');
      sh.width = W;
      sh.height = H;
      const shctx = sh.getContext('2d');
      shctx.drawImage(mask, 0, 0);
      shctx.globalCompositeOperation = 'source-in';
      shctx.fillStyle = '#6f552d';
      shctx.fillRect(0, 0, W, H);
      ctx.drawImage(sh, 0.3, 0.75);
      ctx.restore();

      // 5. Compõe a demão fosca opaca (tampa 100% a linha da pauta por baixo!)
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(coat, 0, 0, W, H);
      ctx.restore();
    }

    // 1ª demão real moldada ao texto de baixo
    renderSingleCoat(0, 0, true, 0.97);

    // 2ª demão em --thick (outra pincelada deslocada por cima, visivelmente repassada!)
    if (isThick) {
      const sx = rng() > 0.5 ? 1.8 : -1.4;
      const sy = rng() > 0.5 ? 1.5 : -1.4;
      renderSingleCoat(sx, sy, false, 0.93);
    }

    el.insertBefore(canvas, curSpan);
  }

  registerInlineMark('.mark-whiteout', (el, ctx) => {
    const text = el.textContent.trim();
    const underText = (el.dataset.under || '').trim();
    const isThick = el.classList.contains('mark-whiteout--thick');

    el.textContent = '';

    const cur = document.createElement('span');
    cur.className = 'mark-whiteout__text';
    cur.textContent = text;
    el.appendChild(cur);

    if (underText) {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', `${text} (corrigido com corretivo sobre: ${underText})`);

      const tip = document.createElement('span');
      tip.className = 'mark-tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.setAttribute('data-no-hand', '');
      tip.textContent = `Antes: ${underText} → ${text}`;
      el.appendChild(tip);

      const align = () => updateTooltipAlignment(el, ctx.scope);
      requestAnimationFrame(align);
      el.addEventListener('mouseenter', align);
      el.addEventListener('focus', align);
    }

    const draw = () => renderWhiteoutCanvas(el, cur, text, underText, isThick, ctx.seed);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     INICIALIZADOR PRINCIPAL (idempotente + refresh ao trocar de marca-página)
     ========================================================================== */
  const scopeResizeMap = new WeakMap();

  function refreshInlineMarks(rootEl) {
    const scope = rootEl || document;
    const list = scopeResizeMap.get(scope);
    if (!list) return;
    requestAnimationFrame(() => {
      list.forEach(fn => {
        try { fn(); } catch (_) {}
      });
    });
  }

  function initInlineMarks(rootEl, opts) {
    const scope = rootEl || document;
    const sfx = opts && opts.sfx ? opts.sfx : null;
    let resizeCallbacks = scopeResizeMap.get(scope);
    if (!resizeCallbacks) {
      resizeCallbacks = [];
      scopeResizeMap.set(scope, resizeCallbacks);
    }

    registry.forEach(({ selector, hydrateFn }) => {
      scope.querySelectorAll(selector).forEach((el, idx) => {
        if (el.dataset.markHydrated === '1') return;
        el.dataset.markHydrated = '1';
        const seed = hashText(
          (el.textContent || '') + '|' +
          (el.dataset.old || '') + '|' +
          (el.dataset.wrong || '') + '|' +
          (el.dataset.under || '') + '|' +
          (el.dataset.note || '') + '|' +
          selector + '|' + idx
        );
        hydrateFn(el, {
          seed,
          idx,
          sfx,
          scope,
          onResize: (fn) => resizeCallbacks.push(fn)
        });
      });
    });

    if (resizeCallbacks.length > 0 && !scope._inlineMarksResizeBound) {
      scope._inlineMarksResizeBound = true;
      let timer = null;
      global.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          resizeCallbacks.forEach(fn => {
            try { fn(); } catch (_) {}
          });
        }, 120);
      });
    }
  }

  global.InlineMarksCore = {
    SVG_NS,
    hashText,
    makeRng,
    getPerfectFreehand,
    createSvg,
    updateTooltipAlignment,
    scheduleMeasurement,
    getGraphiteTile,
    getChalkTile,
    measureCssBaseline,
    extractTextProfile,
    drawFreehandPath
  };

  global.registerInlineMark = registerInlineMark;
  global.initInlineMarks = initInlineMarks;
  global.refreshInlineMarks = refreshInlineMarks;
})(typeof window !== 'undefined' ? window : globalThis);
