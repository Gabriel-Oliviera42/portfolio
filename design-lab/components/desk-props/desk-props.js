/* Orquestrador modular: DeskProps (compõe os 4 objetos físicos sobre a folha)
 *
 * Compõe os subcomponentes independentes:
 * - createSoundCoin  (sound-coin.js)     -> Moeda D&D dupla-face de som
 * - createPencilProp (writing-tools.js)  -> Lápis escolar Nº 2 · HB
 * - createEraserProp (writing-tools.js)  -> Borracha branca nua rabiscada
 * - createUndoSlips  (writing-tools.js)  -> Tirinhas rasgadas Desfazer / Restaurar
 * - createDiceD20    (dice-d20.js)       -> Dado d20 com física 2.5D de quiques
 *
 * Cada peça também pode ser usada sozinha em qualquer outra página ou migrada
 * diretamente como ilha React isolada (<SoundCoin />, <DiceD20 />, <WritingTools />).
 */
(function (global) {
  'use strict';

  function initDeskProps(opts) {
    const {
      containerEl,
      pencilApi = null,
      sfx = null,
      assets = {},
      onRestore = null,
      onRoll = null,
      onSoundChange = null,
      getD20Bounds = undefined
    } = opts || {};

    if (!containerEl) return null;
    containerEl.innerHTML = '';

    const soundCoin = typeof global.createSoundCoin === 'function'
      ? global.createSoundCoin({
          mountEl: containerEl,
          sfx,
          assetOn: assets.coinOn,
          assetOff: assets.coinOff,
          onChange: onSoundChange
        })
      : null;

    const eraser = typeof global.createEraserProp === 'function'
      ? global.createEraserProp({
          mountEl: containerEl,
          pencilApi,
          sfx,
          asset: assets.eraser
        })
      : null;

    const undoSlips = typeof global.createUndoSlips === 'function'
      ? global.createUndoSlips({
          mountEl: containerEl,
          pencilApi,
          sfx,
          onRestore
        })
      : null;

    const pencil = typeof global.createPencilProp === 'function'
      ? global.createPencilProp({
          mountEl: containerEl,
          pencilApi,
          sfx,
          asset: assets.pencil
        })
      : null;

    const d20 = typeof global.createDiceD20 === 'function'
      ? global.createDiceD20({
          mountEl: containerEl,
          sfx,
          asset: assets.d20,
          getRollBounds: getD20Bounds,
          onRoll
        })
      : null;

    function syncToolState({ tool, canUndo }) {
      const pOn = tool === 'pencil';
      const eOn = tool === 'eraser';
      if (pencil) pencil.setActive(pOn);
      if (eraser) eraser.setActive(eOn);
      if (undoSlips) undoSlips.sync(canUndo);
      containerEl.dataset.activeTool = tool || 'off';
    }

    return {
      soundCoin,
      pencil,
      eraser,
      undoSlips,
      d20,
      syncToolState,
      destroy() {
        if (soundCoin) soundCoin.destroy();
        if (pencil) pencil.destroy();
        if (eraser) eraser.destroy();
        if (undoSlips) undoSlips.destroy();
        if (d20) d20.destroy();
      }
    };
  }

  global.initDeskProps = initDeskProps;
})(typeof window !== 'undefined' ? window : globalThis);
