/* Componente interativo: DeskProps (Objetos fotorrealistas flat-lay espalhados na mesa)
 *
 * Usa 4 recortes fotorrealistas .webp (~33 KB total, 0% WebGL/3D, 60fps constante):
 * - Borracha branca nua gasta com rabisco de caneta azul (topo-esquerda)
 * - Lápis escolar verde surrado Nº 2 · HB (pousado na margem esquerda; sai pro lado ao ativar!)
 * - Tira de papel rasgado Desfazer / Restaurar (aparece só depois de riscar/apagar)
 * - Dado d20 bordô marmorizado (lado direito; rola de verdade pela madeira com número em ouro velho!)
 * - Moeda antiga de bronze martelado (canto inferior-direito; liga/desliga sons táteis)
 *
 * Migração Astro: <DeskProps client:idle /> com os 4 .webp em public/assets/desk-props/ (ou importados).
 */
(function (global) {
  'use strict';

  const DEFAULT_ASSETS = {
    pencil: '../components/desk-props/assets/pencil.webp',
    eraser: '../components/desk-props/assets/eraser.webp',
    d20: '../components/desk-props/assets/d20.webp',
    coin: '../components/desk-props/assets/coin.webp'
  };

  function buildFaceSvg(value) {
    const isCrit = value === 20;
    const isFumble = value === 1;
    // Tom de latão/ouro velho combinando com os números gravados nas faces laterais da resina
    const gradTop = isCrit ? '#faeaac' : isFumble ? '#c9977e' : '#e6ca7d';
    const gradBot = isCrit ? '#c49228' : isFumble ? '#7d4d38' : '#a07c31';
    const numStr = String(value);
    const fontSize = numStr.length > 1 ? 14 : 15.5;

    // Estrelinha de 4 pontas no topo estreito do triângulo (20 natural); traço discreto na falha (1)
    const ornament = isCrit
      ? `<path d="M17 3.2 L17.85 5.4 L20.1 6.1 L17.85 6.8 L17 9 L16.15 6.8 L13.9 6.1 L16.15 5.4 Z" fill="#faeaac" opacity="0.92"/>`
      : isFumble
        ? `<path d="M13 24.4 L21 24.4" stroke="#b97b62" stroke-width="1.2" stroke-linecap="round" opacity="0.82"/>`
        : '';

    return `
      <svg viewBox="0 0 34 30" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="dp-d20-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${gradTop}"/>
            <stop offset="100%" stop-color="${gradBot}"/>
          </linearGradient>
        </defs>
        ${ornament}
        <text x="17" y="${isCrit ? 22.2 : 21.4}" text-anchor="middle"
              fill="url(#dp-d20-gold)" stroke="#24080d" stroke-width="0.55" paint-order="stroke"
              font-family="Lora, Georgia, serif" font-size="${fontSize}" font-weight="700"
              letter-spacing="-0.45">${numStr}</text>
      </svg>`;
  }

  function buildMarkup(assets) {
    return `
      <!-- 1. Borracha branca nua gasta com rabisco de BIC (topo-esquerda da madeira) -->
      <button class="desk-prop prop-eraser" type="button" data-prop="eraser" aria-pressed="false" aria-label="Ativar ou guardar a borracha">
        <span class="prop-tip" aria-hidden="true">Borracha · apaga só o lápis</span>
        <img src="${assets.eraser}" alt="" width="260" height="118" decoding="async">
      </button>

      <!-- 2. Tira contextual de papel Desfazer / Restaurar (oculta até haver risco) -->
      <div class="prop-undo-wrap" data-prop-undo-wrap>
        <button class="prop-paper-slip" type="button" data-prop="undo" disabled aria-label="Desfazer último traço">↩<span class="prop-paper-slip__txt"> Desfazer</span></button>
        <button class="prop-paper-slip prop-paper-slip--restore" type="button" data-prop="restore" aria-label="Restaurar folha e textos a lápis">↺<span class="prop-paper-slip__txt"> Restaurar</span></button>
      </div>

      <!-- 3. Lápis escolar verde surrado Nº 2 · HB (encostado na margem; desliza pro lado ao clicar!) -->
      <button class="desk-prop prop-pencil" type="button" data-prop="pencil" aria-pressed="false" aria-label="Ativar ou guardar o lápis">
        <span class="prop-tip" aria-hidden="true">Lápis Nº 2 · clicar p/ riscar</span>
        <img src="${assets.pencil}" alt="" width="49" height="560" decoding="async">
      </button>

      <!-- 4. Dado d20 bordô marmorizado (lado direito da mesa; rola pela madeira!) -->
      <div class="prop-d20-box" data-d20-box>
        <button class="desk-prop prop-d20" type="button" data-prop="d20" aria-label="Rolar dado d20 de RPG">
          <span class="prop-tip" aria-hidden="true">Dado d20 · clicar p/ rolar</span>
          <span class="prop-d20__body">
            <img src="${assets.d20}" alt="" width="191" height="220" decoding="async">
            <span class="prop-d20__face" data-d20-face>${buildFaceSvg(20)}</span>
          </span>
        </button>
        <span class="prop-d20-readout" data-d20-readout aria-live="polite"></span>
      </div>

      <!-- 5. Moeda antiga de bronze martelado (liga/desliga sons táteis) -->
      <button class="desk-prop prop-sfx" type="button" data-prop="sfx" aria-pressed="true" aria-label="Ligar ou silenciar sons táteis">
        <span class="prop-tip" aria-hidden="true">Sons táteis · ligados</span>
        <img src="${assets.coin}" alt="" width="156" height="160" decoding="async">
        <svg class="prop-sfx__engraving" viewBox="0 0 46 48" fill="none" aria-hidden="true">
          <path d="M14.5 20.5 H18 L23 16.2 V31.8 L18 27.5 H14.5 Z" fill="#2c1e0c" opacity="0.72"/>
          <g class="sfx-waves" stroke="#2c1e0c" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.72">
            <path d="M26.4 20 C28.2 21.8 28.2 26.2 26.4 28"/>
            <path d="M29.4 17.5 C32.2 20.4 32.2 27.6 29.4 30.5"/>
          </g>
          <line class="sfx-mute-slash" x1="12" y1="35" x2="34" y2="13" stroke="#751d14" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      </button>
    `;
  }

  function initDeskProps({ containerEl, pencilApi, sfx, assets, onRestore, onRoll }) {
    if (!containerEl) return null;
    const resolvedAssets = Object.assign({}, DEFAULT_ASSETS, assets || {});
    containerEl.innerHTML = buildMarkup(resolvedAssets);

    const btnPencil = containerEl.querySelector('[data-prop="pencil"]');
    const btnEraser = containerEl.querySelector('[data-prop="eraser"]');
    const undoWrap = containerEl.querySelector('[data-prop-undo-wrap]');
    const btnUndo = containerEl.querySelector('[data-prop="undo"]');
    const btnRestore = containerEl.querySelector('[data-prop="restore"]');
    const d20Box = containerEl.querySelector('[data-d20-box]');
    const btnD20 = containerEl.querySelector('[data-prop="d20"]');
    const d20Face = containerEl.querySelector('[data-d20-face]');
    const d20Readout = containerEl.querySelector('[data-d20-readout]');
    const btnSfx = containerEl.querySelector('[data-prop="sfx"]');

    const pencilTip = btnPencil.querySelector('.prop-tip');
    const eraserTip = btnEraser.querySelector('.prop-tip');
    const sfxTip = btnSfx.querySelector('.prop-tip');

    function syncToolState({ tool, canUndo }) {
      const pOn = tool === 'pencil';
      const eOn = tool === 'eraser';
      btnPencil.setAttribute('aria-pressed', String(pOn));
      btnEraser.setAttribute('aria-pressed', String(eOn));
      if (pencilTip) pencilTip.textContent = pOn ? 'Lápis ativo · Esc p/ devolver' : 'Lápis Nº 2 · clicar p/ riscar';
      if (eraserTip) eraserTip.textContent = eOn ? 'Borracha ativa · Esc p/ guardar' : 'Borracha · apaga só o lápis';

      btnUndo.disabled = !canUndo;
      undoWrap.classList.toggle('is-visible', Boolean(canUndo));
    }

    btnPencil.addEventListener('click', () => {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'pencil' ? 'off' : 'pencil';
      pencilApi.setTool(next);
      if (sfx && sfx.pencilTap) sfx.pencilTap();
    });

    btnEraser.addEventListener('click', () => {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'eraser' ? 'off' : 'eraser';
      pencilApi.setTool(next);
      if (sfx && sfx.eraserThud) sfx.eraserThud();
    });

    btnUndo.addEventListener('click', () => {
      if (pencilApi) pencilApi.undo();
      if (sfx && sfx.dogearHover) sfx.dogearHover();
    });

    btnRestore.addEventListener('click', () => {
      if (typeof onRestore === 'function') onRestore();
      else if (pencilApi) pencilApi.clear();
      if (sfx && sfx.pageTurn) sfx.pageTurn();
    });

    // Dado d20: rola de verdade pela madeira livre (0% WebGL) e pousa num ponto/ângulo novo!
    let rolling = false;
    let readoutTimer = 0;
    let curX = 0;
    let curY = 0;

    btnD20.addEventListener('click', () => {
      if (rolling) return;
      rolling = true;
      clearTimeout(readoutTimer);

      btnD20.classList.remove('is-rolling', 'is-crit', 'is-fumble');
      d20Readout.classList.remove('is-shown', 'is-crit', 'is-fumble');
      void btnD20.offsetWidth;

      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const result = Math.floor(Math.random() * 20) + 1;

      if (!reduced) {
        const isCompact = global.innerWidth <= 860;
        let nextX;
        let nextY;
        if (isCompact) {
          // No celular/painel estreito, dá um quique sutil ali mesmo sobre o papel sem encostar na borracha/moeda
          nextX = Math.round((Math.random() * 2 - 1) * 10);
          nextY = Math.round(-4 + Math.random() * 12);
          if (Math.hypot(nextX - curX, nextY - curY) < 8) {
            nextX = curX > 0 ? -9 : 9;
            nextY = curY > 3 ? -3 : 7;
          }
        } else {
          // No desktop, rola e quica pela borda direita da folha e madeira (nunca invade o texto!)
          nextX = Math.round(Math.random() * 62);
          nextY = Math.round(-26 + Math.random() * 124);
          if (Math.hypot(nextX - curX, nextY - curY) < 28) {
            nextY = curY > 30 ? -18 : 78;
            nextX = curX > 26 ? 2 : 48;
          }
        }
        curX = nextX;
        curY = nextY;
        const nextRot = Math.round((Math.random() * 2 - 1) * 28);
        d20Box.style.setProperty('--roll-x', curX + 'px');
        d20Box.style.setProperty('--roll-y', curY + 'px');
        btnD20.style.setProperty('--roll-rot', nextRot + 'deg');
        btnD20.classList.add('is-rolling');
      }

      if (sfx && sfx.diceRoll) sfx.diceRoll();

      function finishRoll() {
        rolling = false;
        btnD20.classList.remove('is-rolling');
        d20Face.innerHTML = buildFaceSvg(result);

        if (result === 20) {
          btnD20.classList.add('is-crit');
          d20Readout.textContent = '20 · Crítico!';
          d20Readout.classList.add('is-crit');
        } else if (result === 1) {
          btnD20.classList.add('is-fumble');
          d20Readout.textContent = '1 · Falha crítica...';
          d20Readout.classList.add('is-fumble');
        } else {
          d20Readout.textContent = `Rolou ${result}`;
        }
        d20Readout.classList.add('is-shown');
        if (typeof onRoll === 'function') onRoll(result);

        readoutTimer = setTimeout(() => {
          if (global.innerWidth <= 860) {
            d20Readout.classList.remove('is-shown');
          }
        }, 2800);
      }

      if (reduced) {
        finishRoll();
        return;
      }

      const start = performance.now();
      const duration = 520;
      let lastSwap = 0;
      function tick(now) {
        const elapsed = now - start;
        if (elapsed >= duration) {
          finishRoll();
          return;
        }
        const step = 42 + (elapsed / duration) * 95;
        if (now - lastSwap >= step) {
          lastSwap = now;
          d20Face.innerHTML = buildFaceSvg(Math.floor(Math.random() * 20) + 1);
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });

    // Moeda antiga de bronze: liga/desliga sons táteis
    btnSfx.addEventListener('click', () => {
      if (!sfx) return;
      const next = !sfx.isEnabled();
      sfx.setEnabled(next);
      btnSfx.setAttribute('aria-pressed', String(next));
      if (sfxTip) sfxTip.textContent = next ? 'Sons táteis · ligados' : 'Sons táteis · silenciados';
      if (next && sfx.brassClick) sfx.brassClick();
    });

    return {
      syncToolState
    };
  }

  global.initDeskProps = initDeskProps;
})(typeof window !== 'undefined' ? window : globalThis);
