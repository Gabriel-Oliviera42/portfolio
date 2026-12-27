/* Componente extensível: InlineMarks (Hidratação das 13 Marcações Táteis & Campos Vivos)
 *
 * Arquitetura baseada em registro de plugins para facilitar novas ideias no futuro:
 *   window.registerInlineMark('.mark-nova', (el, ctx) => { ... });
 *   window.initInlineMarks(sheetEl, { sfx });
 *
 * Recursos:
 * - Determinístico: cada texto recebe uma semente única (hash) para traços orgânicos
 *   que nunca parecem robóticos nem piscam ao recarregar.
 * - Acessível (WCAG): camadas decorativas/fantasmas recebem aria-hidden="true" e
 *   elementos interativos (check, segredo, histórico) funcionam via teclado.
 * - Migração Astro + MDX: cada classe vira 1 componente MDX curto (<Reescrito>, <Riscado>, etc.).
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
    svg.setAttribute('class', 'mark-svg-overlay ' + className);
    svg.setAttribute('viewBox', viewBox);
    if (preserveAspectRatio) svg.setAttribute('preserveAspectRatio', preserveAspectRatio);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }

  function addPath(svg, d, opts) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('stroke', opts.stroke || 'var(--mark-ink, currentColor)');
    p.setAttribute('stroke-width', String(opts.width || 1.8));
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    if (opts.opacity != null) p.setAttribute('opacity', String(opts.opacity));
    p.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(p);
    return p;
  }

  function buildStrikeSvg(rng, isDouble) {
    const svg = createSvg('mark-strike__svg', '0 0 100 28', 'none');
    const y1 = 15 + (rng() * 3 - 1.5);
    const y2 = 12.5 + (rng() * 3 - 1.5);
    const cy = (y1 + y2) * 0.5 + (rng() * 3.2 - 1.6);
    addPath(svg, `M 1 ${y1.toFixed(1)} Q 50 ${cy.toFixed(1)} 99 ${y2.toFixed(1)}`, { width: 1.9, opacity: 0.92 });
    if (isDouble) {
      const y3 = 18.5 + (rng() * 2.4 - 1.2);
      const y4 = 10 + (rng() * 2.4 - 1.2);
      const cy2 = (y3 + y4) * 0.5 + (rng() * 2.8 - 1.4);
      addPath(svg, `M 4 ${y3.toFixed(1)} Q 48 ${cy2.toFixed(1)} 96 ${y4.toFixed(1)}`, { width: 1.5, opacity: 0.72 });
    }
    return svg;
  }

  /* ==========================================================================
     API DE REGISTRO DE MARCAÇÕES (fácil para adicionar novas ideias depois!)
     ========================================================================== */
  function registerInlineMark(selector, hydrateFn) {
    if (!selector || typeof hydrateFn !== 'function') return;
    registry.push({ selector, hydrateFn });
  }

  /* 1. PALIMPSESTO — Campo apagado e reescrito (.mark-erased) */
  registerInlineMark('.mark-erased', (el, ctx) => {
    const currentText = el.textContent.trim();
    const rawOld = (el.dataset.old || '').trim();
    const olds = rawOld ? rawOld.split('|').map(s => s.trim()).filter(Boolean) : [];
    const rng = makeRng(ctx.seed);

    el.textContent = '';

    // Gera camadas fantasmas em ordem (mais antiga = mais apagada e deslocada)
    const count = olds.length;
    if (count >= 3 && !el.dataset.wear) el.dataset.wear = 'heavy';
    olds.forEach((oldVal, idx) => {
      const ghost = document.createElement('span');
      ghost.className = 'mark-erased__ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.setAttribute('data-no-hand', '');
      ghost.textContent = oldVal;

      const recency = count === 1 ? 1 : idx / (count - 1); // 0 = mais antigo, 1 = mais recente
      const op = (0.14 + recency * 0.14).toFixed(2);
      const blur = (0.48 - recency * 0.24).toFixed(2);
      const dir = idx % 2 === 0 ? -1 : 1;
      const gx = (dir * (2.4 + rng() * 3.2)).toFixed(1);
      const gy = ((idx % 2 === 0 ? -1 : 1) * (1.8 + rng() * 2.1)).toFixed(1);
      const grot = (dir * (1.3 + rng() * 2.1)).toFixed(1);

      ghost.style.setProperty('--ghost-op', op);
      ghost.style.setProperty('--ghost-blur', blur + 'px');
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
      el.setAttribute('aria-label', `${currentText} (antes: ${olds.join(', ')})`);

      const tip = document.createElement('span');
      tip.className = 'mark-erased__tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.setAttribute('data-no-hand', '');
      tip.textContent = 'Histórico: ' + olds.join(' → ') + ' → ' + currentText;
      el.appendChild(tip);
    }
  });

  /* 2A. RASURADO À MÃO (.mark-strike) */
  registerInlineMark('.mark-strike', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const isDouble = el.classList.contains('mark-strike--double');
    el.appendChild(buildStrikeSvg(rng, isDouble));
  });

  /* 2B. RASURA + CORREÇÃO POR CIMA EM UM ÚNICO SPAN (.mark-fix) */
  registerInlineMark('.mark-fix', (el, ctx) => {
    const newText = el.textContent.trim();
    const wrongText = (el.dataset.wrong || '').trim();
    const rng = makeRng(ctx.seed);

    el.textContent = '';

    if (wrongText) {
      const wrong = document.createElement('span');
      wrong.className = 'mark-fix__wrong';
      wrong.textContent = wrongText;
      wrong.appendChild(buildStrikeSvg(rng, true));
      el.appendChild(wrong);

      const caret = document.createElement('span');
      caret.className = 'mark-fix__caret';
      caret.setAttribute('aria-hidden', 'true');
      caret.setAttribute('data-no-hand', '');
      caret.textContent = '^';
      el.appendChild(caret);
    }

    const ins = document.createElement('span');
    ins.className = 'mark-fix__ins';
    ins.textContent = newText;
    el.appendChild(ins);

    if (wrongText) {
      el.setAttribute('aria-label', `${newText} (corrigido de: ${wrongText})`);
    }
  });

  /* 3. CORRETIVO LÍQUIDO / ERROREX (.mark-whiteout) */
  registerInlineMark('.mark-whiteout', el => {
    const text = el.textContent.trim();
    const underText = (el.dataset.under || '').trim();
    el.textContent = '';

    if (underText) {
      const under = document.createElement('span');
      under.className = 'mark-whiteout__under';
      under.setAttribute('aria-hidden', 'true');
      under.setAttribute('data-no-hand', '');
      under.textContent = underText;
      el.appendChild(under);
    }

    const cur = document.createElement('span');
    cur.className = 'mark-whiteout__text';
    cur.textContent = text;
    el.appendChild(cur);
  });

  /* 4. ETIQUETA / FITA CREPE (.mark-tape-label) */
  registerInlineMark('.mark-tape-label', el => {
    const text = el.textContent;
    el.textContent = '';
    const span = document.createElement('span');
    span.className = 'mark-tape-label__text';
    span.textContent = text;
    el.appendChild(span);
  });

  /* 6. SUBLINHADO À MÃO (.mark-underline — simples, --double, --wavy) */
  registerInlineMark('.mark-underline', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const svg = createSvg('mark-underline__svg', '0 0 100 10', 'none');

    if (el.classList.contains('mark-underline--wavy')) {
      let d = 'M 1 5.5';
      const segs = 10;
      for (let i = 0; i < segs; i++) {
        const xMid = ((i + 0.5) / segs) * 98 + 1;
        const xEnd = ((i + 1) / segs) * 98 + 1;
        const amp = i % 2 === 0 ? 2.2 + rng() * 0.8 : 8.2 + rng() * 0.8;
        d += ` Q ${xMid.toFixed(1)} ${amp.toFixed(1)} ${xEnd.toFixed(1)} 5.4`;
      }
      addPath(svg, d, { width: 1.55, opacity: 0.88 });
    } else if (el.classList.contains('mark-underline--double')) {
      const mid1 = 3.2 + (rng() * 1.4 - 0.7);
      const mid2 = 7.4 + (rng() * 1.2 - 0.6);
      addPath(svg, `M 1 3.8 Q 50 ${mid1.toFixed(1)} 99 2.9`, { width: 1.65, opacity: 0.9 });
      addPath(svg, `M 4 7.8 Q 48 ${mid2.toFixed(1)} 93 6.8`, { width: 1.35, opacity: 0.78 });
    } else {
      const mid = 4.6 + (rng() * 2.2 - 1.1);
      addPath(svg, `M 1 5.8 Q 50 ${mid.toFixed(1)} 99 4.2`, { width: 1.8, opacity: 0.9 });
    }

    el.appendChild(svg);
  });

  /* 7. CIRCULADO À MÃO (.mark-circle — laço imperfeito com pontas cruzando) */
  registerInlineMark('.mark-circle', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const svg = createSvg('mark-circle__svg', '0 0 120 44', 'none');
    const j = () => (rng() * 2.4 - 1.2).toFixed(1);
    const d = [
      `M ${(96 + Number(j())).toFixed(1)} ${(9 + Number(j())).toFixed(1)}`,
      `C 64 2, 10 5, 5 22`,
      `C 2 38, 48 43, 88 40`,
      `C 116 37, 120 18, 106 8`,
      `C 96 2, 74 3, 62 5`
    ].join(' ');
    addPath(svg, d, { width: 1.85, opacity: 0.88 });
    el.appendChild(svg);
  });

  /* 8. CAIXA RABISCADA À MÃO (.mark-box — 4 traços passando 2-3px dos cantos) */
  registerInlineMark('.mark-box', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const svg = createSvg('mark-box__svg', '0 0 120 40', 'none');
    const j = () => (rng() * 1.8 - 0.9).toFixed(1);
    // Topo, base, esquerda e direita desenhados separadamente como esboço à mão
    addPath(svg, `M 2 ${(5 + Number(j())).toFixed(1)} Q 60 ${(3.8 + Number(j())).toFixed(1)} 118 ${(5.4 + Number(j())).toFixed(1)}`, { width: 1.5, opacity: 0.86 });
    addPath(svg, `M 3 ${(35 + Number(j())).toFixed(1)} Q 58 ${(36.2 + Number(j())).toFixed(1)} 117 ${(34.4 + Number(j())).toFixed(1)}`, { width: 1.55, opacity: 0.84 });
    addPath(svg, `M ${(5.2 + Number(j())).toFixed(1)} 2 Q ${(4.4 + Number(j())).toFixed(1)} 20 ${(5.6 + Number(j())).toFixed(1)} 38`, { width: 1.45, opacity: 0.84 });
    addPath(svg, `M ${(114.8 + Number(j())).toFixed(1)} 2 Q ${(115.6 + Number(j())).toFixed(1)} 20 ${(114.2 + Number(j())).toFixed(1)} 38`, { width: 1.45, opacity: 0.82 });
    el.appendChild(svg);
  });

  /* 10. QUADRADINHO DE CHECK DE FICHA (.mark-check) */
  registerInlineMark('.mark-check', (el, ctx) => {
    const labelText = el.textContent.trim();
    const interactive = el.hasAttribute('data-interactive');
    el.textContent = '';

    const box = document.createElement('span');
    box.className = 'mark-check__box';
    box.setAttribute('aria-hidden', 'true');

    // Checkmark rabiscado saindo levemente pela quina superior direita
    const svgCheck = createSvg('mark-check__glyph mark-check__glyph--check', '0 0 20 20');
    addPath(svgCheck, 'M 3.2 11.4 L 8.2 16.2 Q 12.6 9.8 18.8 2.4', { stroke: '#1d4d38', width: 2.3, opacity: 0.95 });
    box.appendChild(svgCheck);

    // X rabiscado (para estado .is-cross)
    const svgCross = createSvg('mark-check__glyph mark-check__glyph--cross', '0 0 20 20');
    addPath(svgCross, 'M 3.6 4.2 Q 10 10.2 16.4 16.4', { stroke: '#7c1f17', width: 2.1, opacity: 0.9 });
    addPath(svgCross, 'M 16.2 3.8 Q 10.2 10.4 3.4 16.2', { stroke: '#7c1f17', width: 2.0, opacity: 0.88 });
    box.appendChild(svgCross);

    const txt = document.createElement('span');
    txt.className = 'mark-check__label';
    txt.textContent = labelText;

    el.appendChild(box);
    el.appendChild(txt);

    if (interactive) {
      el.setAttribute('role', 'checkbox');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-checked', String(el.classList.contains('is-done')));

      function toggle() {
        const done = el.classList.toggle('is-done');
        el.classList.remove('is-cross');
        el.setAttribute('aria-checked', String(done));
        if (ctx.sfx && typeof ctx.sfx.pencilTap === 'function') ctx.sfx.pencilTap();
      }
      el.addEventListener('click', toggle);
      el.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          toggle();
        }
      });
    }
  });

  /* 12. NOTA DE MARGEM COM SETA OPCIONAL (.mark-margin-note--arrow) */
  registerInlineMark('.mark-margin-note--arrow', el => {
    const svg = createSvg('mark-margin-note__arrow', '0 0 20 14');
    addPath(svg, 'M 1 8 Q 9 5.5 17 7.2', { stroke: 'currentColor', width: 1.5, opacity: 0.86 });
    addPath(svg, 'M 12.5 3.6 L 17.5 7.2 L 13 10.8', { stroke: 'currentColor', width: 1.5, opacity: 0.86 });
    el.appendChild(svg);
  });

  /* 13. TRECHO CENSURADO / RABISCADO FORTE (.mark-redacted) */
  registerInlineMark('.mark-redacted', (el, ctx) => {
    const secret = el.textContent.trim();
    const rng = makeRng(ctx.seed);
    el.textContent = '';

    const txt = document.createElement('span');
    txt.className = 'mark-redacted__text';
    txt.textContent = secret;
    el.appendChild(txt);

    // 3 passadas orgânicas irregulares (laços curvos + riscos horizontais rápidos cobrindo a palavra!)
    const svg = createSvg('mark-redacted__svg', '0 0 120 30', 'none');
    let loops = 'M 1 19';
    let x = 2;
    let dir = -1;
    while (x < 116) {
      const step = 4.5 + rng() * 5.5;
      const cx = x + step * (0.35 + rng() * 0.4);
      const cy = dir < 0 ? 4 + rng() * 7 : 20 + rng() * 8;
      x = Math.min(118, x + step);
      const ey = dir < 0 ? 11 + rng() * 4 : 16 + rng() * 4;
      loops += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${ey.toFixed(1)}`;
      dir *= -1;
    }
    addPath(svg, loops, { stroke: '#282420', width: 3.6, opacity: 0.9 });

    // Passada rápida de volta (riscando denso na horizontal em 3 faixas tortas)
    const bands = [
      { y1: 11, y2: 14, w: 3.4, op: 0.88 },
      { y1: 17, y2: 12, w: 4.1, op: 0.84 },
      { y1: 21, y2: 18, w: 3.2, op: 0.82 }
    ];
    bands.forEach(b => {
      const c1y = b.y1 + (rng() * 6 - 3);
      const c2y = b.y2 + (rng() * 6 - 3);
      const xStart = (rng() * 4).toFixed(1);
      const xEnd = (116 + rng() * 4).toFixed(1);
      addPath(
        svg,
        `M ${xStart} ${(b.y1 + rng() * 2 - 1).toFixed(1)} C 36 ${c1y.toFixed(1)}, 82 ${c2y.toFixed(1)}, ${xEnd} ${(b.y2 + rng() * 2 - 1).toFixed(1)}`,
        { stroke: '#211e1a', width: b.w, opacity: b.op }
      );
    });

    el.appendChild(svg);

    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-pressed', 'false');
    el.setAttribute('aria-label', 'Trecho rabiscado — clique ou passe o mouse para espiar');

    function toggleReveal() {
      const shown = el.classList.toggle('is-revealed');
      el.setAttribute('aria-pressed', String(shown));
      if (ctx.sfx && typeof ctx.sfx.pencilTap === 'function') ctx.sfx.pencilTap();
    }
    el.addEventListener('click', toggleReveal);
    el.addEventListener('keydown', e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleReveal();
      }
    });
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
        const seed = hashText((el.textContent || '') + '|' + (el.dataset.old || '') + '|' + selector + '|' + idx);
        hydrateFn(el, { seed, idx, sfx });
      });
    });
  }

  global.registerInlineMark = registerInlineMark;
  global.initInlineMarks = initInlineMarks;
})(typeof window !== 'undefined' ? window : globalThis);
