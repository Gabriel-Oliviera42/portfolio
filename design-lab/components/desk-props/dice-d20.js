/* Subcomponente reutilizável: DiceD20 (Dado d20 de RPG com física de quiques 2.5D)
 *
 * Física de corpo rígido leve em requestAnimationFrame (0% WebGL, 60fps constante):
 * - Lançamento com gravidade real (4 quiques desacelerando), curva de rolagem e atrito
 * - Separação real entre sombra no papel e dado no ar (z > 0 escala o dado e afasta/suaviza a sombra)
 * - Áudio sincronizado (sfx.diceBounce) disparado no frame exato de cada impacto
 * - Troca de faces durante o giro + micro-assentamento final + efeito especial no 20 e no 1
 *
 * Uso isolado em qualquer página (e migração 1:1 para <DiceD20 /> em React):
 *   const d20 = window.createDiceD20({
 *     mountEl,
 *     sfx,
 *     asset,
 *     initialValue: 20,
 *     getRollBounds() { return { minX: 0, maxX: 60, minY: -26, maxY: 96 }; },
 *     onRoll(value) {}
 *   });
 *   d20.roll();       // rola aleatoriamente (1..20)
 *   d20.roll(20);     // rola forçando resultado (útil p/ testes ou eventos)
 *   d20.resetPosition();
 */
(function (global) {
  'use strict';

  const DEFAULT_ASSET = '../components/desk-props/assets/d20.webp';

  function buildFaceSvg(value) {
    const isCrit = value === 20;
    const isFumble = value === 1;
    // Tom de latão/ouro velho combinando com os números gravados nas faces laterais da resina
    const gradTop = isCrit ? '#faeaac' : isFumble ? '#c9977e' : '#e6ca7d';
    const gradBot = isCrit ? '#c49228' : isFumble ? '#7d4d38' : '#a07c31';
    const numStr = String(value);
    const fontSize = numStr.length > 1 ? 14 : 15.5;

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

  function defaultBounds() {
    if (global.innerWidth <= 860) {
      return { minX: -12, maxX: 10, minY: -5, maxY: 12, autoHideReadout: true };
    }
    return { minX: 0, maxX: 62, minY: -26, maxY: 98, autoHideReadout: false };
  }

  function createDiceD20(opts) {
    const {
      mountEl,
      sfx = null,
      asset = DEFAULT_ASSET,
      initialValue = 20,
      getRollBounds = defaultBounds,
      onRoll = null
    } = opts || {};

    if (!mountEl) return null;

    let rolling = false;
    let rafId = 0;
    let readoutTimer = 0;
    let curX = 0;
    let curY = 0;
    let curRot = -13;
    let lastValue = initialValue;

    const slot = document.createElement('div');
    slot.className = 'd20-slot';
    slot.setAttribute('data-d20-slot', '');
    slot.innerHTML = `
      <div class="d20-mover" data-d20-mover>
        <span class="d20-shadow" aria-hidden="true"></span>
        <div class="d20-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <button class="desk-prop d20-prop" type="button" data-prop="d20" aria-label="Rolar dado d20 de RPG">
          <span class="prop-tip" aria-hidden="true">Dado d20 · clicar p/ rolar</span>
          <span class="d20-prop__die">
            <img src="${asset}" alt="" width="191" height="220" decoding="async">
            <span class="d20-prop__glint" aria-hidden="true"></span>
            <span class="d20-prop__face" data-d20-face>${buildFaceSvg(initialValue)}</span>
          </span>
        </button>
        <span class="d20-readout" data-d20-readout aria-live="polite"></span>
      </div>
    `;

    mountEl.appendChild(slot);

    const moverEl = slot.querySelector('[data-d20-mover]');
    const shadowEl = slot.querySelector('.d20-shadow');
    const sparksEl = slot.querySelector('.d20-sparks');
    const btn = slot.querySelector('.d20-prop');
    const dieEl = slot.querySelector('.d20-prop__die');
    const glintEl = slot.querySelector('.d20-prop__glint');
    const faceEl = slot.querySelector('[data-d20-face]');
    const readoutEl = slot.querySelector('[data-d20-readout]');

    function applyPose(x, y, z, rotDeg, tiltX, tiltY, glintAmt) {
      moverEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      btn.style.setProperty('--roll-rot', rotDeg.toFixed(1) + 'deg');

      const liftScale = 1 + z * 0.42;
      const liftY = -z * 16;
      dieEl.style.transform =
        `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${liftScale.toFixed(3)}) ` +
        `rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`;

      // Sombra no plano da folha se afasta e enfraquece conforme z sobe
      const shX = 2 + z * 22;
      const shY = 4 + z * 28;
      const shScale = Math.max(0.68, 0.96 - z * 0.2);
      const shOpacity = Math.max(0.18, 0.72 - z * 0.42);
      shadowEl.style.transform = `translate3d(${shX.toFixed(1)}px, ${shY.toFixed(1)}px, 0) scale(${shScale.toFixed(3)})`;
      shadowEl.style.opacity = shOpacity.toFixed(3);

      glintEl.style.opacity = glintAmt.toFixed(3);
      if (glintAmt > 0.01) {
        const shift = Math.sin(rotDeg * Math.PI / 90) * 28;
        glintEl.style.transform = `translateX(${shift.toFixed(1)}%)`;
      }
    }

    function randomOtherFace(avoid) {
      let v = Math.floor(Math.random() * 20) + 1;
      if (v === avoid) v = (v % 20) + 1;
      return v;
    }

    function roll(forcedValue) {
      if (rolling) return;
      rolling = true;
      clearTimeout(readoutTimer);
      if (rafId) cancelAnimationFrame(rafId);

      btn.classList.remove('is-rolling', 'is-crit', 'is-fumble');
      sparksEl.classList.remove('is-burst');
      readoutEl.classList.remove('is-shown', 'is-crit', 'is-fumble');
      void btn.offsetWidth;

      const result = typeof forcedValue === 'number'
        ? Math.max(1, Math.min(20, Math.round(forcedValue)))
        : Math.floor(Math.random() * 20) + 1;
      lastValue = result;

      const bounds = Object.assign({ minX: 0, maxX: 60, minY: -24, maxY: 94, autoHideReadout: false }, getRollBounds() || {});
      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function finish(finalX, finalY, finalRot) {
        rolling = false;
        curX = finalX;
        curY = finalY;
        curRot = finalRot;
        btn.classList.remove('is-rolling');
        applyPose(curX, curY, 0, curRot, 0, 0, 0);
        faceEl.innerHTML = buildFaceSvg(result);

        if (result === 20) {
          btn.classList.add('is-crit');
          sparksEl.classList.add('is-burst');
          readoutEl.textContent = '20 · Crítico!';
          readoutEl.classList.add('is-crit');
          if (sfx && typeof sfx.diceCrit === 'function') sfx.diceCrit();
        } else if (result === 1) {
          btn.classList.add('is-fumble');
          readoutEl.textContent = '1 · Falha crítica...';
          readoutEl.classList.add('is-fumble');
          if (sfx && typeof sfx.diceFumble === 'function') sfx.diceFumble();
        } else {
          readoutEl.textContent = `Rolou ${result}`;
        }

        readoutEl.classList.add('is-shown');
        if (typeof onRoll === 'function') onRoll(result);

        if (bounds.autoHideReadout) {
          readoutTimer = setTimeout(() => {
            readoutEl.classList.remove('is-shown');
          }, 2900);
        }
      }

      if (reduced) {
        if (sfx && typeof sfx.diceBounce === 'function') sfx.diceBounce(0.7);
        finish(curX, curY, curRot);
        return;
      }

      // Escolhe destino com deslocamento nítido dentro da área livre configurada
      const spanX = bounds.maxX - bounds.minX;
      const spanY = bounds.maxY - bounds.minY;
      let targetX = bounds.minX + Math.random() * spanX;
      let targetY = bounds.minY + Math.random() * spanY;
      const minDist = Math.min(28, Math.hypot(spanX, spanY) * 0.42);
      if (Math.hypot(targetX - curX, targetY - curY) < minDist) {
        targetX = curX > (bounds.minX + bounds.maxX) * 0.5 ? bounds.minX + spanX * 0.16 : bounds.maxX - spanX * 0.16;
        targetY = curY > (bounds.minY + bounds.maxY) * 0.5 ? bounds.minY + spanY * 0.16 : bounds.maxY - spanY * 0.16;
      }

      // Curvatura natural da trajetória (não desliza em linha reta robótica)
      const dx = targetX - curX;
      const dy = targetY - curY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const arcBend = (Math.random() > 0.5 ? 1 : -1) * Math.min(22, dist * 0.28 + 5);
      const perpX = -dy / dist;
      const perpY = dx / dist;

      // Direção do giro (horário ou anti-horário) + ângulo de pouso natural
      const spinDir = Math.random() > 0.5 ? 1 : -1;
      const finalRot = Math.round((Math.random() * 2 - 1) * 26);
      const totalSpin = spinDir * (540 + Math.random() * 260) + (finalRot - curRot);

      // Física vertical real: gravidade + 4 quiques decrescentes sincronizados com áudio
      const startX = curX;
      const startY = curY;
      const startRot = curRot;
      const G = 27.5;
      let z = 0.02;
      let vz = 6.9; // altura inicial do arremesso (~0.86)
      let bounceCount = 0;
      let shownFace = lastValue;
      let lastSwapTime = 0;
      let settleStart = 0;

      const rollDuration = 780; // tempo da trajetória horizontal + giro
      const settleDuration = 160; // micro-balanço final do icosaedro ao assentar
      const t0 = performance.now();
      let prevTime = t0;

      btn.classList.add('is-rolling');

      // Leve som de saída da mão/arremesso
      if (sfx && typeof sfx.diceBounce === 'function') sfx.diceBounce(0.32);

      function tick(now) {
        const dt = Math.min(0.032, Math.max(0.004, (now - prevTime) / 1000));
        prevTime = now;
        const elapsed = now - t0;

        // 1. Fase de rolagem & quiques físicos
        if (!settleStart) {
          vz -= G * dt;
          z += vz * dt;

          if (z <= 0) {
            z = 0;
            const impact = Math.abs(vz);
            bounceCount += 1;

            if (impact > 1.25 && bounceCount <= 4) {
              const intensity = Math.min(1, impact / 6.8);
              if (sfx && typeof sfx.diceBounce === 'function') sfx.diceBounce(intensity);

              // A cada impacto, troca a face do dado (e no 3º/4º já assenta no resultado final!)
              if (bounceCount >= 3 || intensity < 0.28) {
                shownFace = result;
              } else {
                shownFace = randomOtherFace(shownFace);
              }
              faceEl.innerHTML = buildFaceSvg(shownFace);
              lastSwapTime = now;

              // Restituição decrescente (resina sobre papel/madeira)
              const restitution = bounceCount === 1 ? 0.54 : bounceCount === 2 ? 0.46 : 0.34;
              vz = impact * restitution;
            } else {
              // Parou de quicar: inicia o micro-assentamento final na face sorteada
              vz = 0;
              z = 0;
              settleStart = now;
              if (shownFace !== result) {
                shownFace = result;
                faceEl.innerHTML = buildFaceSvg(result);
              }
              if (sfx && typeof sfx.diceBounce === 'function') sfx.diceBounce(0.16);
            }
          }

          // Progresso horizontal e de giro com desaceleração natural por atrito
          const u = Math.min(1, elapsed / rollDuration);
          const easeMove = 1 - Math.pow(1 - u, 2.35);
          const easeSpin = 1 - Math.pow(1 - u, 2.15);

          const x = startX + dx * easeMove + perpX * arcBend * Math.sin(u * Math.PI);
          const y = startY + dy * easeMove + perpY * arcBend * Math.sin(u * Math.PI);
          const rot = startRot + totalSpin * easeSpin;

          // Troca visual intermediária no ar enquanto gira rápido no início
          if (u < 0.68 && now - lastSwapTime > 72 + u * 85) {
            lastSwapTime = now;
            shownFace = randomOtherFace(shownFace);
            faceEl.innerHTML = buildFaceSvg(shownFace);
          }

          // Inclinação 2.5D de tombamento poliédrico proporcional à altura + velocidade angular
          const spinSpeedFactor = Math.max(0, 1 - u);
          const tiltAmp = (10 + z * 24) * spinSpeedFactor;
          const phase = elapsed * 0.022 * spinDir;
          const tiltX = Math.sin(phase) * tiltAmp;
          const tiltY = Math.cos(phase * 1.28) * tiltAmp;
          const glintAmt = Math.min(0.75, spinSpeedFactor * 0.65 + z * 0.35);

          applyPose(x, y, Math.min(1.05, z), rot, tiltX, tiltY, glintAmt);

          if (elapsed >= rollDuration + 120 && !settleStart) {
            settleStart = now;
          }
          rafId = requestAnimationFrame(tick);
          return;
        }

        // 2. Fase de assentamento (damped polyhedral micro-rocking de 160ms até parar 100%)
        const su = Math.min(1, (now - settleStart) / settleDuration);
        const damp = Math.exp(-su * 4.5);
        const rock = Math.sin(su * Math.PI * 3) * 4.2 * damp;
        const tiltSettle = Math.cos(su * Math.PI * 2.5) * 6 * damp;

        applyPose(targetX, targetY, 0, finalRot + rock, tiltSettle, -tiltSettle * 0.6, 0.14 * damp);

        if (su < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          finish(targetX, targetY, finalRot);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    function onClick() {
      roll();
    }
    btn.addEventListener('click', onClick);

    return {
      el: slot,
      button: btn,
      roll,
      getLastValue() {
        return lastValue;
      },
      resetPosition() {
        curX = 0;
        curY = 0;
        curRot = -13;
        applyPose(0, 0, 0, curRot, 0, 0, 0);
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        clearTimeout(readoutTimer);
        btn.removeEventListener('click', onClick);
        slot.remove();
      }
    };
  }

  global.createDiceD20 = createDiceD20;
})(typeof window !== 'undefined' ? window : globalThis);
