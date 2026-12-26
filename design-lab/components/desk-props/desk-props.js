/* Componente interativo: DeskProps (Objetos táteis sobre a mesa)
 *
 * Monta e conecta os objetos físicos na mesa (sem botões genéricos de UI):
 * - Lápis Grafite 2B -> liga/desliga o lápis no pencilApi
 * - Borracha real    -> liga/desliga a borracha no pencilApi
 * - Tira de papel    -> Desfazer / Restaurar (aparece só quando há riscos/apagamentos)
 * - Dado d20 2D      -> rolagem leve de 1..20 com som de madeira e reação para 20 / 1
 * - Moeda de latão   -> liga/desliga sons táteis (paper-sfx)
 *
 * Migração Astro: <DeskProps client:idle /> (integrado à ilha do PencilOverlay).
 */
(function (global) {
  'use strict';

  const MARKUP = `
    <button class="desk-prop prop-pencil is-tool" type="button" data-prop="pencil" aria-pressed="false" aria-label="Ativar ou guardar o lápis 2B">
      <span class="prop-tip" aria-hidden="true">Lápis 2B · clicar p/ riscar</span>
      <svg viewBox="0 0 44 218" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="dp-wood-tip" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#f0d9b2"/>
            <stop offset="52%" stop-color="#d7b480"/>
            <stop offset="100%" stop-color="#ad8651"/>
          </linearGradient>
          <linearGradient id="dp-ferrule" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#d8c088"/>
            <stop offset="28%" stop-color="#f2dfb2"/>
            <stop offset="68%" stop-color="#9e854f"/>
            <stop offset="100%" stop-color="#6c582e"/>
          </linearGradient>
          <linearGradient id="dp-cap-eraser" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#e3a498"/>
            <stop offset="55%" stop-color="#cc8174"/>
            <stop offset="100%" stop-color="#9e594d"/>
          </linearGradient>
        </defs>

        <!-- Borrachinha gasta no topo -->
        <path d="M12 20 V9 C12 4.5 16 2.5 22 2.5 C28 2.5 32 4.5 32 9 V20 Z" fill="url(#dp-cap-eraser)"/>
        <path d="M14 9 C16 6.5 24 6 29 7.5" stroke="#f5cfc7" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>

        <!-- Virola metálica de latão com frisos -->
        <rect x="11.2" y="19" width="21.6" height="22" rx="1.2" fill="url(#dp-ferrule)"/>
        <line x1="11.5" y1="24" x2="32.5" y2="24" stroke="#5b4924" stroke-width="1.2" opacity="0.65"/>
        <line x1="11.5" y1="25.2" x2="32.5" y2="25.2" stroke="#fff3d2" stroke-width="0.7" opacity="0.55"/>
        <line x1="11.5" y1="30" x2="32.5" y2="30" stroke="#5b4924" stroke-width="1.2" opacity="0.65"/>
        <line x1="11.5" y1="31.2" x2="32.5" y2="31.2" stroke="#fff3d2" stroke-width="0.7" opacity="0.55"/>
        <line x1="11.5" y1="36" x2="32.5" y2="36" stroke="#5b4924" stroke-width="1.2" opacity="0.65"/>

        <!-- Corpo hexagonal em 3 facetas (dá volume real sem 3D!) -->
        <path d="M11.5 41 H17.5 V171 Q14.5 168 11.5 171 Z" fill="#e5b855"/>
        <path d="M17.5 41 H26.5 V171 Q22 167.5 17.5 171 Z" fill="#c9932c"/>
        <path d="M26.5 41 H32.5 V171 Q29.5 168 26.5 171 Z" fill="#9a6b1b"/>
        <!-- Frisos sutis das arestas hexagonais -->
        <line x1="17.5" y1="41" x2="17.5" y2="170" stroke="#f6d88b" stroke-width="0.8" opacity="0.55"/>
        <line x1="26.5" y1="41" x2="26.5" y2="170" stroke="#785112" stroke-width="0.8" opacity="0.5"/>
        <!-- Carimbo discreto 2B no corpo -->
        <text x="22" y="108" text-anchor="middle" fill="#4f360c" font-family="IBM Plex Mono, monospace" font-size="6.8" font-weight="700" letter-spacing="1.2" opacity="0.72" transform="rotate(-90 22 108)">GRAFITE · 2B</text>

        <!-- Cone de madeira cedro apontada -->
        <path d="M11.5 171 Q14.5 168 17.5 171 Q22 167.5 26.5 171 Q29.5 168 32.5 171 L24.6 202 H19.4 Z" fill="url(#dp-wood-tip)"/>
        <path d="M18.2 173 L20.8 198 M24.8 172 L23.4 198" stroke="#9e7642" stroke-width="0.65" opacity="0.38"/>

        <!-- Ponta de grafite 2B com leve brilho -->
        <path d="M19.4 202 L24.6 202 L22 215.5 Z" fill="#2c2925"/>
        <path d="M20.4 202 L21.7 213.5 L21.2 202 Z" fill="#6b655c" opacity="0.6"/>
      </svg>
    </button>

    <button class="desk-prop prop-eraser is-tool" type="button" data-prop="eraser" aria-pressed="false" aria-label="Ativar ou guardar a borracha">
      <span class="prop-tip" aria-hidden="true">Borracha · apaga só o lápis</span>
      <svg viewBox="0 0 88 54" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="dp-rubber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f4eee1"/>
            <stop offset="65%" stop-color="#e4dac5"/>
            <stop offset="100%" stop-color="#cfc2a8"/>
          </linearGradient>
          <linearGradient id="dp-sleeve" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2e4561"/>
            <stop offset="50%" stop-color="#22354c"/>
            <stop offset="100%" stop-color="#172436"/>
          </linearGradient>
          <radialGradient id="dp-graphite-smudge" cx="0.78" cy="0.32" r="0.48">
            <stop offset="0%" stop-color="#3c3832" stop-opacity="0.42"/>
            <stop offset="55%" stop-color="#4e4941" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="#4e4941" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <!-- Bloco de borracha macia com canto superior direito gasto/arredondado de uso real -->
        <path d="M8 7 H73 C81 7 85 13 84.5 22 C84 35 82 47 74 47 H8 C5 47 3.5 45 3.5 42 V12 C3.5 9 5 7 8 7 Z"
              fill="url(#dp-rubber)" stroke="#b8ab92" stroke-width="0.9"/>
        <!-- Mancha realista de grafite no canto gasto da borracha -->
        <path d="M55 7 H73 C81 7 85 13 84.5 22 C84 33 82 44 74 47 H55 Z" fill="url(#dp-graphite-smudge)"/>
        <!-- Relevo chanfrado sutil na face da borracha -->
        <path d="M55 11 H73 C77.5 11 80 15 79.8 22" stroke="#fffdf7" stroke-width="1" opacity="0.55" stroke-linecap="round"/>

        <!-- Cinta de papel cartão vintage envolvendo 62% da borracha -->
        <rect x="4" y="6" width="51" height="42" rx="2.5" fill="url(#dp-sleeve)" stroke="#121d2b" stroke-width="0.8"/>
        <rect x="7" y="9.5" width="45" height="35" rx="1.2" stroke="#d9be83" stroke-width="0.7" opacity="0.52"/>
        <!-- Rótulo sutil impresso na cinta -->
        <text x="29.5" y="25.5" text-anchor="middle" fill="#ede0c2" font-family="Lora, Georgia, serif" font-size="8.2" font-weight="700" letter-spacing="0.8" opacity="0.9">MACIA</text>
        <text x="29.5" y="36" text-anchor="middle" fill="#c7b285" font-family="IBM Plex Mono, monospace" font-size="5.6" letter-spacing="1.1" opacity="0.85">SOFT · 2B</text>
        <!-- Sombra leve onde a borracha sai de dentro da cinta -->
        <rect x="55" y="7" width="3.2" height="40" fill="#18120c" opacity="0.16"/>
      </svg>
    </button>

    <div class="prop-undo-wrap" data-prop-undo-wrap>
      <button class="prop-paper-slip" type="button" data-prop="undo" disabled aria-label="Desfazer último traço">↩ Desfazer</button>
      <button class="prop-paper-slip prop-paper-slip--restore" type="button" data-prop="restore" aria-label="Restaurar folha e textos a lápis">↺ Restaurar</button>
    </div>

    <div class="prop-d20-box">
      <button class="desk-prop prop-d20" type="button" data-prop="d20" aria-label="Rolar dado d20 de RPG">
        <span class="prop-tip" aria-hidden="true">Dado d20 · rolar sorte</span>
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <!-- Silhueta hexagonal externa com facetas planas sombreadas (efeito top-down 2D real) -->
          <polygon points="32,3 57,17.5 32,12" fill="#efe4cc"/>
          <polygon points="32,3 7,17.5 32,12" fill="#e5d6b7"/>
          <polygon points="7,17.5 7,46.5 14.5,43.5" fill="#cbb68e"/>
          <polygon points="57,17.5 57,46.5 49.5,43.5" fill="#bfa77c"/>
          <polygon points="7,46.5 32,61 14.5,43.5" fill="#aa9267"/>
          <polygon points="57,46.5 32,61 49.5,43.5" fill="#9a8257"/>

          <!-- Facetas adjacentes à face central -->
          <polygon points="32,12 7,17.5 14.5,43.5" fill="#dac9a6"/>
          <polygon points="32,12 57,17.5 49.5,43.5" fill="#ceba94"/>
          <polygon points="14.5,43.5 49.5,43.5 32,61" fill="#b49c72"/>

          <!-- Face triangular central (topo voltado para o leitor) -->
          <polygon points="32,12 49.5,43.5 14.5,43.5" fill="#f3e8d0"/>

          <!-- Arestas sutis gravadas -->
          <path d="M32,3 L57,17.5 L57,46.5 L32,61 L7,46.5 L7,17.5 Z" stroke="#6f5b3a" stroke-width="1.15" stroke-linejoin="round"/>
          <path d="M32,12 L49.5,43.5 L14.5,43.5 Z M32,3 L32,12 M7,17.5 L32,12 M57,17.5 L32,12 M7,17.5 L14.5,43.5 M57,17.5 L49.5,43.5 M7,46.5 L14.5,43.5 M57,46.5 L49.5,43.5 M32,61 L14.5,43.5 M32,61 L49.5,43.5"
                stroke="#856e48" stroke-width="0.8" stroke-linejoin="round" opacity="0.72"/>
          <!-- Brilho sutil na aresta superior -->
          <path d="M7,17.5 L32,3 L57,17.5" stroke="#fffaf0" stroke-width="0.9" opacity="0.55"/>

          <!-- Número gravado na face superior -->
          <text x="32" y="36.5" text-anchor="middle" fill="#2c2116" font-family="Lora, Georgia, serif" font-size="14.5" font-weight="700" data-d20-num>20</text>
        </svg>
      </button>
      <span class="prop-d20-readout" data-d20-readout aria-live="polite"></span>
    </div>

    <button class="desk-prop prop-sfx" type="button" data-prop="sfx" aria-pressed="true" aria-label="Ligar ou silenciar sons táteis">
      <span class="prop-tip" aria-hidden="true">Sons táteis · ligados</span>
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="dp-brass" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0%" stop-color="#e8cf8e"/>
            <stop offset="55%" stop-color="#ba9852"/>
            <stop offset="100%" stop-color="#7c6028"/>
          </radialGradient>
        </defs>
        <circle cx="22" cy="22" r="19" fill="url(#dp-brass)" stroke="#5c461b" stroke-width="1.2"/>
        <circle cx="22" cy="22" r="15.5" stroke="#f5e3b0" stroke-width="0.7" stroke-dasharray="2 1.8" opacity="0.55"/>
        <!-- Ícone minimalista de som gravado em baixo-relevo -->
        <path d="M13 19 H16.5 L21.5 14.8 V29.2 L16.5 25 H13 Z" fill="#3a2a0f" opacity="0.88"/>
        <g class="sfx-waves" stroke="#3a2a0f" stroke-width="1.7" stroke-linecap="round" fill="none" opacity="0.88">
          <path d="M25 18.2 C26.8 19.8 26.8 24.2 25 25.8"/>
          <path d="M28.2 15.6 C31.2 18.6 31.2 25.4 28.2 28.4"/>
        </g>
        <line class="sfx-mute-slash" x1="12" y1="32" x2="32" y2="12" stroke="#6b1d14" stroke-width="2.3" stroke-linecap="round"/>
      </svg>
    </button>
  `;

  function initDeskProps({ containerEl, pencilApi, sfx, onRestore, onRoll }) {
    if (!containerEl) return null;
    containerEl.innerHTML = MARKUP;

    const btnPencil = containerEl.querySelector('[data-prop="pencil"]');
    const btnEraser = containerEl.querySelector('[data-prop="eraser"]');
    const undoWrap = containerEl.querySelector('[data-prop-undo-wrap]');
    const btnUndo = containerEl.querySelector('[data-prop="undo"]');
    const btnRestore = containerEl.querySelector('[data-prop="restore"]');
    const btnD20 = containerEl.querySelector('[data-prop="d20"]');
    const d20Num = containerEl.querySelector('[data-d20-num]');
    const d20Readout = containerEl.querySelector('[data-d20-readout]');
    const btnSfx = containerEl.querySelector('[data-prop="sfx"]');

    const pencilTip = btnPencil.querySelector('.prop-tip');
    const eraserTip = btnEraser.querySelector('.prop-tip');
    const sfxTip = btnSfx.querySelector('.prop-tip');

    function triggerNudge(el) {
      el.classList.remove('is-nudge');
      void el.offsetWidth;
      el.classList.add('is-nudge');
    }

    function syncToolState({ tool, canUndo }) {
      const pOn = tool === 'pencil';
      const eOn = tool === 'eraser';
      btnPencil.setAttribute('aria-pressed', String(pOn));
      btnEraser.setAttribute('aria-pressed', String(eOn));
      if (pencilTip) pencilTip.textContent = pOn ? 'Lápis ativo · Esc p/ guardar' : 'Lápis 2B · clicar p/ riscar';
      if (eraserTip) eraserTip.textContent = eOn ? 'Borracha ativa · Esc p/ guardar' : 'Borracha · apaga só o lápis';

      btnUndo.disabled = !canUndo;
      undoWrap.classList.toggle('is-visible', Boolean(canUndo));
    }

    btnPencil.addEventListener('click', () => {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'pencil' ? 'off' : 'pencil';
      pencilApi.setTool(next);
      if (next === 'pencil') triggerNudge(btnPencil);
      if (sfx && sfx.pencilTap) sfx.pencilTap();
    });

    btnEraser.addEventListener('click', () => {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'eraser' ? 'off' : 'eraser';
      pencilApi.setTool(next);
      if (next === 'eraser') triggerNudge(btnEraser);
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

    // Dado d20: rolagem 2D leve (0% 3D) com som de madeira e reação para 20 natural / 1
    let rolling = false;
    let readoutTimer = 0;

    btnD20.addEventListener('click', () => {
      if (rolling) return;
      rolling = true;
      clearTimeout(readoutTimer);

      btnD20.classList.remove('is-rolling', 'is-crit', 'is-fumble');
      d20Readout.classList.remove('is-shown', 'is-crit', 'is-fumble');
      void btnD20.offsetWidth;
      btnD20.classList.add('is-rolling');
      if (sfx && sfx.diceRoll) sfx.diceRoll();

      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const result = Math.floor(Math.random() * 20) + 1;

      function finishRoll() {
        rolling = false;
        btnD20.classList.remove('is-rolling');
        d20Num.textContent = String(result);

        if (result === 20) {
          btnD20.classList.add('is-crit');
          d20Readout.textContent = '20 · Crítico!';
          d20Readout.classList.add('is-crit');
        } else if (result === 1) {
          btnD20.classList.add('is-fumble');
          d20Readout.textContent = '1 · Falha...';
          d20Readout.classList.add('is-fumble');
        } else {
          d20Readout.textContent = `Rolou ${result}`;
        }
        d20Readout.classList.add('is-shown');
        if (typeof onRoll === 'function') onRoll(result);

        // No mobile (onde o readout flutua acima da doca), recolhe suavemente após 2.6s
        readoutTimer = setTimeout(() => {
          if (global.innerWidth <= 1120) {
            d20Readout.classList.remove('is-shown');
          }
        }, 2600);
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
        // Troca os números desacelerando conforme o dado perde força
        const step = 42 + (elapsed / duration) * 95;
        if (now - lastSwap >= step) {
          lastSwap = now;
          d20Num.textContent = String(Math.floor(Math.random() * 20) + 1);
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });

    // Moeda de latão: liga/desliga sons táteis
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
