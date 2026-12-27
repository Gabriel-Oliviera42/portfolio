/* Subcomponentes reutilizáveis: WritingTools (Lápis Nº 2, Borracha rabiscada e Tirinhas Desfazer/Restaurar)
 *
 * Cada peça pode ser montada individualmente em qualquer container e migra 1:1 para React:
 * - window.createPencilProp({ mountEl, pencilApi, sfx, asset })
 * - window.createEraserProp({ mountEl, pencilApi, sfx, asset })
 * - window.createUndoSlips({ mountEl, pencilApi, sfx, onRestore })
 */
(function (global) {
  'use strict';

  const DEFAULT_PENCIL = '../components/desk-props/assets/pencil.webp';
  const DEFAULT_ERASER = '../components/desk-props/assets/eraser.webp';

  function createPencilProp(opts) {
    const {
      mountEl,
      pencilApi = null,
      sfx = null,
      asset = DEFAULT_PENCIL
    } = opts || {};

    if (!mountEl) return null;

    const slot = document.createElement('div');
    slot.className = 'pencil-slot';
    slot.setAttribute('data-pencil-slot', '');
    slot.innerHTML = `
      <button class="desk-prop prop-pencil" type="button" data-prop="pencil" aria-pressed="false" aria-label="Pegar ou guardar o lápis">
        <span class="prop-tip" aria-hidden="true">Lápis Nº 2 · clicar p/ riscar</span>
        <img src="${asset}" alt="" width="49" height="560" decoding="async">
      </button>
      <button class="prop-active-pill" type="button" data-pencil-pill aria-label="Guardar o lápis">Lápis em uso · guardar</button>
    `;

    mountEl.appendChild(slot);

    const btn = slot.querySelector('[data-prop="pencil"]');
    const tip = btn.querySelector('.prop-tip');
    const pill = slot.querySelector('[data-pencil-pill]');

    function toggle() {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'pencil' ? 'off' : 'pencil';
      pencilApi.setTool(next);
      if (sfx && typeof sfx.pencilTap === 'function') sfx.pencilTap();
    }

    function setActive(active) {
      const on = Boolean(active);
      btn.setAttribute('aria-pressed', String(on));
      pill.classList.toggle('is-shown', on);
      if (tip) tip.textContent = on ? 'Lápis ativo · Esc p/ devolver' : 'Lápis Nº 2 · clicar p/ riscar';
    }

    btn.addEventListener('click', toggle);
    pill.addEventListener('click', toggle);

    return {
      el: slot,
      button: btn,
      setActive,
      destroy() {
        btn.removeEventListener('click', toggle);
        pill.removeEventListener('click', toggle);
        slot.remove();
      }
    };
  }

  function createEraserProp(opts) {
    const {
      mountEl,
      pencilApi = null,
      sfx = null,
      asset = DEFAULT_ERASER
    } = opts || {};

    if (!mountEl) return null;

    const slot = document.createElement('div');
    slot.className = 'eraser-slot';
    slot.setAttribute('data-eraser-slot', '');
    slot.innerHTML = `
      <button class="desk-prop prop-eraser" type="button" data-prop="eraser" aria-pressed="false" aria-label="Pegar ou guardar a borracha">
        <span class="prop-tip" aria-hidden="true">Borracha · apaga só o lápis</span>
        <img src="${asset}" alt="" width="260" height="118" decoding="async">
      </button>
      <button class="prop-active-pill" type="button" data-eraser-pill aria-label="Guardar a borracha">Borracha ativa · guardar</button>
    `;

    mountEl.appendChild(slot);

    const btn = slot.querySelector('[data-prop="eraser"]');
    const tip = btn.querySelector('.prop-tip');
    const pill = slot.querySelector('[data-eraser-pill]');

    function toggle() {
      if (!pencilApi) return;
      const next = pencilApi.getTool() === 'eraser' ? 'off' : 'eraser';
      pencilApi.setTool(next);
      if (sfx && typeof sfx.eraserThud === 'function') sfx.eraserThud();
    }

    function setActive(active) {
      const on = Boolean(active);
      btn.setAttribute('aria-pressed', String(on));
      pill.classList.toggle('is-shown', on);
      if (tip) tip.textContent = on ? 'Borracha ativa · Esc p/ guardar' : 'Borracha · apaga só o lápis';
    }

    btn.addEventListener('click', toggle);
    pill.addEventListener('click', toggle);

    return {
      el: slot,
      button: btn,
      setActive,
      destroy() {
        btn.removeEventListener('click', toggle);
        pill.removeEventListener('click', toggle);
        slot.remove();
      }
    };
  }

  function createUndoSlips(opts) {
    const {
      mountEl,
      pencilApi = null,
      sfx = null,
      onRestore = null
    } = opts || {};

    if (!mountEl) return null;

    const wrap = document.createElement('div');
    wrap.className = 'prop-undo-wrap';
    wrap.setAttribute('data-prop-undo-wrap', '');
    wrap.innerHTML = `
      <button class="prop-paper-slip" type="button" data-prop="undo" disabled aria-label="Desfazer último traço">↩<span class="prop-paper-slip__txt"> Desfazer</span></button>
      <button class="prop-paper-slip prop-paper-slip--restore" type="button" data-prop="restore" aria-label="Restaurar folha e textos a lápis">↺<span class="prop-paper-slip__txt"> Restaurar</span></button>
    `;

    mountEl.appendChild(wrap);

    const btnUndo = wrap.querySelector('[data-prop="undo"]');
    const btnRestore = wrap.querySelector('[data-prop="restore"]');

    function handleUndo() {
      if (pencilApi) pencilApi.undo();
      if (sfx && typeof sfx.dogearHover === 'function') sfx.dogearHover();
    }

    function handleRestore() {
      if (typeof onRestore === 'function') onRestore();
      else if (pencilApi) pencilApi.clear();
      if (sfx && typeof sfx.pageTurn === 'function') sfx.pageTurn();
    }

    btnUndo.addEventListener('click', handleUndo);
    btnRestore.addEventListener('click', handleRestore);

    return {
      el: wrap,
      sync(canUndo) {
        const has = Boolean(canUndo);
        btnUndo.disabled = !has;
        wrap.classList.toggle('is-visible', has);
      },
      destroy() {
        btnUndo.removeEventListener('click', handleUndo);
        btnRestore.removeEventListener('click', handleRestore);
        wrap.remove();
      }
    };
  }

  global.createPencilProp = createPencilProp;
  global.createEraserProp = createEraserProp;
  global.createUndoSlips = createUndoSlips;
})(typeof window !== 'undefined' ? window : globalThis);
