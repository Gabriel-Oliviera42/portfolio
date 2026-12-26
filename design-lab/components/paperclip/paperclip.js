/* Micro-interação do componente Paperclip: balanço metálico ao clicar */
(function (global) {
  'use strict';

  function initPaperclip({ stackEl, clipBtn, sfx }) {
    if (!stackEl || !clipBtn) return;

    clipBtn.addEventListener('click', () => {
      stackEl.classList.remove('is-clip-wiggle');
      void stackEl.offsetWidth;
      stackEl.classList.add('is-clip-wiggle');
      if (sfx) sfx.clip();
    });
  }

  global.initPaperclip = initPaperclip;
})(typeof window !== 'undefined' ? window : globalThis);
