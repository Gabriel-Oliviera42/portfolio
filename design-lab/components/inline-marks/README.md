# InlineMarks — Marcações Táteis & Campos Vivos

Catálogo paginado e construído com foco artesanal em realismo físico (60fps, 0% WebGL, contraste WCAG AA/AAA e pauta de `2rem` preservada).

## Página 1 · Memória & Correção (`#01`–`#03`) — *Em revisão*

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 01 | **Palimpsesto (Apagado e Reescrito)** | `<span class="mark-erased" data-old="NV. 22\|NV. 23">NV. 24</span>` (`data-wear="light\|medium\|heavy"`) | `<Reescrito antes={["NV. 22", "NV. 23"]}>NV. 24</Reescrito>` |
| 02 | **Rasurado à Mão** | `<span class="mark-strike mark-strike--pencil">monolito</span>` (`--double`, `--scribble`, `--red`, `--bic`) | `<Rasurado tipo="double" cor="red">monolito</Rasurado>` |
| 02b | **Rasura + Correção (`^`)** | `<span class="mark-fix mark-fix--red" data-wrong="2 dias">3 semanas</span>` (`--above`, `--bic`, `--pencil`) | `<Corrigido de="2 dias" acima>3 semanas</Corrigido>` |
| 03 | **Corretivo Líquido ("Errorex")** | `<span class="mark-whiteout" data-under="bug crítico">resolvido</span>` (`--thick`, `--nanquim`, `--red`) | `<Errorex antes="bug crítico">resolvido</Errorex>` |

### Próximas páginas planejadas (somente após aprovação da Página 1)
- **Página 2 · Ênfase:** Marca-texto gasto, sublinhado à mão (simples/duplo/ondulado), circulado à mão e caixa rabiscada.
- **Página 3 · Ficha & Carimbos:** Carimbo de tinta gasta, quadradinho de check interativo e campo de lápis apagável.
- **Página 4 · Extras:** Fita crepe/etiqueta, nota de margem, trecho censurado e novas ideias.

---

## Como adicionar novas marcações

1. Adicione as classes visuais em `inline-marks.css` dentro de `@layer components`.
2. Se precisar de SVG orgânico (via `perfect-freehand` ou filtros em `foundations/svg-defs.js`), registre sem alterar o núcleo:

```js
window.registerInlineMark('.mark-minha-nova', (el, { seed, sfx }) => {
  // Hidratação idempotente com semente determinística
});
```

3. Chame `window.initInlineMarks(sheetEl, { sfx })` uma única vez ao montar a folha.
