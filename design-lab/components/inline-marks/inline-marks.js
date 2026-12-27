/* Componente extensível: InlineMarks — Página 1 · Memória & Correção (#01, #02, #03)
 *
 * Arquitetura de registro aberto (`window.registerInlineMark`) pronta para receber
 * as próximas páginas (#04+) sem mexer no núcleo.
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

  function registerInlineMark(selector, hydrateFn) {
    if (!selector || typeof hydrateFn !== 'function') return;
    registry.push({ selector, hydrateFn });
  }

  /* ==========================================================================
     #01 PALIMPSESTO REAL (.mark-erased)
     Esfregão seco de borracha (poeira horizontal fibrosa) + fantasmas erodidos + histórico
     ========================================================================== */
  function buildRubSvg(rng, wearLevel) {
    const svg = createSvg('mark-erased__rub', '0 0 200 56', 'none');
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('filter', 'url(#palimpsest-rub)');

    const intensity = wearLevel === 'heavy' ? 1.18 : wearLevel === 'light' ? 0.62 : 0.92;
    const tilt = (-3.5 - rng() * 3.5).toFixed(1);

    // 1. Halo horizontal seco de pó de grafite esfregado na fibra (sutil, sem cara de drop-shadow)
    const cloud = document.createElementNS(SVG_NS, 'path');
    cloud.setAttribute(
      'd',
      `M 14 ${(22 + rng() * 4).toFixed(1)} C 54 ${(12 + rng() * 4).toFixed(1)}, 144 ${(11 + rng() * 5).toFixed(1)}, 184 ${(20 + rng() * 4).toFixed(1)} ` +
      `C 194 ${(28 + rng() * 3).toFixed(1)}, 184 ${(38 + rng() * 3).toFixed(1)}, 162 ${(40 + rng() * 3).toFixed(1)} ` +
      `C 118 ${(43 + rng() * 3).toFixed(1)}, 42 ${(42 + rng() * 3).toFixed(1)}, 14 ${(35 + rng() * 3).toFixed(1)} ` +
      `C 6 ${(30 + rng() * 2).toFixed(1)}, 7 ${(25 + rng() * 2).toFixed(1)}, 14 ${(22 + rng() * 4).toFixed(1)} Z`
    );
    cloud.setAttribute('fill', '#4a4236');
    cloud.setAttribute('fill-opacity', (0.088 * intensity).toFixed(3));
    cloud.setAttribute('transform', `rotate(${tilt} 100 28)`);
    g.appendChild(cloud);

    // 2. Miolo raspado pela borracha (papel fica levemente mais claro e aveludado)
    const abrade = document.createElementNS(SVG_NS, 'ellipse');
    abrade.setAttribute('cx', (100 + (rng() * 12 - 6)).toFixed(1));
    abrade.setAttribute('cy', (28 + (rng() * 4 - 2)).toFixed(1));
    abrade.setAttribute('rx', '68');
    abrade.setAttribute('ry', '12.5');
    abrade.setAttribute('fill', '#fbf3df');
    abrade.setAttribute('fill-opacity', (0.36 * intensity).toFixed(3));
    abrade.setAttribute('transform', `rotate(${tilt} 100 28)`);
    g.appendChild(abrade);

    svg.appendChild(g);
    return svg;
  }

  function updateTooltipAlignment(el, scope) {
    const sheet = (scope && scope.closest ? scope.closest('.paper-sheet') : null) || el.closest('.paper-sheet');
    if (!sheet) return;
    const sRect = sheet.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (!sRect.width) return;
    const relX = (eRect.left - sRect.left) / sRect.width;
    el.classList.toggle('is-tip-right', relX > 0.52);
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
      const op = (0.3 + recency * 0.24).toFixed(2);
      const dir = idx % 2 === 0 ? -1 : 1;
      const gx = (dir * (2.6 + rng() * 3.4)).toFixed(1);
      const gy = ((idx % 2 === 0 ? -1 : 1) * (1.8 + rng() * 2.2)).toFixed(1);
      const grot = (dir * (1.2 + rng() * 2.0)).toFixed(1);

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
      tip.className = 'mark-erased__tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.setAttribute('data-no-hand', '');
      tip.textContent = 'Histórico: ' + olds.join(' → ') + ' → ' + currentText;
      el.appendChild(tip);

      // Alinha à direita quando o campo fica na metade direita da folha (nunca cria overflow!)
      const align = () => updateTooltipAlignment(el, ctx.scope);
      requestAnimationFrame(align);
      el.addEventListener('mouseenter', align);
      el.addEventListener('focus', align);
    }
  });

  /* ==========================================================================
     #02 RASURA REAL COM PERFECT-FREEHAND (.mark-strike & .mark-fix)
     Espessura fina e natural de lápis 2B e caneta esferográfica (nunca marcão grosso!)
     ========================================================================== */
  function buildFreehandStrikeSvg(rng, mode, isPencil) {
    const svg = createSvg('mark-svg-overlay mark-strike__svg', '0 0 200 40', 'none');
    const filterId = isPencil ? 'graphite-strike' : null;
    const ink = 'var(--strike-ink, #34302a)';

    function makeSlashPoints(x0, y0, x1, y1, bow, steps) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = x0 + (x1 - x0) * t;
        const arc = Math.sin(t * Math.PI) * bow;
        const jitter = (rng() * 1.4 - 0.7) * Math.sin(t * Math.PI);
        const y = y0 + (y1 - y0) * t + arc + jitter;
        const pressure = 0.68 - t * 0.42 + Math.sin(t * Math.PI) * 0.12;
        pts.push([x, y, Math.max(0.12, Math.min(0.92, pressure))]);
      }
      return pts;
    }

    if (mode === 'scribble') {
      // Rabisco enérgico de cancelamento à mão: zigue-zague diagonal fluido cruzando a palavra
      const pts = [];
      const passes = [
        [6, 28, 192, 11, -3.4],
        [192, 11, 14, 17, 3.6],
        [14, 17, 194, 24, -4.0],
        [194, 24, 9, 30, 3.0],
        [9, 30, 188, 15, -2.5]
      ];
      passes.forEach(([x0, y0, x1, y1, bow], pi) => {
        const seg = 9;
        for (let i = (pi === 0 ? 0 : 1); i <= seg; i++) {
          const t = i / seg;
          const x = x0 + (x1 - x0) * t;
          const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bow + (rng() * 2.0 - 1.0);
          const turnBoost = (t < 0.14 || t > 0.86) ? 0.18 : 0;
          const fade = pi === passes.length - 1 ? (1 - t * 0.45) : 1;
          const p = (0.42 + turnBoost + (rng() * 0.1 - 0.05)) * fade;
          pts.push([x, y, Math.max(0.14, p)]);
        }
      });
      appendFreehandStroke(
        svg,
        pts,
        { size: isPencil ? 2.45 : 2.05, thinning: 0.58, smoothing: 0.5, streamline: 0.36, simulatePressure: false, taperStart: 6, taperEnd: 22 },
        ink,
        filterId,
        0.9
      );
      return svg;
    }

    // Traço principal fino e orgânico cruzando o centro da palavra
    const yStart = 23.0 + (rng() * 3.0 - 1.5);
    const yEnd = 16.5 + (rng() * 3.0 - 1.5);
    const bow1 = (rng() > 0.5 ? -1 : 1) * (1.8 + rng() * 2.4);
    const p1 = makeSlashPoints(4, yStart, 196, yEnd, bow1, 14);
    appendFreehandStroke(
      svg,
      p1,
      { size: isPencil ? 2.75 : 2.25, thinning: 0.6, smoothing: 0.52, streamline: 0.42, simulatePressure: false, taperStart: 4, taperEnd: 26 },
      ink,
      filterId,
      0.92
    );

    if (mode === 'double') {
      const y2Start = 14.0 + (rng() * 3 - 1.5);
      const y2End = 25.0 + (rng() * 3 - 1.5);
      const bow2 = -bow1 * 0.65;
      const p2 = makeSlashPoints(191, y2Start, 9, y2End, bow2, 13);
      appendFreehandStroke(
        svg,
        p2,
        { size: isPencil ? 2.2 : 1.85, thinning: 0.64, smoothing: 0.5, streamline: 0.4, simulatePressure: false, taperStart: 5, taperEnd: 24 },
        ink,
        filterId,
        0.82
      );
    }

    return svg;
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

  registerInlineMark('.mark-strike', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const mode = el.classList.contains('mark-strike--scribble')
      ? 'scribble'
      : el.classList.contains('mark-strike--double')
        ? 'double'
        : 'single';
    const isPencil = el.classList.contains('mark-strike--pencil') ||
      (!el.classList.contains('mark-strike--red') && !el.classList.contains('mark-strike--bic'));
    el.appendChild(buildFreehandStrikeSvg(rng, mode, isPencil));
  });

  registerInlineMark('.mark-fix', (el, ctx) => {
    const newText = el.textContent.trim();
    const wrongText = (el.dataset.wrong || '').trim();
    const rng = makeRng(ctx.seed);
    const isPencil = el.classList.contains('mark-fix--pencil');
    const strikeMode = el.dataset.strike || (el.classList.contains('mark-fix--above') ? 'single' : 'double');

    el.textContent = '';

    if (wrongText) {
      const wrong = document.createElement('span');
      wrong.className = 'mark-fix__wrong';
      wrong.textContent = wrongText;
      wrong.appendChild(buildFreehandStrikeSvg(rng, strikeMode, isPencil));
      el.appendChild(wrong);

      el.appendChild(buildCaretSvg(rng, isPencil));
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
     Pincelada acrílica fosca assimétrica: pouso carregado à esquerda, corpo
     ondulado à mão, saída com filetes macios de cerda à direita e textura giz!
     (ZERO pílula simétrica de UI e ZERO drop-shadow flutuante!)
     ========================================================================== */
  function buildWhiteoutSvg(rng, isThick, uid) {
    const svg = createSvg('mark-svg-overlay mark-whiteout__svg', '0 0 220 48', 'none');

    const defs = document.createElementNS(SVG_NS, 'defs');
    const grad = document.createElementNS(SVG_NS, 'linearGradient');
    const gradId = 'wo-grad-' + uid;
    grad.setAttribute('id', gradId);
    grad.setAttribute('x1', '0');
    grad.setAttribute('y1', '0.15');
    grad.setAttribute('x2', '1');
    grad.setAttribute('y2', '0.85');
    // Branco-titânio fosco levemente aquecido pela luz da mesa (realismo fotográfico no papel amarelado)
    [
      ['0%', '#f6f3ea'],
      ['34%', '#f2ede0'],
      ['74%', '#f6f2e7'],
      ['100%', '#ece5d4']
    ].forEach(([off, col]) => {
      const st = document.createElementNS(SVG_NS, 'stop');
      st.setAttribute('offset', off);
      st.setAttribute('stop-color', col);
      grad.appendChild(st);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);

    // Silhueta assimétrica real de pincel/espuma de corretivo líquido:
    // - Esquerda: pouso irregular levemente diagonal onde o fluido acumula
    // - Meio: bordas superior/inferior guiadas à mão (espessura varia levemente)
    // - Direita: 3 línguas macias e desiguais de cerda saindo do papel (dry-brush lift-off!)
    function errorexBrushPath(yTop, yBot, xL, xR) {
      const j = amp => (rng() * amp * 2 - amp);
      const topLeftSkew = j(3.2);
      const botLeftSkew = j(3.2);

      const tL = yTop + j(1.8);
      const t1 = yTop - 1.6 + j(2.2);
      const t2 = yTop + 1.4 + j(2.2);
      const t3 = yTop - 0.8 + j(2.0);
      const tR = yTop + 1.2 + j(2.0);

      const bR = yBot - 1.0 + j(2.0);
      const b3 = yBot + 1.8 + j(2.2);
      const b2 = yBot - 1.4 + j(2.2);
      const b1 = yBot + 1.2 + j(2.2);
      const bL = yBot + j(1.8);

      // 3 línguas suaves de pincel levantando à direita (comprimentos desiguais, pontas arredondadas!)
      const midY1 = yTop + (yBot - yTop) * (0.28 + j(0.04));
      const midY2 = yTop + (yBot - yTop) * (0.66 + j(0.04));
      const tip1X = xR + 6 + rng() * 8;
      const dip1X = xR - 1 + rng() * 3.5;
      const tip2X = xR + 4 + rng() * 10;
      const dip2X = xR - 2 + rng() * 3.5;
      const tip3X = xR + 3 + rng() * 7;

      const xLTop = xL + topLeftSkew;
      const xLBot = xL + botLeftSkew;
      const lPoolX = Math.min(xLTop, xLBot) - (3.5 + rng() * 3.5);
      const lMidY = yTop + (yBot - yTop) * (0.48 + j(0.08));

      return [
        // Borda superior em 2 curvas suaves (ondulação manual)
        `M ${xLTop.toFixed(1)} ${tL.toFixed(1)}`,
        `C ${(xL + 46).toFixed(1)} ${t1.toFixed(1)}, ${(xL + 92).toFixed(1)} ${t2.toFixed(1)}, ${(xL + 132).toFixed(1)} ${t3.toFixed(1)}`,
        `C ${(xL + 162).toFixed(1)} ${(t3 - 0.8 + j(1.2)).toFixed(1)}, ${(xR - 14).toFixed(1)} ${(tR - 0.6).toFixed(1)}, ${xR.toFixed(1)} ${tR.toFixed(1)}`,
        // Saída do pincel à direita: 3 filetes macios de cerda (não pílula, não serrilhado triangular!)
        `C ${(tip1X + 2).toFixed(1)} ${(tR + 1.5).toFixed(1)}, ${tip1X.toFixed(1)} ${(midY1 - 2).toFixed(1)}, ${dip1X.toFixed(1)} ${midY1.toFixed(1)}`,
        `C ${(tip2X + 2).toFixed(1)} ${(midY1 + 2.2).toFixed(1)}, ${tip2X.toFixed(1)} ${(midY2 - 2.2).toFixed(1)}, ${dip2X.toFixed(1)} ${midY2.toFixed(1)}`,
        `C ${(tip3X + 2).toFixed(1)} ${(midY2 + 2).toFixed(1)}, ${tip3X.toFixed(1)} ${(bR - 1.5).toFixed(1)}, ${(xR - 3).toFixed(1)} ${bR.toFixed(1)}`,
        // Borda inferior em 2 curvas suaves
        `C ${(xR - 38).toFixed(1)} ${b3.toFixed(1)}, ${(xL + 114).toFixed(1)} ${b2.toFixed(1)}, ${(xL + 66).toFixed(1)} ${b1.toFixed(1)}`,
        `C ${(xL + 36).toFixed(1)} ${(b1 + j(1.4)).toFixed(1)}, ${(xLBot + 10).toFixed(1)} ${(bL + 0.8).toFixed(1)}, ${xLBot.toFixed(1)} ${bL.toFixed(1)}`,
        // Pouso irregular à esquerda (leve acúmulo de fluido ao encostar a pontinha)
        `C ${lPoolX.toFixed(1)} ${(bL - 3).toFixed(1)}, ${(lPoolX + 0.8).toFixed(1)} ${(lMidY + 3).toFixed(1)}, ${(lPoolX + 1.8).toFixed(1)} ${lMidY.toFixed(1)}`,
        `C ${(lPoolX + 0.4).toFixed(1)} ${(tL + 5).toFixed(1)}, ${(xLTop - 3).toFixed(1)} ${(tL + 0.5).toFixed(1)}, ${xLTop.toFixed(1)} ${tL.toFixed(1)}`,
        'Z'
      ].join(' ');
    }

    const baseTilt = (rng() * 1.9 - 0.95).toFixed(2);
    const paintGroup = document.createElementNS(SVG_NS, 'g');
    paintGroup.setAttribute('filter', 'url(#whiteout-paint)');
    paintGroup.setAttribute('transform', `rotate(${baseTilt} 110 24)`);

    // 1ª demão acrílica opaca (cobre completamente a linha da pauta!)
    const coat1 = document.createElementNS(SVG_NS, 'path');
    coat1.setAttribute('d', errorexBrushPath(7.5, 39.5, 11, 200));
    coat1.setAttribute('fill', `url(#${gradId})`);
    // Sutil rebordo de tinta seca acumulada na beirada (menisco típico de Errorex!)
    coat1.setAttribute('stroke', '#e2d9c4');
    coat1.setAttribute('stroke-width', '0.75');
    coat1.setAttribute('stroke-opacity', '0.72');
    paintGroup.appendChild(coat1);

    // 1 ou 2 filetes secos fininhos escapando do pincel na saída direita
    const wispCount = isThick ? 2 : 1;
    for (let w = 0; w < wispCount; w++) {
      const wy = 14 + rng() * 20;
      const wx0 = 196 + rng() * 6;
      const wx1 = wx0 + 8 + rng() * 8;
      const wisp = document.createElementNS(SVG_NS, 'path');
      wisp.setAttribute('d', `M ${wx0.toFixed(1)} ${wy.toFixed(1)} Q ${((wx0 + wx1) * 0.5).toFixed(1)} ${(wy + rng() * 2 - 1).toFixed(1)} ${wx1.toFixed(1)} ${(wy + rng() * 2.4 - 1.2).toFixed(1)}`);
      wisp.setAttribute('stroke', '#f5f1e6');
      wisp.setAttribute('stroke-width', (1.8 + rng() * 1.4).toFixed(1));
      wisp.setAttribute('stroke-linecap', 'round');
      wisp.setAttribute('stroke-opacity', (0.58 + rng() * 0.22).toFixed(2));
      paintGroup.appendChild(wisp);
    }

    // 2ª demão grossa levemente desalinhada em --thick (visivelmente pincelado duas vezes!)
    if (isThick) {
      const coat2 = document.createElementNS(SVG_NS, 'path');
      const shiftY = rng() > 0.5 ? -2.2 : 2.0;
      coat2.setAttribute('d', errorexBrushPath(7.2 + shiftY, 39.0 + shiftY, 15, 203));
      coat2.setAttribute('fill', '#f8f5ec');
      coat2.setAttribute('fill-opacity', '0.88');
      coat2.setAttribute('stroke', '#ddd3bc');
      coat2.setAttribute('stroke-width', '0.7');
      coat2.setAttribute('stroke-opacity', '0.68');
      coat2.setAttribute('transform', `rotate(${(rng() * 2.4 - 1.2).toFixed(2)} 110 24)`);
      paintGroup.appendChild(coat2);
    }

    // Estrias orgânicas de impasto / cerdas secas dentro da pincelada (tinta mais grossa vs mais fina)
    const streakCount = isThick ? 6 : 5;
    for (let i = 0; i < streakCount; i++) {
      const y = 11.5 + (i / (streakCount - 1)) * 23 + (rng() * 2.2 - 1.1);
      const isThickRidge = i % 2 === 0;
      const x0 = 15 + rng() * 18;
      const x1 = 176 + rng() * 22;
      const cy = y + (rng() * 3.0 - 1.5);
      const streak = document.createElementNS(SVG_NS, 'path');
      streak.setAttribute('d', `M ${x0.toFixed(1)} ${y.toFixed(1)} Q ${((x0 + x1) * 0.5).toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${(y + rng() * 2 - 1).toFixed(1)}`);
      streak.setAttribute('stroke', isThickRidge ? '#fcfbf7' : '#ded4bd');
      streak.setAttribute('stroke-width', isThickRidge ? (2.2 + rng() * 1.8).toFixed(1) : (0.85 + rng() * 0.65).toFixed(1));
      streak.setAttribute('stroke-linecap', 'round');
      streak.setAttribute('stroke-opacity', isThickRidge ? (0.58 + rng() * 0.2).toFixed(2) : (0.34 + rng() * 0.14).toFixed(2));
      paintGroup.appendChild(streak);
    }

    svg.appendChild(paintGroup);
    return svg;
  }

  registerInlineMark('.mark-whiteout', (el, ctx) => {
    const text = el.textContent.trim();
    const underText = (el.dataset.under || '').trim();
    const isThick = el.classList.contains('mark-whiteout--thick');
    const rng = makeRng(ctx.seed);

    el.textContent = '';

    // 1. Pincelada acrílica fosca irregular de Errorex cobrindo papel + pauta
    el.appendChild(buildWhiteoutSvg(rng, isThick, `${ctx.seed}-${ctx.idx}`));

    // 2. Se houver tinta antiga por baixo, vulto ultradiscreto sem nenhuma caixa quadrada!
    if (underText) {
      const under = document.createElement('span');
      under.className = 'mark-whiteout__under';
      under.setAttribute('aria-hidden', 'true');
      under.setAttribute('data-no-hand', '');
      under.textContent = underText;
      el.appendChild(under);
    }

    // 3. Novo texto escrito a caneta por cima do corretivo seco
    const cur = document.createElement('span');
    cur.className = 'mark-whiteout__text';
    cur.textContent = text;
    el.appendChild(cur);
  });

  /* ==========================================================================
     INICIALIZADOR PRINCIPAL (idempotente)
     ========================================================================== */
  function initInlineMarks(rootEl, opts) {
    const scope = rootEl || document;
    const sfx = opts && opts.sfx ? opts.sfx : null;

    registry.forEach(({ selector, hydrateFn }) => {
      scope.querySelectorAll(selector).forEach((el, idx) => {
        if (el.dataset.markHydrated === '1') return;
        el.dataset.markHydrated = '1';
        const seed = hashText((el.textContent || '') + '|' + (el.dataset.old || '') + '|' + (el.dataset.wrong || '') + '|' + selector + '|' + idx);
        hydrateFn(el, { seed, idx, sfx, scope });
      });
    });
  }

  global.registerInlineMark = registerInlineMark;
  global.initInlineMarks = initInlineMarks;
})(typeof window !== 'undefined' ? window : globalThis);
