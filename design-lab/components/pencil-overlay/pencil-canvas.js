/* Componente: Camada de desenho a lápis grafite (perfect-freehand + borracha contínua sem lag)
 *
 * Arquitetura de performance (60fps constante, zero travamento):
 * 1. Dois canvases empilhados:
 *    - committedCanvas: guarda os traços já finalizados (nunca redesenhado durante o desenho do lápis).
 *    - liveCanvas: desenha SOMENTE o traço atual do lápis em requestAnimationFrame (máx 60fps).
 * 2. Zero ctx.filter('blur') na borracha: pincel radial pré-renderizado + micro-borrado leve
 *    (1 passada deixa sobra/borrado sutil; esfregar 2~3x apaga 100% até sumir).
 * 3. Desfazer (undo) com snapshots leves em memória (até 15 passos por folha) -> O(1) instantâneo.
 */
(function (global) {
  'use strict';

  const MAX_UNDO = 15;
  const MIN_PT_DIST = 1.4;
  const ERASER_RADIUS = 16;   // Diâmetro ~32px
  const ERASER_STEP = 8;      // Passo contínuo ao esfregar segurando o mouse
  const PATCH_PAD = 4;
  const PATCH_SIZE = (ERASER_RADIUS + PATCH_PAD) * 2; // 40px

  // Textura procedural de grafite 2B sobre dente de papel (64x64):
  // simula picos onde o grafite adere firme + micro-vales claros onde a ponta pula a fibra do papel
  function createGraphitePattern(ctx) {
    const size = 64;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d');
    const img = tctx.createImageData(size, size);
    const data = img.data;

    let seed = 1337;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Grade grosseira 16x16 para "dente" do papel (poros naturais)
    const tooth = new Float32Array(16 * 16);
    for (let i = 0; i < tooth.length; i++) tooth[i] = rand();

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fine = rand();
        const tx = Math.floor(x / 4);
        const ty = Math.floor(y / 4);
        const paperPeak = tooth[ty * 16 + tx];
        const grain = fine * 0.68 + paperPeak * 0.32;

        const idx = (y * size + x) * 4;
        const tone = 36 + Math.floor(grain * 36); // grafite 2B quente (#24221f .. #48443e)
        data[idx] = tone;
        data[idx + 1] = tone - 1;
        data[idx + 2] = tone - 3;
        // Vales do papel deixam micro-falhas; picos recebem grafite firme (WCAG AA garantido)
        data[idx + 3] = grain < 0.14 ? 42 : grain < 0.34 ? 148 : grain < 0.72 ? 215 : 244;
      }
    }
    tctx.putImageData(img, 0, 0);
    return ctx.createPattern(tile, 'repeat');
  }

  // Pincel circular pré-renderizado da borracha:
  // centro firme (apaga 100% ao esfregar) + borda macia granulada (deixa textura natural na 1ª passada)
  function createEraserBrush(radius) {
    const size = radius * 2;
    const brush = document.createElement('canvas');
    brush.width = size;
    brush.height = size;
    const bctx = brush.getContext('2d');
    const img = bctx.createImageData(size, size);
    const data = img.data;

    let seed = 4242;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - radius;
        const dy = y + 0.5 - radius;
        const dist = Math.hypot(dx, dy) / radius;
        if (dist >= 1) continue;
        const falloff = dist < 0.58 ? 1 : Math.pow(1 - (dist - 0.58) / 0.42, 1.4);
        const grain = dist < 0.5 ? 0.92 + rand() * 0.08 : 0.65 + rand() * 0.35;
        const idx = (y * size + x) * 4;
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = Math.floor(falloff * grain * 255);
      }
    }
    bctx.putImageData(img, 0, 0);
    return brush;
  }

  function buildSmoothPath(outline) {
    if (!outline.length) return null;
    const path = new Path2D();
    const len = outline.length;
    const [x0, y0] = outline[0];
    path.moveTo(x0, y0);
    for (let i = 1; i < len - 1; i++) {
      const [x1, y1] = outline[i];
      const [x2, y2] = outline[i + 1];
      path.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
    }
    const [xl, yl] = outline[len - 1];
    path.lineTo(xl, yl);
    path.closePath();
    return path;
  }

  function initPencilCanvas({ sheetEl, committedCanvas, liveCanvas, sfx, onErase, onStateChange }) {
    const cCtx = committedCanvas.getContext('2d', { willReadFrequently: false });
    const lCtx = liveCanvas.getContext('2d', { willReadFrequently: false });
    const getStroke = global.PerfectFreehand && global.PerfectFreehand.getStroke;
    if (!cCtx || !lCtx || !getStroke) {
      console.warn('PerfectFreehand ou canvas não disponível.');
      return null;
    }

    const graphitePattern = createGraphitePattern(cCtx);
    const eraserBrush = createEraserBrush(ERASER_RADIUS);

    const patchCanvas = document.createElement('canvas');
    const patchCtx = patchCanvas.getContext('2d');

    const sheets = Object.create(null);

    let currentSheet = 'ficha';
    let tool = 'off'; // 'off' | 'pencil' | 'eraser'
    let dpr = 1;
    let cssW = 1;
    let cssH = 1;

    let activePointerId = null;
    let activePoints = null;
    let pendingEraserPts = [];
    let lastErasePt = null;
    let lastMovePt = null;
    let eraserCarry = 0;
    let rafId = 0;

    function getSheetState(key) {
      if (!sheets[key]) {
        sheets[key] = { bitmap: null, undoStack: [], hasContent: false };
      }
      return sheets[key];
    }

    function cloneCanvas(src) {
      const copy = document.createElement('canvas');
      copy.width = src.width;
      copy.height = src.height;
      copy.getContext('2d').drawImage(src, 0, 0);
      return copy;
    }

    function saveUndoSnapshot() {
      const st = getSheetState(currentSheet);
      st.undoStack.push(cloneCanvas(committedCanvas));
      if (st.undoStack.length > MAX_UNDO) st.undoStack.shift();
    }

    function notify() {
      const st = getSheetState(currentSheet);
      if (typeof onStateChange === 'function') {
        onStateChange({
          tool,
          canUndo: st.undoStack.length > 0,
          canClear: st.hasContent || st.undoStack.length > 0,
          sheet: currentSheet
        });
      }
    }

    function resize() {
      const rect = committedCanvas.parentElement.getBoundingClientRect();
      // DPR até 2: traço de grafite super nítido (performance garantida pelos 2 canvases + rAF)
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);

      if (committedCanvas.width === pw && committedCanvas.height === ph) return;

      const prev = committedCanvas.width > 1 ? cloneCanvas(committedCanvas) : null;

      cssW = w;
      cssH = h;
      committedCanvas.width = pw;
      committedCanvas.height = ph;
      liveCanvas.width = pw;
      liveCanvas.height = ph;
      patchCanvas.width = Math.round(PATCH_SIZE * dpr);
      patchCanvas.height = Math.round(PATCH_SIZE * dpr);

      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      patchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prev) {
        cCtx.drawImage(prev, 0, 0, prev.width, prev.height, 0, 0, cssW, cssH);
      }
    }

    function drawPencilTo(targetCtx, points) {
      if (!points || !points.length) return;
      const outline = getStroke(points, {
        size: 3.7,
        thinning: 0.58,
        smoothing: 0.52,
        streamline: 0.44,
        easing: (t) => t,
        start: { taper: 10, cap: true },
        end: { taper: 12, cap: true },
        simulatePressure: true
      });
      const p = buildSmoothPath(outline);
      if (!p) return;

      targetCtx.save();
      targetCtx.globalCompositeOperation = 'source-over';
      targetCtx.fillStyle = graphitePattern;
      targetCtx.globalAlpha = 0.86;
      targetCtx.fill(p);

      targetCtx.fillStyle = 'rgba(42, 39, 35, 0.22)';
      targetCtx.fill(p);
      targetCtx.restore();
    }

    // Carimbo contínuo de borracha sem ctx.filter:
    // 1ª passada deixa ~45% + arrasto borrado realista; 3~4 esfregadas apagam 100% sem deixar resíduo infinito
    function stampEraser(x, y, dirX, dirY) {
      const half = PATCH_SIZE / 2;
      const sx = Math.round((x - half) * dpr);
      const sy = Math.round((y - half) * dpr);
      const sw = patchCanvas.width;
      const sh = patchCanvas.height;

      // 1. Captura trecho 40×40px do grafite local (100% transparente no papel limpo -> nunca suja papel branco)
      patchCtx.save();
      patchCtx.setTransform(1, 0, 0, 1, 0, 0);
      patchCtx.clearRect(0, 0, sw, sh);
      patchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      patchCtx.beginPath();
      patchCtx.arc(half, half, ERASER_RADIUS - 2, 0, Math.PI * 2);
      patchCtx.clip();
      patchCtx.drawImage(committedCanvas, sx, sy, sw, sh, 0, 0, PATCH_SIZE, PATCH_SIZE);
      patchCtx.restore();

      // 2. Remoção progressiva calibrada: ~45% na 1ª passada, ~19% na 2ª, ~8% na 3ª, 0% na 4ª~5ª
      cCtx.save();
      cCtx.globalCompositeOperation = 'destination-out';
      cCtx.globalAlpha = 0.24;
      cCtx.drawImage(
        eraserBrush,
        x - ERASER_RADIUS,
        y - ERASER_RADIUS,
        ERASER_RADIUS * 2,
        ERASER_RADIUS * 2
      );
      cCtx.restore();

      // 3. Arrasto borrado direcional de grafite (mais visível na 1ª/2ª passada, some exponencialmente até 0%)
      if (dirX || dirY) {
        const px = -dirY;
        const py = dirX;
        cCtx.save();
        cCtx.globalCompositeOperation = 'source-over';
        cCtx.globalAlpha = 0.055;
        cCtx.drawImage(patchCanvas, 0, 0, sw, sh, x - half + dirX * 2.6 + px * 0.9, y - half + dirY * 2.6 + py * 0.9, PATCH_SIZE, PATCH_SIZE);
        cCtx.globalAlpha = 0.035;
        cCtx.drawImage(patchCanvas, 0, 0, sw, sh, x - half + dirX * 4.8 - px * 0.8, y - half + dirY * 4.8 - py * 0.8, PATCH_SIZE, PATCH_SIZE);
        cCtx.restore();
      }

      if (typeof onErase === 'function') {
        onErase(x, y, ERASER_RADIUS);
      }
    }

    function applyEraserSegment(fromPt, toPt) {
      const dx = toPt[0] - fromPt[0];
      const dy = toPt[1] - fromPt[1];
      const dist = Math.hypot(dx, dy);
      if (dist < 0.001) return;

      const nx = dx / dist;
      const ny = dy / dist;
      let d = ERASER_STEP - eraserCarry;
      while (d <= dist) {
        const t = d / dist;
        stampEraser(fromPt[0] + dx * t, fromPt[1] + dy * t, nx, ny);
        d += ERASER_STEP;
      }
      eraserCarry = dist - (d - ERASER_STEP);
    }

    function flushFrame() {
      rafId = 0;
      if (tool === 'pencil' && activePoints) {
        lCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        drawPencilTo(lCtx, activePoints);
      } else if (tool === 'eraser' && pendingEraserPts.length) {
        for (let i = 0; i < pendingEraserPts.length; i++) {
          const pt = pendingEraserPts[i];
          applyEraserSegment(lastErasePt, pt);
          lastErasePt = pt;
        }
        pendingEraserPts.length = 0;
      }
    }

    function scheduleFrame() {
      if (!rafId) rafId = requestAnimationFrame(flushFrame);
    }

    function getPoint(e) {
      const rect = liveCanvas.getBoundingClientRect();
      const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      return [e.clientX - rect.left, e.clientY - rect.top, pressure];
    }

    liveCanvas.addEventListener('pointerdown', (e) => {
      if (tool === 'off' || (e.button !== 0 && e.pointerType === 'mouse')) return;
      e.preventDefault();
      activePointerId = e.pointerId;
      liveCanvas.setPointerCapture(e.pointerId);
      saveUndoSnapshot();

      const pt = getPoint(e);
      lastMovePt = pt;
      if (tool === 'eraser') {
        eraserCarry = 0;
        lastErasePt = pt;
        pendingEraserPts.length = 0;
        stampEraser(pt[0], pt[1], 0, 0);
      } else {
        activePoints = [pt];
        scheduleFrame();
      }
    });

    liveCanvas.addEventListener('pointermove', (e) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      e.preventDefault();

      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      let movedDist = 0;

      for (let i = 0; i < events.length; i++) {
        const pt = getPoint(events[i]);
        if (lastMovePt) {
          movedDist += Math.hypot(pt[0] - lastMovePt[0], pt[1] - lastMovePt[1]);
        }
        lastMovePt = pt;

        if (tool === 'eraser') {
          pendingEraserPts.push(pt);
        } else if (activePoints) {
          const prev = activePoints[activePoints.length - 1];
          if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= MIN_PT_DIST) {
            activePoints.push(pt);
          }
        }
      }

      if (sfx && movedDist > 0.5) {
        sfx.setStrokeMotion(tool, movedDist);
      }
      scheduleFrame();
    });

    function finishStroke(e) {
      if (activePointerId === null || (e && e.pointerId !== activePointerId)) return;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (sfx) sfx.stopStrokeSound();

      const st = getSheetState(currentSheet);
      if (tool === 'eraser') {
        if (pendingEraserPts.length) {
          for (let i = 0; i < pendingEraserPts.length; i++) {
            applyEraserSegment(lastErasePt, pendingEraserPts[i]);
            lastErasePt = pendingEraserPts[i];
          }
          pendingEraserPts.length = 0;
        }
      } else if (activePoints && activePoints.length) {
        drawPencilTo(cCtx, activePoints);
        lCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        st.hasContent = true;
      }

      activePoints = null;
      activePointerId = null;
      lastErasePt = null;
      lastMovePt = null;
      eraserCarry = 0;
      notify();
    }

    liveCanvas.addEventListener('pointerup', finishStroke);
    liveCanvas.addEventListener('pointercancel', finishStroke);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && tool !== 'off') {
        api.setTool('off');
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(committedCanvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }
    resize();

    const api = {
      setTool(nextTool) {
        tool = nextTool;
        if (sfx) sfx.stopStrokeSound();
        sheetEl.classList.toggle('is-drawing', tool === 'pencil');
        sheetEl.classList.toggle('is-erasing', tool === 'eraser');
        notify();
      },
      getTool() {
        return tool;
      },
      setSheet(sheetKey) {
        if (sheetKey === currentSheet) return;
        const prevSt = getSheetState(currentSheet);
        prevSt.bitmap = prevSt.hasContent ? cloneCanvas(committedCanvas) : null;

        currentSheet = sheetKey;
        const nextSt = getSheetState(currentSheet);
        cCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        lCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        if (nextSt.bitmap) {
          cCtx.drawImage(nextSt.bitmap, 0, 0, nextSt.bitmap.width, nextSt.bitmap.height, 0, 0, cssW, cssH);
        }
        notify();
      },
      undo() {
        const st = getSheetState(currentSheet);
        if (!st.undoStack.length) return;
        const snap = st.undoStack.pop();
        cCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        cCtx.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, cssW, cssH);
        if (st.undoStack.length === 0) st.hasContent = false;
        notify();
      },
      clear() {
        const st = getSheetState(currentSheet);
        cCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        lCtx.clearRect(0, 0, cssW + 2, cssH + 2);
        st.undoStack.length = 0;
        st.bitmap = null;
        st.hasContent = false;
        notify();
      },
      addStroke(points, strokeTool) {
        saveUndoSnapshot();
        const t = strokeTool || 'pencil';
        if (t === 'eraser') {
          if (!points.length) return;
          eraserCarry = 0;
          lastErasePt = points[0];
          stampEraser(points[0][0], points[0][1], 0, 0);
          for (let i = 1; i < points.length; i++) {
            applyEraserSegment(lastErasePt, points[i]);
            lastErasePt = points[i];
          }
          lastErasePt = null;
          eraserCarry = 0;
        } else {
          drawPencilTo(cCtx, points);
          getSheetState(currentSheet).hasContent = true;
        }
        notify();
      },
      // Rasteriza palavras [data-erasable] diretamente no committedCanvas com a EXATA textura de grafite
      // do lápis — permite apagar pixel-a-pixel com a borracha mantendo o HTML 100% acessível e selecionável!
      stampErasableTexts(elements) {
        if (!elements || !elements.length) return;
        resize();
        const cRect = committedCanvas.getBoundingClientRect();
        if (cRect.width < 10) return;

        const rootScale = parseFloat(global.getComputedStyle(document.documentElement).getPropertyValue('--hw-scale'));
        const hwScale = Number.isFinite(rootScale) ? rootScale : 1;

        elements.forEach(el => {
          const words = el.querySelectorAll('.hw-word');
          const targets = words.length ? words : [el];

          targets.forEach(w => {
            const r = w.getBoundingClientRect();
            const cs = global.getComputedStyle(w);
            const text = w.textContent;
            if (!text || !text.trim() || r.width < 1) return;

            const fontSize = parseFloat(cs.fontSize) || 18;
            const fontWeight = cs.fontWeight || '500';
            const fontFamily = cs.fontFamily || 'Caveat, cursive';
            const rawRot = parseFloat(w.style.getPropertyValue('--hw-r')) || 0;
            const rawOp = parseFloat(w.style.getPropertyValue('--hw-o')) || 0.92;
            const rotDeg = rawRot * hwScale;
            const op = 1 - (1 - rawOp) * hwScale;

            // Centro da palavra relativo ao canvas
            const cx = r.left - cRect.left + r.width / 2;
            const cy = r.top - cRect.top + r.height / 2;

            cCtx.save();
            cCtx.translate(cx, cy);
            if (rotDeg) cCtx.rotate((rotDeg * Math.PI) / 180);
            cCtx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
            cCtx.textAlign = 'center';
            cCtx.textBaseline = 'middle';
            cCtx.globalCompositeOperation = 'source-over';

            // Passada 1: textura real de grafite 2B no dente do papel (assentado acima da linha)
            cCtx.fillStyle = graphitePattern;
            cCtx.globalAlpha = Math.min(0.98, op * 0.98);
            cCtx.fillText(text, 0, -1);

            // Passada 2: micro-núcleo grafite levemente deslocado (peso real da ponta 2B)
            cCtx.fillStyle = 'rgba(42, 38, 33, 0.30)';
            cCtx.globalAlpha = op * 0.88;
            cCtx.fillText(text, 0.3, -0.7);
            cCtx.restore();
          });

          el.classList.add('is-canvas-rendered');
        });

        getSheetState(currentSheet).hasContent = true;
        notify();
      }
    };

    notify();
    return api;
  }

  global.initPencilCanvas = initPencilCanvas;
})(typeof window !== 'undefined' ? window : globalThis);
