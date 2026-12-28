/* Componente: SheetBlocks — Núcleo + Aba 1 · Papéis & Colagens (#01, #02, #03)
 *
 * Arquitetura modular igual ao InlineMarks:
 *   - Exporta `window.SheetBlocksCore` (RNG, PerfectFreehand, grafite 2B, grão de papel,
 *     fita crepe rasgada e grampo metálico reutilizáveis pelas abas 2, 3 e 4!)
 *   - Exporta `window.registerSheetBlock`, `window.initSheetBlocks` e `window.refreshSheetBlocks`
 *   - Renderização 100% Canvas 2x DPR sob demanda (abas ocultas são puladas e medidas ao abrir!)
 */
(function (global) {
  'use strict';

  const registry = [];
  const resizeCallbacks = new Set();
  let resizeBound = false;

  function hashText(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getPerfectFreehand() {
    if (global.PerfectFreehand && typeof global.PerfectFreehand.getStroke === 'function') {
      return global.PerfectFreehand.getStroke;
    }
    return typeof global.getStroke === 'function' ? global.getStroke : null;
  }

  function drawFreehandPath(ctx, outline) {
    if (!outline || !outline.length) return;
    ctx.beginPath();
    ctx.moveTo(outline[0][0], outline[0][1]);
    for (let i = 1; i < outline.length; i++) {
      const prev = outline[i - 1];
      const curr = outline[i];
      ctx.quadraticCurveTo(prev[0], prev[1], (prev[0] + curr[0]) * 0.5, (prev[1] + curr[1]) * 0.5);
    }
    ctx.closePath();
  }

  function drawHandStroke(ctx, pts, fill, size, alpha, opts) {
    const getStroke = getPerfectFreehand();
    const o = opts || {};
    ctx.save();
    ctx.globalAlpha = alpha != null ? alpha : 0.9;
    if (getStroke) {
      const outline = getStroke(pts, {
        size: size || 2.0,
        thinning: o.thinning != null ? o.thinning : 0.48,
        smoothing: o.smoothing != null ? o.smoothing : 0.44,
        streamline: o.streamline != null ? o.streamline : 0.28,
        simulatePressure: false,
        start: { taper: o.startTaper != null ? o.startTaper : 3, cap: true },
        end: { taper: o.endTaper != null ? o.endTaper : 6, cap: true }
      });
      ctx.fillStyle = fill;
      drawFreehandPath(ctx, outline);
      ctx.fill();
    } else {
      ctx.strokeStyle = fill;
      ctx.lineWidth = (size || 2) * 0.72;
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tile 64x64 de grafite 2B com dente real do papel (idêntico ao módulo 00/04)
  let graphiteTile = null;
  function getGraphiteTile() {
    if (graphiteTile) return graphiteTile;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(64, 64);
    const d = img.data;
    const rng = makeRng(42071);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const i = (y * 64 + x) * 4;
        const tooth = (Math.sin(x * 0.65 + y * 0.2) * 0.5 + 0.5) * 0.35 + rng() * 0.65;
        const dark = 40 + Math.round(tooth * 36);
        d[i] = dark;
        d[i + 1] = dark - 3;
        d[i + 2] = dark - 8;
        d[i + 3] = tooth > 0.22 ? Math.round(165 + tooth * 88) : Math.round(tooth * 140);
      }
    }
    ctx.putImageData(img, 0, 0);
    graphiteTile = c;
    return c;
  }

  // Tile 96x96 de fibra sutil de papel para post-its, fichas e recortes
  let paperGrainTile = null;
  function getPaperGrainTile() {
    if (paperGrainTile) return paperGrainTile;
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    const rng = makeRng(9137);
    for (let i = 0; i < 360; i++) {
      const x = rng() * 96;
      const y = rng() * 96;
      const light = rng() > 0.5;
      ctx.fillStyle = light ? 'rgba(255, 252, 240, 0.16)' : 'rgba(112, 86, 48, 0.055)';
      ctx.fillRect(x, y, 1 + rng() * 1.4, 1);
    }
    paperGrainTile = c;
    return c;
  }

  // Desenha uma tira realista de fita crepe rasgada à mão em qualquer posição/ângulo!
  function drawMaskingTapeStrip(ctx, cx, cy, length, width, angleRad, rng) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);

    const x0 = -length * 0.5;
    const x1 = length * 0.5;
    const y0 = -width * 0.5;
    const y1 = width * 0.5;
    const steps = 6;
    const rightTear = [];
    const leftTear = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = y0 + t * width;
      const jR = (i === 0 || i === steps) ? (rng() - 0.5) * 1.4 : (rng() - 0.5) * 4.8;
      const jL = (i === 0 || i === steps) ? (rng() - 0.5) * 1.4 : (rng() - 0.5) * 4.8;
      rightTear.push([x1 + jR, y]);
      leftTear.push([x0 + jL, y]);
    }

    function trace(c) {
      c.beginPath();
      c.moveTo(leftTear[0][0], leftTear[0][1]);
      c.quadraticCurveTo(0, y0 + (rng() - 0.5) * 1.0, rightTear[0][0], rightTear[0][1]);
      for (let i = 1; i <= steps; i++) c.lineTo(rightTear[i][0], rightTear[i][1]);
      c.quadraticCurveTo(0, y1 + (rng() - 0.5) * 1.0, leftTear[steps][0], leftTear[steps][1]);
      for (let i = steps - 1; i >= 0; i--) c.lineTo(leftTear[i][0], leftTear[i][1]);
      c.closePath();
    }

    // Sombra fina de contato
    ctx.save();
    ctx.shadowColor = 'rgba(42, 26, 10, 0.22)';
    ctx.shadowBlur = 2.6;
    ctx.shadowOffsetX = 0.8;
    ctx.shadowOffsetY = 1.4;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(241, 230, 198, 0.84)');
    g.addColorStop(0.5, 'rgba(233, 219, 182, 0.78)');
    g.addColorStop(1, 'rgba(243, 232, 200, 0.85)');
    ctx.fillStyle = g;
    trace(ctx);
    ctx.fill();
    ctx.restore();

    // Micro-rugas de papel crepe
    ctx.save();
    trace(ctx);
    ctx.clip();
    for (let rx = x0 - 2; rx < x1 + 2; rx += 2.4 + rng() * 1.4) {
      ctx.strokeStyle = rng() > 0.45 ? 'rgba(154, 130, 86, 0.095)' : 'rgba(255, 252, 240, 0.17)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(rx, y0 - 1);
      ctx.lineTo(rx + (rng() - 0.5) * 2.0, y1 + 1);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.34)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x0 - 3, y0 + 0.5);
    ctx.lineTo(x1 + 3, y0 + 0.5);
    ctx.stroke();
    ctx.restore();

    // Fiapinho fibroso claro nas pontas rasgadas
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.56)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    rightTear.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    ctx.beginPath();
    leftTear.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();

    ctx.restore();
  }

  // Desenha um grampo de metal real cravado no papel (com furinhos + brilho especular!)
  function drawWireStaple(ctx, cx, cy, len, angleRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    const hl = len * 0.5;

    // Micro-furos escuros onde o arame atravessa o papel
    ctx.fillStyle = 'rgba(42, 30, 16, 0.58)';
    ctx.beginPath();
    ctx.arc(-hl, 0.4, 1.5, 0, Math.PI * 2);
    ctx.arc(hl, 0.4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Sombra fina do arame no papel
    ctx.strokeStyle = 'rgba(30, 22, 12, 0.32)';
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-hl, 1.4);
    ctx.lineTo(hl, 1.4);
    ctx.stroke();

    // Corpo metálico escovado
    const mg = ctx.createLinearGradient(0, -1.6, 0, 1.6);
    mg.addColorStop(0, '#eef1f4');
    mg.addColorStop(0.35, '#9ea5ad');
    mg.addColorStop(0.75, '#596068');
    mg.addColorStop(1, '#393e44');
    ctx.strokeStyle = mg;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-hl, 0);
    ctx.lineTo(hl, 0);
    ctx.stroke();

    // Filete de brilho metálico no topo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-hl + 1.5, -0.55);
    ctx.lineTo(hl - 1.5, -0.55);
    ctx.stroke();

    ctx.restore();
  }

  function createCanvas(cls, W, H, leftPx, topPx) {
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.className = cls;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.left = leftPx + 'px';
    canvas.style.top = topPx + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { canvas, ctx, dpr };
  }

  function scheduleMeasure(fn) {
    requestAnimationFrame(() => requestAnimationFrame(fn));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(fn));
    }
  }

  function registerSheetBlock(selector, handler) {
    registry.push({ selector, handler });
  }

  function bindGlobalResize() {
    if (resizeBound) return;
    resizeBound = true;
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

  function initSheetBlocks(root, opts) {
    const scope = root || document;
    const sfx = opts && opts.sfx ? opts.sfx : null;
    bindGlobalResize();

    registry.forEach(({ selector, handler }) => {
      scope.querySelectorAll(selector).forEach((el, idx) => {
        if (el.dataset.sbInit === '1') return;
        el.dataset.sbInit = '1';
        const seed = hashText((el.textContent || '').trim() + ':' + selector + ':' + idx);
        handler(el, {
          seed,
          sfx,
          onResize(fn) { resizeCallbacks.add(fn); }
        });
      });
    });
  }

  function refreshSheetBlocks(root) {
    if (root) initSheetBlocks(root);
    requestAnimationFrame(() => {
      resizeCallbacks.forEach(fn => {
        try { fn(); } catch (_) {}
      });
    });
  }

  global.SheetBlocksCore = {
    hashText,
    makeRng,
    getPerfectFreehand,
    drawFreehandPath,
    drawHandStroke,
    getGraphiteTile,
    getPaperGrainTile,
    drawMaskingTapeStrip,
    drawWireStaple,
    createCanvas,
    scheduleMeasure
  };
  global.registerSheetBlock = registerSheetBlock;
  global.initSheetBlocks = initSheetBlocks;
  global.refreshSheetBlocks = refreshSheetBlocks;

  /* ==========================================================================
     #01 BLOQUINHO POST-IT COLADO (.block-postit)
     Faixa superior de cola reta e rente + leve levantamento orgânico na quina
     inferior com sombra crescente real (como um post-it verdadeiro na folha!).
     ========================================================================== */
  const POSTIT_THEMES = {
    amarelo: { top: '#e9d36a', mid: '#f5e48c', bot: '#f9ec9e', crease: 'rgba(136, 102, 22, 0.16)', edge: 'rgba(156, 122, 36, 0.34)' },
    kraft:   { top: '#cbb082', mid: '#dac196', bot: '#e2cba2', crease: 'rgba(98, 66, 26, 0.18)',  edge: 'rgba(116, 82, 38, 0.36)' },
    salvia:  { top: '#b8cca9', mid: '#cde0be', bot: '#d7e8ca', crease: 'rgba(64, 92, 52, 0.16)',  edge: 'rgba(82, 110, 68, 0.34)' },
    rosa:    { top: '#dfbab2', mid: '#efd0c8', bot: '#f5dcd5', crease: 'rgba(132, 68, 56, 0.16)', edge: 'rgba(148, 82, 68, 0.34)' }
  };

  function getPostitTheme(el) {
    if (el.classList.contains('block-postit--kraft'))  return POSTIT_THEMES.kraft;
    if (el.classList.contains('block-postit--salvia')) return POSTIT_THEMES.salvia;
    if (el.classList.contains('block-postit--rosa'))   return POSTIT_THEMES.rosa;
    return POSTIT_THEMES.amarelo;
  }

  function renderPostit(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-postit__bg, :scope > .block-postit__fg').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const theme = getPostitTheme(el);
    const padX = 16;
    const padT = 14;
    const padB = 20;
    const W = w + padX * 2;
    const H = h + padT + padB;

    const { canvas: bg, ctx } = createCanvas('block-postit__bg', W, H, -padX, -padT);
    const x0 = padX;
    const y0 = padT;
    const x1 = padX + w;
    const y1 = padT + h;
    const curlLift = 3.2 + rng() * 1.8; // leve curva erguendo o canto inferior direito!

    // 1. Sombra crescente realista embaixo da metade livre (zero sombra na faixa colada do topo!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 + 2, y0 + h * 0.24);
    ctx.lineTo(x1 - 2, y0 + h * 0.22);
    ctx.quadraticCurveTo(x1 + 5, y1 - h * 0.15, x1 + 6, y1 + 4.5);
    ctx.quadraticCurveTo(x0 + w * 0.55, y1 + 8.5, x0 + 1, y1 + 2.5);
    ctx.closePath();
    const shGrad = ctx.createLinearGradient(x0, y0 + h * 0.22, x0 + w * 0.15, y1 + 9);
    shGrad.addColorStop(0, 'rgba(38, 24, 10, 0)');
    shGrad.addColorStop(0.55, 'rgba(38, 24, 10, 0.14)');
    shGrad.addColorStop(1, 'rgba(34, 20, 8, 0.28)');
    ctx.filter = 'blur(4.5px)';
    ctx.fillStyle = shGrad;
    ctx.fill();
    ctx.filter = 'none';
    ctx.restore();

    // 2. Corpo do papel Post-it (topo reto colado, base levemente encurvada para cima na ponta!)
    function traceNote(c) {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y0);
      c.quadraticCurveTo(x1 + 0.6, y0 + h * 0.6, x1 - 0.5, y1 - curlLift);
      c.quadraticCurveTo(x0 + w * 0.58, y1 + 0.8, x0 + 0.6, y1 - 0.8);
      c.quadraticCurveTo(x0 - 0.3, y0 + h * 0.55, x0, y0);
      c.closePath();
    }

    ctx.save();
    const bodyGrad = ctx.createLinearGradient(x0, y0, x0, y1);
    bodyGrad.addColorStop(0, theme.top);
    bodyGrad.addColorStop(0.21, theme.top);
    bodyGrad.addColorStop(0.24, theme.mid);
    bodyGrad.addColorStop(0.82, theme.mid);
    bodyGrad.addColorStop(1, theme.bot); // luz sutil pegando na curva inferior levantada!
    ctx.fillStyle = bodyGrad;
    traceNote(ctx);
    ctx.fill();

    // Textura fina de fibra + linha suave da faixa de cola no topo
    ctx.clip();
    const grain = ctx.createPattern(getPaperGrainTile(), 'repeat');
    ctx.fillStyle = grain;
    ctx.fillRect(x0, y0, w, h);

    // Vinco sutil entre a área colada (topo 22%) e a área solta
    const glueY = y0 + Math.min(34, h * 0.22);
    ctx.strokeStyle = theme.crease;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x0, glueY);
    ctx.quadraticCurveTo(x0 + w * 0.5, glueY + (rng() - 0.5) * 1.4, x1, glueY - 0.4);
    ctx.stroke();

    // Brilho suave pegando no canto inferior levantado (sem linha dura!)
    const peelGlow = ctx.createRadialGradient(x1 - 4, y1 - 4, 2, x1 - 4, y1 - 4, 34);
    peelGlow.addColorStop(0, 'rgba(255, 253, 240, 0.30)');
    peelGlow.addColorStop(0.6, 'rgba(255, 253, 240, 0.08)');
    peelGlow.addColorStop(1, 'rgba(255, 253, 240, 0)');
    ctx.fillStyle = peelGlow;
    ctx.fillRect(x1 - 40, y1 - 40, 42, 42);
    ctx.restore();

    // Contorno ultra-fino real da folha de post-it
    ctx.save();
    ctx.strokeStyle = theme.edge;
    ctx.lineWidth = 0.85;
    traceNote(ctx);
    ctx.stroke();
    ctx.restore();

    el.insertBefore(bg, el.firstChild);

    // Opcional: tachinha metálica (--pin) ou tirinha de fita (--tape) no topo!
    if (el.classList.contains('block-postit--pin') || el.classList.contains('block-postit--tape')) {
      const { canvas: fg, ctx: fctx } = createCanvas('block-postit__fg', W, H, -padX, -padT);
      if (el.classList.contains('block-postit--tape')) {
        drawMaskingTapeStrip(fctx, padX + w * 0.5, padT + 1, Math.min(68, w * 0.34), 17, (rng() - 0.5) * 0.08, rng);
      } else {
        // Tachinha metálica envelhecida (latão/bronze) cravada no centro superior
        const px = padX + w * 0.5 + (rng() - 0.5) * 8;
        const py = padT + 10;
        fctx.save();
        fctx.fillStyle = 'rgba(34, 20, 8, 0.34)';
        fctx.beginPath();
        fctx.ellipse(px + 2.5, py + 3.2, 6.2, 5.6, 0.2, 0, Math.PI * 2);
        fctx.fill();
        const pg = fctx.createRadialGradient(px - 2, py - 2, 0.8, px, py, 6.4);
        pg.addColorStop(0, '#f3dba0');
        pg.addColorStop(0.45, '#b8883a');
        pg.addColorStop(0.85, '#6b491c');
        pg.addColorStop(1, '#3e290d');
        fctx.fillStyle = pg;
        fctx.beginPath();
        fctx.arc(px, py, 6.2, 0, Math.PI * 2);
        fctx.fill();
        fctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
        fctx.lineWidth = 0.8;
        fctx.beginPath();
        fctx.arc(px - 1.5, py - 1.5, 2.2, 0, Math.PI * 1.4);
        fctx.stroke();
        fctx.restore();
      }
      el.appendChild(fg);
    }
  }

  registerSheetBlock('.block-postit', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const tilt = ((rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 1.05)).toFixed(2) + 'deg';
    el.style.setProperty('--block-tilt', tilt);

    // Envolve conteúdo em .block-postit__inner preservando eventos dos links/botões
    if (!el.querySelector(':scope > .block-postit__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-postit__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }

    el.addEventListener('mouseenter', () => {
      if (ctx.sfx && ctx.sfx.bookmarkHover) ctx.sfx.bookmarkHover('paper');
    });

    const draw = () => renderPostit(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #02 RECORTE DE PAPEL RASGADO + FITA CREPE (.block-torn)
     Bordas deckle rasgadas à mão com fiapo de celulose + quadriculado/kraft/pautado
     + tiras reais de fita crepe sobrepostas nos cantos ou topo!
     ========================================================================== */
  function renderTorn(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-torn__bg, :scope > .block-torn__tape').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 18;
    const W = w + pad * 2;
    const H = h + pad * 2;

    const isKraft = el.classList.contains('block-torn--kraft');
    const isRuled = el.classList.contains('block-torn--pautado');
    const tapeTop = el.classList.contains('block-torn--tape-top');

    const { canvas: bg, ctx } = createCanvas('block-torn__bg', W, H, -pad, -pad);
    const x0 = pad;
    const y0 = pad;
    const x1 = pad + w;
    const y1 = pad + h;

    // Constrói polígono rasgado à mão (topo levemente irregular, laterais e base com deckle real!)
    const pts = [];
    const topSteps = Math.max(12, Math.round(w / 14));
    for (let i = 0; i <= topSteps; i++) {
      const t = i / topSteps;
      pts.push([x0 + t * w, y0 + (rng() - 0.5) * 3.0]);
    }
    const sideSteps = Math.max(8, Math.round(h / 13));
    for (let i = 1; i <= sideSteps; i++) {
      const t = i / sideSteps;
      pts.push([x1 + (rng() - 0.5) * 4.2, y0 + t * h]);
    }
    for (let i = topSteps - 1; i >= 0; i--) {
      const t = i / topSteps;
      pts.push([x0 + t * w, y1 + (rng() - 0.5) * 5.4]);
    }
    for (let i = sideSteps - 1; i >= 1; i--) {
      const t = i / sideSteps;
      pts.push([x0 + (rng() - 0.5) * 4.2, y0 + t * h]);
    }

    function traceTorn(c) {
      c.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1])));
      c.closePath();
    }

    // 1. Sombra suave colada à folha
    ctx.save();
    ctx.shadowColor = 'rgba(38, 24, 10, 0.23)';
    ctx.shadowBlur = 5.5;
    ctx.shadowOffsetX = 1.2;
    ctx.shadowOffsetY = 2.6;
    const baseFill = isKraft ? '#d5b687' : isRuled ? '#f6efe0' : '#f7f3e6';
    ctx.fillStyle = baseFill;
    traceTorn(ctx);
    ctx.fill();
    ctx.restore();

    // 2. Conteúdo gráfico do papel recortado (quadriculado, kraft ou pautado!)
    ctx.save();
    traceTorn(ctx);
    ctx.clip();

    ctx.fillStyle = ctx.createPattern(getPaperGrainTile(), 'repeat');
    ctx.fillRect(x0 - 6, y0 - 6, w + 12, h + 12);

    if (isKraft) {
      // Fibras de papel pardo reciclado
      for (let i = 0; i < 48; i++) {
        const fx = x0 + rng() * w;
        const fy = y0 + rng() * h;
        const fl = 8 + rng() * 24;
        ctx.strokeStyle = rng() > 0.4 ? 'rgba(104, 68, 28, 0.10)' : 'rgba(244, 224, 190, 0.14)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + fl, fy + (rng() - 0.5) * 2.5);
        ctx.stroke();
      }
    } else if (isRuled) {
      // Linhas finas de bloco pautado
      ctx.strokeStyle = 'rgba(84, 122, 160, 0.22)';
      ctx.lineWidth = 0.8;
      for (let ly = y0 + 28; ly < y1 - 8; ly += 24) {
        ctx.beginPath();
        ctx.moveTo(x0 - 4, ly);
        ctx.lineTo(x1 + 4, ly);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(176, 68, 58, 0.24)';
      ctx.beginPath();
      ctx.moveTo(x0 + 26, y0 - 4);
      ctx.lineTo(x0 + 26, y1 + 4);
      ctx.stroke();
    } else {
      // Papel milimetrado / quadriculado de caderno de engenharia (16px!)
      const step = 16;
      for (let gx = x0 + step; gx < x1; gx += step) {
        const major = Math.round((gx - x0) / step) % 5 === 0;
        ctx.strokeStyle = major ? 'rgba(78, 118, 148, 0.22)' : 'rgba(88, 128, 158, 0.13)';
        ctx.lineWidth = major ? 0.85 : 0.6;
        ctx.beginPath();
        ctx.moveTo(gx, y0 - 4);
        ctx.lineTo(gx, y1 + 4);
        ctx.stroke();
      }
      for (let gy = y0 + step; gy < y1; gy += step) {
        const major = Math.round((gy - y0) / step) % 5 === 0;
        ctx.strokeStyle = major ? 'rgba(78, 118, 148, 0.22)' : 'rgba(88, 128, 158, 0.13)';
        ctx.lineWidth = major ? 0.85 : 0.6;
        ctx.beginPath();
        ctx.moveTo(x0 - 4, gy);
        ctx.lineTo(x1 + 4, gy);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 3. Fiapinho claro de celulose rasgada nas bordas deckle!
    ctx.save();
    ctx.strokeStyle = isKraft ? 'rgba(236, 212, 174, 0.65)' : 'rgba(255, 252, 244, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    traceTorn(ctx);
    ctx.stroke();
    ctx.strokeStyle = isKraft ? 'rgba(116, 80, 38, 0.26)' : 'rgba(154, 134, 102, 0.26)';
    ctx.lineWidth = 0.6;
    traceTorn(ctx);
    ctx.stroke();
    ctx.restore();

    el.insertBefore(bg, el.firstChild);

    // 4. Tiras de fita crepe reais sobrepostas nos cantos ou no topo!
    const { canvas: tape, ctx: tctx } = createCanvas('block-torn__tape', W, H, -pad, -pad);
    if (tapeTop) {
      drawMaskingTapeStrip(tctx, pad + w * 0.5, pad + 2, Math.min(82, w * 0.36), 19, (rng() - 0.5) * 0.08, rng);
    } else {
      drawMaskingTapeStrip(tctx, pad + 18, pad + 11, 56, 17, -0.58 + (rng() - 0.5) * 0.12, rng);
      drawMaskingTapeStrip(tctx, pad + w - 18, pad + h - 11, 54, 17, -0.52 + (rng() - 0.5) * 0.12, rng);
    }
    el.appendChild(tape);
  }

  registerSheetBlock('.block-torn', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const tilt = ((rng() > 0.5 ? 1 : -1) * (0.35 + rng() * 0.75)).toFixed(2) + 'deg';
    el.style.setProperty('--block-tilt', tilt);

    if (!el.querySelector(':scope > .block-torn__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-torn__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }

    const draw = () => renderTorn(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });

  /* ==========================================================================
     #03 FICHA PAUTADA DE BIBLIOTECA GRAMPEADA (.block-index-card)
     Cartão mais encorpado (marfim claro) com linha vermelha de cabeçalho medida
     dinamicamente + linhas azuis de 28px alinhadas ao texto e grampos metálicos!
     ========================================================================== */
  function renderIndexCard(el, seed) {
    if (el.offsetParent === null) return;
    el.querySelectorAll(':scope > .block-index-card__bg, :scope > .block-index-card__fg').forEach(c => c.remove());

    const w = Math.ceil(el.offsetWidth);
    const h = Math.ceil(el.offsetHeight);
    if (!w || !h) return;

    const rng = makeRng(seed);
    const pad = 16;
    const W = w + pad * 2;
    const H = h + pad * 2;

    const { canvas: bg, ctx } = createCanvas('block-index-card__bg', W, H, -pad, -pad);
    const x0 = pad;
    const y0 = pad;

    // Mede a altura real do cabeçalho e o início das linhas para nunca desalinhar!
    const headEl = el.querySelector('.index-card__head');
    const linesEl = el.querySelector('.index-card__lines');
    const innerTop = el.querySelector('.block-index-card__inner')?.offsetTop || 16;
    const headBottom = headEl ? (innerTop + headEl.offsetTop + headEl.offsetHeight) : 44;
    const headY = y0 + headBottom - 2;
    const linesStart = linesEl ? (y0 + innerTop + linesEl.offsetTop + 23) : (headY + 28);

    // 1. Sombra firme de cartão encorpado (200g)
    ctx.save();
    ctx.shadowColor = 'rgba(34, 22, 10, 0.24)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 1.4;
    ctx.shadowOffsetY = 3.0;
    const cg = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    cg.addColorStop(0, '#fbf7ea');
    cg.addColorStop(1, '#f3ebd4');
    ctx.fillStyle = cg;
    ctx.fillRect(x0, y0, w, h);
    ctx.restore();

    // 2. Textura de cartão + pauta clássica de ficha de arquivo
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();

    ctx.fillStyle = ctx.createPattern(getPaperGrainTile(), 'repeat');
    ctx.fillRect(x0, y0, w, h);

    const vig = ctx.createRadialGradient(x0 + w * 0.5, y0 + h * 0.5, Math.min(w, h) * 0.35, x0 + w * 0.5, y0 + h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(138, 102, 50, 0)');
    vig.addColorStop(1, 'rgba(138, 102, 50, 0.08)');
    ctx.fillStyle = vig;
    ctx.fillRect(x0, y0, w, h);

    // Linha dupla vermelha de cabeçalho sempre logo abaixo do título real!
    ctx.strokeStyle = 'rgba(178, 62, 54, 0.48)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x0, headY);
    ctx.lineTo(x0 + w, headY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(178, 62, 54, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x0, headY + 2.8);
    ctx.lineTo(x0 + w, headY + 2.8);
    ctx.stroke();

    // Linhas azuis pautadas a cada 28px casando com cada linha de Handlee!
    ctx.strokeStyle = 'rgba(84, 126, 168, 0.24)';
    ctx.lineWidth = 0.8;
    for (let ly = linesStart; ly < y0 + h - 6; ly += 28) {
      ctx.beginPath();
      ctx.moveTo(x0, ly);
      ctx.lineTo(x0 + w, ly);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(132, 108, 72, 0.36)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    ctx.restore();

    el.insertBefore(bg, el.firstChild);

    // 3. Grampos metálicos reais cravados na diagonal do canto superior (ou par horizontal)
    const { canvas: fg, ctx: fctx } = createCanvas('block-index-card__fg', W, H, -pad, -pad);
    if (el.classList.contains('block-index-card--pair')) {
      drawWireStaple(fctx, pad + 34, pad + 8, 22, -0.04);
      drawWireStaple(fctx, pad + w - 34, pad + 8, 22, 0.05);
    } else {
      drawWireStaple(fctx, pad + 18, pad + 14, 23, -0.68 + (rng() - 0.5) * 0.08);
    }
    el.appendChild(fg);
  }

  registerSheetBlock('.block-index-card', (el, ctx) => {
    const rng = makeRng(ctx.seed);
    const tilt = ((rng() > 0.5 ? 1 : -1) * (0.28 + rng() * 0.55)).toFixed(2) + 'deg';
    el.style.setProperty('--block-tilt', tilt);

    if (!el.querySelector(':scope > .block-index-card__inner')) {
      const inner = document.createElement('div');
      inner.className = 'block-index-card__inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }

    const draw = () => renderIndexCard(el, ctx.seed);
    scheduleMeasure(draw);
    ctx.onResize(draw);
  });
})(typeof window !== 'undefined' ? window : globalThis);
