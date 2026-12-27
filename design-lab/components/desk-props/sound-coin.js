/* Subcomponente reutilizável: SoundCoin (Moeda de D&D dupla-face para Som Tátil)
 *
 * API limpa para uso em qualquer página ou migração 1:1 para React (<SoundCoin />):
 *   const coin = window.createSoundCoin({
 *     mountEl,                 // elemento container onde a moeda será montada
 *     sfx,                     // instância de createPaperSfx() (opcional)
 *     assetOn,                 // caminho do .webp da face "Som Ligado" (ouro/bronze D&D)
 *     assetOff,                // caminho do .webp da face "Som Silenciado" (ferro oxidado D&D)
 *     initialEnabled: true,    // estado inicial caso sfx não seja passado
 *     onChange(enabled) {}     // callback ao virar a moeda
 *   });
 *   coin.flip();               // vira a moeda programaticamente
 *   coin.setEnabled(bool);     // sincroniza estado visual sem som
 *   coin.destroy();
 */
(function (global) {
  'use strict';

  const DEFAULT_ON = '../components/desk-props/assets/coin-sound-on.webp';
  const DEFAULT_OFF = '../components/desk-props/assets/coin-sound-off.webp';

  function createSoundCoin(opts) {
    const {
      mountEl,
      sfx = null,
      assetOn = DEFAULT_ON,
      assetOff = DEFAULT_OFF,
      initialEnabled = true,
      onChange = null
    } = opts || {};

    if (!mountEl) return null;

    let enabled = sfx && typeof sfx.isEnabled === 'function' ? sfx.isEnabled() : Boolean(initialEnabled);
    let flipping = false;
    let rafId = 0;
    // Mantém ângulo cumulativo (múltiplo de 180°) para sempre girar pra frente (0 -> 540 -> 1080...)
    let currentDeg = enabled ? 0 : 180;

    const slot = document.createElement('div');
    slot.className = 'sound-coin-slot';
    slot.setAttribute('data-sound-coin', '');
    slot.innerHTML = `
      <span class="sound-coin__shadow" aria-hidden="true"></span>
      <button class="desk-prop sound-coin" type="button" data-prop="sfx" aria-pressed="${enabled}" aria-label="${enabled ? 'Silenciar sons táteis (virar moeda)' : 'Ativar sons táteis (virar moeda)'}">
        <span class="prop-tip" aria-hidden="true">${enabled ? 'Som ligado · clicar p/ virar' : 'Som silenciado · clicar p/ virar'}</span>
        <span class="sound-coin__stage">
          <span class="sound-coin__rotor">
            <span class="sound-coin__rim" aria-hidden="true"></span>
            <span class="sound-coin__face sound-coin__face--on">
              <img src="${assetOn}" alt="" width="168" height="168" decoding="async">
              <span class="sound-coin__glint" aria-hidden="true"></span>
            </span>
            <span class="sound-coin__face sound-coin__face--off">
              <img src="${assetOff}" alt="" width="168" height="168" decoding="async">
              <span class="sound-coin__glint" aria-hidden="true"></span>
            </span>
          </span>
        </span>
      </button>
    `;

    mountEl.appendChild(slot);

    const shadowEl = slot.querySelector('.sound-coin__shadow');
    const btn = slot.querySelector('.sound-coin');
    const tipEl = slot.querySelector('.prop-tip');
    const rotorEl = slot.querySelector('.sound-coin__rotor');
    const glints = Array.from(slot.querySelectorAll('.sound-coin__glint'));

    function applyRestingState() {
      rotorEl.style.transform = `translateY(0px) scale(1) rotateY(${currentDeg}deg)`;
      shadowEl.style.transform = 'translate(2px, 4px) scale(1)';
      shadowEl.style.opacity = '0.72';
      glints.forEach(g => { g.style.opacity = '0'; });
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Silenciar sons táteis (virar moeda)' : 'Ativar sons táteis (virar moeda)');
      if (tipEl) tipEl.textContent = enabled ? 'Som ligado · clicar p/ virar' : 'Som silenciado · clicar p/ virar';
    }

    applyRestingState();

    function flip() {
      if (flipping) return;
      const nextEnabled = !enabled;
      enabled = nextEnabled;

      // Dispara som metálico realista de moeda virando (mesmo ao ir para mudo, como confirmação tátil antes de silenciar)
      if (sfx) {
        if (typeof sfx.coinFlip === 'function') sfx.coinFlip(nextEnabled);
        else if (nextEnabled && typeof sfx.brassClick === 'function') sfx.brassClick();
        if (typeof sfx.setEnabled === 'function') sfx.setEnabled(nextEnabled);
      }

      if (typeof onChange === 'function') onChange(nextEnabled);

      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const startDeg = currentDeg;
      // 1,5 voltas completas (540°) para frente: sempre aterrissa exatamente na face oposta!
      const targetDeg = startDeg + 540;

      if (reduced) {
        currentDeg = nextEnabled ? 0 : 180;
        applyRestingState();
        return;
      }

      flipping = true;
      btn.classList.add('is-flipping');
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Silenciar sons táteis (virar moeda)' : 'Ativar sons táteis (virar moeda)');
      if (tipEl) tipEl.textContent = enabled ? 'Som ligado · clicar p/ virar' : 'Som silenciado · clicar p/ virar';

      const duration = 580; // ms (pouso exato em ~440ms + micro-assentamento até 580ms)
      const landFrac = 0.76;
      const t0 = performance.now();

      function tick(now) {
        const u = Math.min(1, (now - t0) / duration);

        if (u < landFrac) {
          // Fase aérea: arco parabólico para cima + giro suave desacelerando + sombra afastada
          const p = u / landFrac; // 0..1
          const easeSpin = 1 - Math.pow(1 - p, 2.05);
          const deg = startDeg + (targetDeg - startDeg) * easeSpin;
          // Arco vertical (0 -> 1 -> 0) com leve tempo de flutuação no topo
          const z = Math.sin(p * Math.PI);
          const liftY = -z * 26;
          const scale = 1 + z * 0.44;
          // Leve inclinação no eixo X para o giro parecer jogado com o polegar
          const wobbleX = Math.sin(p * Math.PI * 2) * 14;

          rotorEl.style.transform = `translateY(${liftY.toFixed(2)}px) scale(${scale.toFixed(3)}) rotateX(${wobbleX.toFixed(1)}deg) rotateY(${deg.toFixed(1)}deg)`;
          shadowEl.style.transform = `translate(${(2 + z * 16).toFixed(1)}px, ${(4 + z * 22).toFixed(1)}px) scale(${(1 - z * 0.16).toFixed(3)})`;
          shadowEl.style.opacity = (0.72 - z * 0.44).toFixed(3);

          // Brilho especular metálico quando a face cruza o ângulo da luminária (~30°-55°)
          const mod = ((deg % 180) + 180) % 180;
          const glintAmt = Math.max(0, 1 - Math.abs(mod - 42) / 36) * 0.72;
          const glintShift = ((mod - 42) / 36) * 24;
          glints.forEach(g => {
            g.style.opacity = glintAmt.toFixed(3);
            g.style.transform = `translateX(${glintShift.toFixed(1)}%)`;
          });
        } else {
          // Fase de pouso (76%..100%): micro-quique e assentamento metálico no papel
          const s = (u - landFrac) / (1 - landFrac); // 0..1
          const settleZ = Math.sin(s * Math.PI) * 0.1 * (1 - s * 0.5);
          const tilt = Math.sin(s * Math.PI * 2.5) * 9 * (1 - s);
          rotorEl.style.transform = `translateY(${(-settleZ * 18).toFixed(2)}px) scale(${(1 + settleZ * 0.22).toFixed(3)}) rotateX(${tilt.toFixed(1)}deg) rotateY(${targetDeg}deg)`;
          shadowEl.style.transform = `translate(${(2 + settleZ * 10).toFixed(1)}px, ${(4 + settleZ * 14).toFixed(1)}px) scale(${(1 - settleZ * 0.08).toFixed(3)})`;
          shadowEl.style.opacity = (0.72 - settleZ * 0.25).toFixed(3);
          glints.forEach(g => { g.style.opacity = '0'; });
        }

        if (u < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          flipping = false;
          // Normaliza para 0° ou 180° sem salto visual (mod 360)
          currentDeg = nextEnabled ? 0 : 180;
          btn.classList.remove('is-flipping');
          applyRestingState();
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    function onClick() {
      flip();
    }
    btn.addEventListener('click', onClick);

    return {
      el: slot,
      button: btn,
      flip,
      isEnabled() {
        return enabled;
      },
      setEnabled(next) {
        enabled = Boolean(next);
        currentDeg = enabled ? 0 : 180;
        if (!flipping) applyRestingState();
      },
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        btn.removeEventListener('click', onClick);
        slot.remove();
      }
    };
  }

  global.createSoundCoin = createSoundCoin;
})(typeof window !== 'undefined' ? window : globalThis);
