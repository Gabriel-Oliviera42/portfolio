/* Componente: Micro-imperfeições humanas determinísticas para escrita à mão no papel
 *
 * Aplica variações sutis POR PALAVRA (preservando kerning, seleção de texto, Ctrl+F e leitores de tela):
 * - Leve desvio de linha base (--hw-y, calibrado para permanecer assentado na pauta de 32px)
 * - Micro-inclinação orgânica (--hw-r)
 * - Variação de pressão da mão (--hw-o e peso/bounce da fonte variável)
 */
(function (global) {
  'use strict';

  function hashWord(str, idx) {
    let h = 2166136261 ^ (idx * 16777619);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  function initHandwriting(rootEl) {
    const scope = rootEl || document;

    scope.querySelectorAll('[data-hand]').forEach((el, blockIdx) => {
      if (el.dataset.handDone === '1') return;
      el.dataset.handDone = '1';

      const isPencil = el.hasAttribute('data-erasable') || el.classList.contains('ink-pencil');
      const isTitle = el.matches('h1, h2, h3, .sheet-h1, .sheet-h2');
      let wordIdx = 0;

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (!n.textContent || !n.textContent.trim()) continue;
        const parent = n.parentElement;
        if (parent && parent.closest('[aria-hidden="true"], [data-no-hand], .mark-stamp')) continue;
        textNodes.push(n);
      }

      textNodes.forEach(node => {
        const parts = node.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();

        parts.forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }

          const seed = blockIdx * 97 + wordIdx++;
          const r1 = hashWord(part + 'y', seed);
          const r2 = hashWord(part + 'r', seed + 13);
          const r3 = hashWord(part + 'p', seed + 29);

          // Micro-desvio contido para manter o texto assentado na pauta de 32px
          const yAmp = isPencil ? 0.95 : isTitle ? 0.85 : 0.65;
          const rAmp = isPencil ? 1.15 : isTitle ? 0.75 : 0.65;

          const dy = ((r1 * 2 - 1) * yAmp).toFixed(2);
          const rot = ((r2 * 2 - 1) * rAmp).toFixed(2);
          const op = (isPencil ? 0.82 + r3 * 0.16 : 0.89 + r3 * 0.11).toFixed(2);
          const wght = Math.round((isTitle ? 650 : 420) + (r3 * 2 - 1) * (isTitle ? 50 : 38));
          const bnce = Math.round(14 + r1 * 42);

          const span = document.createElement('span');
          span.className = 'hw-word';
          span.textContent = part;
          span.style.setProperty('--hw-y', dy + 'px');
          span.style.setProperty('--hw-r', rot + 'deg');
          span.style.setProperty('--hw-o', op);
          span.style.setProperty('--hw-w', String(wght));
          span.style.setProperty('--hw-b', String(bnce));

          frag.appendChild(span);
        });

        node.replaceWith(frag);
      });
    });
  }

  global.initHandwriting = initHandwriting;
})(typeof window !== 'undefined' ? window : globalThis);
