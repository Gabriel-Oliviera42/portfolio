/* Componente extensível: InlineMarks — Página 1 · Memória & Correção (#01, #02, #03)
 *
 * - #01 .mark-erased   : Palimpsesto real com erosão SVG + grão seco de borracha + tooltip histórico
 * - #02 .mark-strike / .mark-fix : Rabisco diagonal fechado em px reais 1:1 (perfect-freehand, ZERO stretch)
 *                                  + correção escrita por cima da palavra rabiscada
 * - #03 .mark-whiteout : Corretivo líquido ("Errorex") com recortes fotorrealistas (.webp) cobrindo
 *                        a palavra antiga inteira + a pauta por baixo
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const registry = [];

  // Recortes fotorrealistas (.webp) de corretivo líquido real (~27.6 KB total; embutidos pelo bundle.py)
  const WHITEOUT_ASSETS = {
    short: '../components/inline-marks/assets/whiteout-short.webp',
    med:   '../components/inline-marks/assets/whiteout-med.webp',
    thick: '../components/inline-marks/assets/whiteout-thick.webp',
    long:  '../components/inline-marks/assets/whiteout-long.webp'
  };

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

  function createSvg(className, viewBox, preserveAspectRatio) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', viewBox);
    if (preserveAspectRatio) svg.setAttribute('preserveAspectRatio', preserveAspectRatio);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }

  function outlineToSvgPath(stroke) {
    if (!stroke || stroke.length < 2) return '';
    const d = ['M', stroke[0][0].toFixed(2), stroke[0][1].toFixed(2), 'Q'];
    for (let i = 0; i < stroke.length; i++) {
      const p0 = stroke[i];
      const p1 = stroke[(i + 1) % stroke.length];
      d.push(
        p0[0].toFixed(2),
        p0[1].toFixed(2),
        ((p0[0] + p1[0]) * 0.5).toFixed(2),
        ((p0[1] + p1[1]) * 0.5).toFixed(2)
      );
    }
    d.push('Z');
    return d.join(' ');
  }

  function appendFreehandStroke(svg, points, strokeOpts, fillColor, filterId, opacity) {
    const getStrokeFn = global.getStroke;
    if (typeof getStrokeFn === 'function') {
      const outline = getStrokeFn(points, strokeOpts);
      const d = outlineToSvgPath(outline);
      if (!d) return;
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', fillColor);
      if (opacity != null) path.setAttribute('fill-opacity', String(opacity));
      if (filterId) path.setAttribute('filter', `url(#${filterId})`);
      svg.appendChild(path);
      return;
    }
    const d = points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke', fillColor);
    path.setAttribute('stroke-width', String(strokeOpts.size || 1.8));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    if (opacity != null) path.setAttribute('stroke-opacity', String(opacity));
    svg.appendChild(path);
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

  function registerInlineMark(selector, hydrateFn) {
    if (!selector || typeof hydrateFn !== 'function') return;
    registry.push({ selector, hydrateFn });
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
     #02 RABISCO DIAGONAL FECHADO EM PX REAIS 1:1 (.mark-strike & .mark-fix)
     Simula a biomecânica real do pulso rabiscando na diagonal (↗ ↙ ↗ ↙)
     fechando e tampando a palavra de verdade — sem esticar o viewBox!
     ========================================================================== */
  function buildDiagonalScribblePoints(W, H, padX, padY, glyphH, fs, rng, isPencil, isLight) {
    // 1. Passada principal esquerda -> direita em voltas diagonais inclinadas (~60°-70°)
    //    Com ritmo orgânico de pulso humano (algumas voltas escapam um pouco mais, passos irregulares!)
    const slant = glyphH * (0.46 + rng() * 0.12);
    const baseStride = Math.max(3.8, fs * (isLight ? 0.35 : (isPencil ? 0.245 : 0.215)));
    const xStart = padX * 0.42;
    const xEnd = W - padX * 0.38;
    const span = Math.max(12, xEnd - xStart);
    const loops = Math.max(4, Math.round(span / baseStride));
    const wavePhase = rng() * Math.PI * 2;

    function sampleArc(pts, x0, y0, x1, y1, bowX, bowY, p0, p1, steps) {
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const arc = Math.sin(t * Math.PI);
        const x = x0 + (x1 - x0) * t + bowX * arc + (rng() * 0.9 - 0.45);
        const y = y0 + (y1 - y0) * t + bowY * arc + (rng() * 0.9 - 0.45);
        const p = p0 + (p1 - p0) * t + (rng() * 0.08 - 0.04);
        pts.push([x, y, Math.max(0.16, Math.min(0.95, p))]);
      }
    }

    const pass1 = [];
    // Entrada diagonal vinda levemente de baixo-esquerda
    let curX = Math.max(1.5, xStart - slant * 0.22);
    let curY = padY + glyphH * (0.86 + rng() * 0.16);
    pass1.push([curX, curY, 0.34]);

    let xCursor = xStart;
    for (let i = 0; i < loops; i++) {
      const progress = i / Math.max(1, loops - 1);
      const belly = Math.sin(Math.min(1, progress) * Math.PI);
      const wave = Math.sin(progress * Math.PI * 2.3 + wavePhase) * 0.11;
      const stepScale = 0.72 + rng() * 0.56;
      const stepX = (span / loops) * stepScale;
      const cx = Math.min(xEnd, xCursor + stepX * 0.5);
      xCursor = Math.min(xEnd, xCursor + (span / loops) * (0.82 + rng() * 0.36));

      // Picos desiguais (quebra qualquer aspecto de "cerca" uniforme!)
      const topOvershoot = rng() < 0.28 ? -0.14 : 0;
      const localSlant = slant * (0.85 + rng() * 0.32);
      const topX = Math.min(W - 1.5, cx + localSlant * 0.56);
      const topY = Math.max(
        1.2,
        padY + glyphH * (0.14 - belly * 0.12 + wave + topOvershoot + (rng() * 0.28 - 0.14))
      );
      sampleArc(pass1, curX, curY, topX, topY, -1.4 - rng() * 1.4, -0.7, 0.4, 0.62, 4);

      const botOvershoot = rng() < 0.25 ? 0.12 : 0;
      const botX = Math.max(1.5, xCursor - localSlant * (0.32 + rng() * 0.18));
      const botY = Math.min(
        H - 1.2,
        padY + glyphH * (0.82 + belly * 0.12 + wave * 0.7 + botOvershoot + (rng() * 0.24 - 0.12))
      );
      sampleArc(pass1, topX, topY, botX, botY, 1.4 + rng() * 1.3, 0.5, 0.7, 0.88, 4);

      curX = botX;
      curY = botY;
    }

    // Saída rápida escapando levemente para cima-direita ao levantar o lápis/caneta
    const tailX = Math.min(W - 1, curX + slant * 0.76);
    const tailY = padY + glyphH * (0.1 + rng() * 0.24);
    sampleArc(pass1, curX, curY, tailX, tailY, -1.0, -0.4, 0.56, 0.18, 4);

    if (isLight) {
      return { pass1, pass2: null };
    }

    // 2. Passada de volta fechando o miolo (direita -> esquerda, zigue-zague diagonal apertado)
    const pass2 = [];
    const backLoops = Math.max(3, Math.round(loops * 0.62));
    let bx = tailX - 2;
    let by = tailY + glyphH * 0.2;
    pass2.push([bx, by, 0.5]);

    for (let i = 0; i < backLoops; i++) {
      const t0 = 1 - (i + 0.5) / backLoops;
      const t1 = 1 - (i + 1) / backLoops;
      const cx = xStart + span * t0 + (rng() * 3 - 1.5);
      const nx = xStart + span * t1 + (rng() * 3 - 1.5);

      const downX = Math.max(2, cx - slant * (0.28 + rng() * 0.16));
      const downY = Math.min(H - 1.5, padY + glyphH * (0.7 + rng() * 0.24));
      sampleArc(pass2, bx, by, downX, downY, 1.1, 0.4, 0.72, 0.86, 3);

      const upX = Math.max(2, nx + slant * (0.24 + rng() * 0.16));
      const upY = Math.max(1.5, padY + glyphH * (0.16 + rng() * 0.24));
      sampleArc(pass2, downX, downY, upX, upY, -1.1, -0.4, 0.58, 0.72, 3);

      bx = upX;
      by = upY;
    }

    return { pass1, pass2 };
  }

  function renderRealPixelScribble(hostEl, textSpan, seed, isPencil, isLight) {
    const oldSvg = hostEl.querySelector('.mark-strike__svg');
    if (oldSvg) oldSvg.remove();

    const rect = textSpan.getBoundingClientRect();
    const cs = getComputedStyle(hostEl);
    const fs = parseFloat(cs.fontSize) || 18;
    const textW = Math.max(18, Math.round(rect.width || textSpan.offsetWidth || fs * 3));
    const glyphH = fs * 1.04;
    const padX = Math.max(6, Math.round(fs * 0.36));
    const padY = Math.max(5, Math.round(fs * 0.26));
    const W = Math.round(textW + padX * 2);
    const H = Math.round(glyphH + padY * 2);

    const rng = makeRng(seed);
    const svg = createSvg('mark-strike__svg', `0 0 ${W} ${H}`, 'xMidYMid meet');
    svg.style.width = W + 'px';
    svg.style.height = H + 'px';
    svg.style.left = (-padX) + 'px';
    svg.style.top = '50%';
    svg.style.transform = 'translateY(-48%)';

    const ink = 'var(--strike-ink, #3c3831)';
    const filterId = isPencil ? 'graphite-strike' : null;
    const { pass1, pass2 } = buildDiagonalScribblePoints(W, H, padX, padY, glyphH, fs, rng, isPencil, isLight);

    // Em lápis 2B fechado, leve sombra seca de pó de grafite esfregado no miolo (sutil, sem virar marcão preto!)
    if (isPencil && !isLight) {
      const smudge = document.createElementNS(SVG_NS, 'path');
      const yMid = (H * 0.52).toFixed(1);
      smudge.setAttribute(
        'd',
        `M ${(padX * 0.7).toFixed(1)} ${yMid} Q ${(W * 0.5).toFixed(1)} ${(H * 0.46).toFixed(1)} ${(W - padX * 0.7).toFixed(1)} ${(H * 0.54).toFixed(1)}`
      );
      smudge.setAttribute('stroke', '#433e36');
      smudge.setAttribute('stroke-width', (glyphH * 0.54).toFixed(1));
      smudge.setAttribute('stroke-linecap', 'round');
      smudge.setAttribute('stroke-opacity', '0.18');
      smudge.setAttribute('filter', 'url(#palimpsest-rub)');
      svg.appendChild(smudge);
    }

    // Mina 2B mais fiel (textura de grafite visível entre voltas, não borrão de hidrocor)
    const nibSize = isPencil
      ? Math.max(1.85, fs * 0.115)
      : Math.max(1.5, fs * 0.102);

    appendFreehandStroke(
      svg,
      pass1,
      {
        size: nibSize,
        thinning: isPencil ? 0.56 : 0.46,
        smoothing: 0.44,
        streamline: 0.3,
        simulatePressure: false,
        taperStart: 4,
        taperEnd: 10
      },
      ink,
      filterId,
      isPencil ? 0.86 : 0.88
    );

    if (pass2) {
      appendFreehandStroke(
        svg,
        pass2,
        {
          size: nibSize * 0.9,
          thinning: isPencil ? 0.58 : 0.48,
          smoothing: 0.42,
          streamline: 0.28,
          simulatePressure: false,
          taperStart: 5,
          taperEnd: 12
        },
        ink,
        filterId,
        isPencil ? 0.78 : 0.82
      );
    }

    hostEl.appendChild(svg);
  }

  function buildCaretSvg(rng, isPencil) {
    const svg = createSvg('mark-fix__caret-svg', '0 0 24 24', 'xMidYMid meet');
    const filterId = isPencil ? 'graphite-strike' : null;
    const jx = (rng() * 1.2 - 0.6);
    const pts = [
      [3.8, 19.6, 0.36],
      [7.8, 11.8, 0.6],
      [12.0 + jx, 4.8, 0.78],
      [16.2, 12.0, 0.54],
      [20.2, 19.2, 0.26]
    ];
    appendFreehandStroke(
      svg,
      pts,
      { size: 2.7, thinning: 0.54, smoothing: 0.44, streamline: 0.28, simulatePressure: false, taperStart: 4, taperEnd: 8 },
      'var(--fix-ink, #841e15)',
      filterId,
      0.95
    );
    return svg;
  }

  function scheduleMeasurement(fn) {
    requestAnimationFrame(fn);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(fn));
    }
  }

  registerInlineMark('.mark-strike', (el, ctx) => {
    const raw = el.textContent.trim();
    const isLight = el.classList.contains('mark-strike--light');
    const isPencil = el.classList.contains('mark-strike--pencil') ||
      (!el.classList.contains('mark-strike--red') &&
       !el.classList.contains('mark-strike--bic') &&
       !el.classList.contains('mark-strike--nanquim'));

    el.textContent = '';
    const txt = document.createElement('span');
    txt.className = 'mark-strike__txt';
    txt.setAttribute('data-no-hand', '');
    txt.textContent = raw;
    el.appendChild(txt);

    const draw = () => renderRealPixelScribble(el, txt, ctx.seed, isPencil, isLight);
    scheduleMeasurement(draw);
    ctx.onResize(draw);
  });

  registerInlineMark('.mark-fix', (el, ctx) => {
    const newText = el.textContent.trim();
    const wrongText = (el.dataset.wrong || '').trim();
    const rng = makeRng(ctx.seed);
    const isInline = el.classList.contains('mark-fix--inline');
    const isLight = el.classList.contains('mark-fix--light');
    const isPencil = el.classList.contains('mark-fix--pencil') ||
      (!el.classList.contains('mark-fix--red') && !el.classList.contains('mark-fix--bic'));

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

      const draw = () => renderRealPixelScribble(wrong, wtxt, ctx.seed ^ 0x51a9, isPencil, isLight);
      scheduleMeasurement(draw);
      ctx.onResize(draw);

      if (isInline) {
        el.appendChild(buildCaretSvg(rng, isPencil));
      }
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
     #03 CORRETIVO LÍQUIDO / "ERROREX" (.mark-whiteout)
     Recorte fotorrealista (.webp) cobrindo de verdade a palavra antiga + pauta!
     ========================================================================== */
  function pickWhiteoutAsset(coverW, glyphH, isThick) {
    if (isThick) return WHITEOUT_ASSETS.thick;
    const ratio = coverW / Math.max(12, glyphH);
    if (ratio <= 3.1) return WHITEOUT_ASSETS.short;
    if (ratio <= 5.4) return WHITEOUT_ASSETS.med;
    return WHITEOUT_ASSETS.long;
  }

  function layoutWhiteoutCoat(el, curSpan, underSpan, imgEl, isThick, rngTilt) {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 18;
    const curW = curSpan.getBoundingClientRect().width || curSpan.offsetWidth || fs * 3;
    const underW = underSpan ? (underSpan.getBoundingClientRect().width || underSpan.offsetWidth || 0) : 0;
    const coverW = Math.max(curW, underW);

    if (underW > curW + 4) {
      el.style.minWidth = Math.ceil(underW + fs * 0.9) + 'px';
      el.style.textAlign = 'center';
    }

    const glyphH = fs * 1.08;
    imgEl.src = pickWhiteoutAsset(coverW, glyphH, isThick);

    const padL = Math.max(12, fs * 0.62);
    const padR = Math.max(16, fs * 0.92);
    const coatH = Math.round(glyphH * (isThick ? 2.15 : 1.74));
    // Preserva proporção natural da pincelada em palavras curtas (ex.: "2026") sem esmagar o recorte!
    const minNaturalW = Math.round(coatH * (isThick ? 2.5 : 2.75));
    const coatW = Math.max(Math.round(coverW + padL + padR), minNaturalW);

    imgEl.style.width = coatW + 'px';
    imgEl.style.height = coatH + 'px';
    const shiftX = Math.round((padR - padL) * 0.35);
    imgEl.style.transform = `translate(calc(-50% + ${shiftX}px), -49%) rotate(${rngTilt}deg)`;
  }

  registerInlineMark('.mark-whiteout', (el, ctx) => {
    const text = el.textContent.trim();
    const underText = (el.dataset.under || '').trim();
    const isThick = el.classList.contains('mark-whiteout--thick');
    const rng = makeRng(ctx.seed);
    const rngTilt = (rng() * 2.2 - 1.1).toFixed(2);

    el.textContent = '';

    // 1. Palavra antiga REAL escrita embaixo do corretivo (z-index: 1)
    let under = null;
    if (underText) {
      under = document.createElement('span');
      under.className = 'mark-whiteout__under';
      under.setAttribute('aria-hidden', 'true');
      under.setAttribute('data-no-hand', '');
      under.textContent = underText;
      el.appendChild(under);
    }

    // 2. Pincelada fotorrealista de Errorex líquido pintada POR CIMA (z-index: 2)
    const coat = document.createElement('img');
    coat.className = 'mark-whiteout__coat';
    coat.alt = '';
    coat.setAttribute('aria-hidden', 'true');
    coat.decoding = 'async';
    coat.draggable = false;
    el.appendChild(coat);

    // 3. Texto novo escrito a caneta sobre o corretivo seco (z-index: 3)
    const cur = document.createElement('span');
    cur.className = 'mark-whiteout__text';
    cur.textContent = text;
    el.appendChild(cur);

    // 4. Tooltip discreto revelando o que foi tampado por baixo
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

    const fit = () => layoutWhiteoutCoat(el, cur, under, coat, isThick, rngTilt);
    scheduleMeasurement(fit);
    ctx.onResize(fit);
  });

  /* ==========================================================================
     INICIALIZADOR PRINCIPAL (idempotente + redimensionamento suave)
     ========================================================================== */
  function initInlineMarks(rootEl, opts) {
    const scope = rootEl || document;
    const sfx = opts && opts.sfx ? opts.sfx : null;
    const resizeCallbacks = [];

    registry.forEach(({ selector, hydrateFn }) => {
      scope.querySelectorAll(selector).forEach((el, idx) => {
        if (el.dataset.markHydrated === '1') return;
        el.dataset.markHydrated = '1';
        const seed = hashText(
          (el.textContent || '') + '|' +
          (el.dataset.old || '') + '|' +
          (el.dataset.wrong || '') + '|' +
          (el.dataset.under || '') + '|' +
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
          resizeCallbacks.forEach(fn => fn());
        }, 120);
      });
    }
  }

  global.registerInlineMark = registerInlineMark;
  global.initInlineMarks = initInlineMarks;
})(typeof window !== 'undefined' ? window : globalThis);
