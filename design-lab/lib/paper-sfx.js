/* Componente independente: Sons táteis sutis via Web Audio API (zero arquivos MP3 externos)
 *
 * Sons incluídos:
 * - clip():        estalo metálico curto e suave do clipe de papel
 * - pageTurn():    farfalhar seco de virar folha de caderno
 * - dogearHover(): micro-dobrinha quase sussurrada ao encostar na orelha
 * - dogearFlick(): pequeno estalo de papel ao clicar na orelha dobrada
 * - setStrokeMotion(tool, speed): som contínuo de grafite riscando ou borracha esfregando,
 *   controlado pela velocidade do mouse (silencia instantaneamente ao parar)
 */
(function (global) {
  'use strict';

  function createPaperSfx() {
    let ctx = null;
    let noiseBuffer = null;
    let enabled = true;

    // Nós contínuos para lápis/borracha
    let strokeSource = null;
    let strokeFilter = null;
    let strokeGain = null;
    let strokeStopTimer = 0;

    function ensureContext() {
      if (!enabled) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        // Buffer reutilizável de 2 segundos de ruído branco suave
        const length = ctx.sampleRate * 2;
        noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          // Mistura leve com ruído rosa para soar orgânico (menos chiado digital)
          last = (last + 0.08 * white) / 1.08;
          data[i] = white * 0.65 + last * 1.4;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playNoiseBurst({ duration, freqStart, freqEnd, q, peakGain, attack }) {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const offset = Math.random() * Math.max(0.1, noiseBuffer.duration - duration - 0.05);

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(q || 1.2, now);
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
      }

      const gain = c.createGain();
      const atk = Math.min(attack || 0.015, duration * 0.4);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);

      src.start(now, offset, duration + 0.02);
      src.stop(now + duration + 0.03);
    }

    function clip() {
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;

      // Dois modos metálicos curtos (som fino de arame de aço tocando no papel)
      [2580, 4120].forEach((freq, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq + (Math.random() * 120 - 60), now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.055);

        const vol = i === 0 ? 0.045 : 0.025;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.065);
      });

      // Micro-toque no papel junto com o metal
      playNoiseBurst({ duration: 0.035, freqStart: 2200, freqEnd: 1400, q: 1.5, peakGain: 0.035, attack: 0.004 });
    }

    function pageTurn() {
      // Farfalhar seco de virar uma folha de caderno
      playNoiseBurst({ duration: 0.21, freqStart: 950, freqEnd: 2350, q: 0.95, peakGain: 0.068, attack: 0.03 });
      setTimeout(() => {
        playNoiseBurst({ duration: 0.11, freqStart: 1700, freqEnd: 780, q: 1.1, peakGain: 0.036, attack: 0.015 });
      }, 85);
    }

    function dogearHover() {
      playNoiseBurst({ duration: 0.065, freqStart: 2100, freqEnd: 1550, q: 1.4, peakGain: 0.026, attack: 0.01 });
    }

    function dogearFlick() {
      playNoiseBurst({ duration: 0.11, freqStart: 1600, freqEnd: 2600, q: 1.3, peakGain: 0.06, attack: 0.008 });
    }

    function ensureStrokeLoop() {
      const c = ensureContext();
      if (!c) return null;
      if (!strokeSource) {
        strokeSource = c.createBufferSource();
        strokeSource.buffer = noiseBuffer;
        strokeSource.loop = true;

        strokeFilter = c.createBiquadFilter();
        strokeFilter.type = 'bandpass';
        strokeFilter.frequency.value = 1800;
        strokeFilter.Q.value = 1.6;

        strokeGain = c.createGain();
        strokeGain.gain.value = 0.0001;

        strokeSource.connect(strokeFilter);
        strokeFilter.connect(strokeGain);
        strokeGain.connect(c.destination);
        strokeSource.start();
      }
      return c;
    }

    function stopStrokeSound() {
      if (strokeStopTimer) {
        clearTimeout(strokeStopTimer);
        strokeStopTimer = 0;
      }
      if (ctx && strokeGain) {
        const now = ctx.currentTime;
        strokeGain.gain.cancelScheduledValues(now);
        strokeGain.gain.setTargetAtTime(0.0001, now, 0.025);
      }
    }

    function setStrokeMotion(tool, speedPxPerFrame) {
      if (!enabled || tool === 'off') {
        stopStrokeSound();
        return;
      }
      const c = ensureStrokeLoop();
      if (!c) return;

      const now = c.currentTime;
      const clamped = Math.min(1, Math.max(0, speedPxPerFrame / 28));

      if (tool === 'pencil') {
        // Risco fino e seco de grafite no papel
        strokeFilter.Q.setTargetAtTime(2.0, now, 0.03);
        strokeFilter.frequency.setTargetAtTime(1650 + clamped * 1150, now, 0.03);
        strokeGain.gain.setTargetAtTime(0.012 + clamped * 0.042, now, 0.02);
      } else if (tool === 'eraser') {
        // Fricção mais grave e abafada de borracha no papel
        strokeFilter.Q.setTargetAtTime(1.3, now, 0.03);
        strokeFilter.frequency.setTargetAtTime(420 + clamped * 340, now, 0.03);
        strokeGain.gain.setTargetAtTime(0.022 + clamped * 0.068, now, 0.02);
      }

      // Se o mouse parar de mexer por 75ms, silencia suavemente
      if (strokeStopTimer) clearTimeout(strokeStopTimer);
      strokeStopTimer = setTimeout(stopStrokeSound, 75);
    }

    function bookmarkHover(material) {
      if (material === 'fabric' || material === 'leather') {
        playNoiseBurst({ duration: 0.055, freqStart: 700, freqEnd: 1100, q: 1.0, peakGain: 0.018, attack: 0.012 });
      } else if (material === 'metal') {
        playNoiseBurst({ duration: 0.04, freqStart: 2800, freqEnd: 1900, q: 1.8, peakGain: 0.02, attack: 0.005 });
      } else {
        playNoiseBurst({ duration: 0.045, freqStart: 1900, freqEnd: 1400, q: 1.3, peakGain: 0.018, attack: 0.008 });
      }
    }

    function bookmarkClick(material) {
      if (material === 'metal') {
        clip();
        pageTurn();
      } else if (material === 'fabric' || material === 'leather') {
        playNoiseBurst({ duration: 0.14, freqStart: 620, freqEnd: 1250, q: 0.9, peakGain: 0.048, attack: 0.02 });
      } else {
        pageTurn();
      }
    }

    function pencilTap() {
      // Toque leve e seco de madeira de lápis na mesa
      playNoiseBurst({ duration: 0.042, freqStart: 1250, freqEnd: 720, q: 2.1, peakGain: 0.04, attack: 0.004 });
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.036);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    function eraserThud() {
      // Toque macio e abafado de borracha na madeira
      playNoiseBurst({ duration: 0.06, freqStart: 420, freqEnd: 210, q: 1.1, peakGain: 0.045, attack: 0.008 });
    }

    function brassClick() {
      // Clique abafado de moeda/latão fosco na mesa
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      [1820, 3140].forEach((f, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.05);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.016, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      });
    }

    function coinFlip(toEnabled) {
      // Som metálico realista de moeda de D&D girando no ar e pousando no papel
      // (toca mesmo ao virar para o lado silenciado como confirmação tátil antes de mutar)
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const now = ctx.currentTime;
      // 1. "Tlim" agudo do polegar lançando a moeda de metal (ouro mais brilhante, ferro mais grave)
      const partials = toEnabled ? [2940, 4480, 6220] : [2180, 3360, 4640];
      partials.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.992, now + 0.34);
        const peak = (idx === 0 ? 0.036 : idx === 1 ? 0.02 : 0.01) * (toEnabled ? 1 : 0.78);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (0.28 - idx * 0.05));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      });

      // 2. Pouso metálico abafado sobre o papel no final do giro (~430ms) + micro-assentamento (~485ms)
      [0.43, 0.485].forEach((offset, step) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const baseF = (toEnabled ? 1980 : 1480) + step * 320;
        osc.frequency.setValueAtTime(baseF, t);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.72, t + 0.055);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(step === 0 ? 0.028 : 0.014, t + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.07);
      });
    }

    function diceBounce(intensity) {
      // Quique individual de resina sobre papel/madeira, chamado no frame exato de cada impacto
      if (!enabled) return;
      const lvl = Math.min(1, Math.max(0.14, intensity == null ? 0.65 : intensity));
      const freq = 1120 + (1 - lvl) * 680 + (Math.random() * 200 - 100);
      playNoiseBurst({
        duration: 0.022 + lvl * 0.018,
        freqStart: freq,
        freqEnd: freq * 0.46,
        q: 2.3,
        peakGain: 0.018 + lvl * 0.044,
        attack: 0.002
      });
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      const tone = 420 + (1 - lvl) * 280 + Math.random() * 75;
      osc.frequency.setValueAtTime(tone, now);
      osc.frequency.exponentialRampToValueAtTime(tone * 0.42, now + 0.026);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.012 + lvl * 0.024, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    }

    function diceCrit() {
      // Harmônico sutil e nobre no 20 natural (dois sinos quentes em quinta)
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      [587.3, 880].forEach((f, i) => {
        const t = now + i * 0.065;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.026, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }

    function diceFumble() {
      // Batida seca e grave no 1 natural
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(86, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    function diceRoll() {
      // Fallback caso algum componente chame diceRoll() sem física por frame
      [0, 120, 250, 390].forEach((d, i) => {
        setTimeout(() => diceBounce(0.9 - i * 0.22), d);
      });
    }

    return {
      isEnabled() {
        return enabled;
      },
      setEnabled(next) {
        enabled = Boolean(next);
        if (!enabled) stopStrokeSound();
      },
      clip,
      pageTurn,
      dogearHover,
      dogearFlick,
      bookmarkHover,
      bookmarkClick,
      pencilTap,
      eraserThud,
      brassClick,
      coinFlip,
      diceBounce,
      diceCrit,
      diceFumble,
      diceRoll,
      setStrokeMotion,
      stopStrokeSound
    };
  }

  global.createPaperSfx = createPaperSfx;
})(typeof window !== 'undefined' ? window : globalThis);
