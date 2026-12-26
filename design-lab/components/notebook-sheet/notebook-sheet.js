/* Micro-interação do componente NotebookSheet: orelha dobrada (.corner-dogear) */
(function (global) {
  'use strict';

  function initDogear({ sheetEl, dogearBtn, sfx }) {
    if (!sheetEl || !dogearBtn) return;

    dogearBtn.addEventListener('mouseenter', () => {
      sheetEl.classList.add('is-dogear-hover');
      if (sfx) sfx.dogearHover();
    });
    dogearBtn.addEventListener('mouseleave', () => sheetEl.classList.remove('is-dogear-hover'));
    dogearBtn.addEventListener('focus', () => sheetEl.classList.add('is-dogear-hover'));
    dogearBtn.addEventListener('blur', () => sheetEl.classList.remove('is-dogear-hover'));
    dogearBtn.addEventListener('click', () => {
      dogearBtn.classList.remove('is-flick');
      void dogearBtn.offsetWidth;
      dogearBtn.classList.add('is-flick');
      if (sfx) sfx.dogearFlick();
    });
  }

  global.initDogear = initDogear;
})(typeof window !== 'undefined' ? window : globalThis);
