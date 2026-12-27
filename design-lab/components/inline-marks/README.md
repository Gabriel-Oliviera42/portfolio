# InlineMarks — Marcações Táteis & Campos Vivos

Catálogo paginado usando os **marca-páginas físicos** (`components/bookmarks/`) e construído com foco artesanal em realismo físico (60fps, 0% WebGL, zero assets estáticos repetidos, contraste WCAG AA/AAA e pauta de `2rem` preservada).

## Página 1 · Memória & Correção (`#01`–`#03`) — *Em revisão*

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 01 | **Palimpsesto (Apagado e Reescrito)** | `<span class="mark-erased" data-old="NV. 22\|NV. 23">NV. 24</span>` (`data-wear="light\|medium\|heavy"`) | `<Reescrito antes={["NV. 22", "NV. 23"]}>NV. 24</Reescrito>` |
| 02 | **Rabisco Fechado a Lápis 2B** | `<span class="mark-strike">monolito</span>` (somente lápis grafite 2B, cobrindo 100% da palavra) | `<Rabiscado>monolito</Rabiscado>` |
| 02b | **Rabisco 2B + Correção por Cima** | `<span class="mark-fix mark-fix--red" data-wrong="2 dias">3 semanas</span>` (`--bic`, `--pencil`) | `<Corrigido de="2 dias" cor="red">3 semanas</Corrigido>` |
| 03 | **Corretivo Líquido ("Errorex")** | `<span class="mark-whiteout" data-under="bug crítico">resolvido em prod</span>` (`--thick`, `--nanquim`, `--red`) | `<Errorex antes="bug crítico">resolvido em prod</Errorex>` |

### Motor físico em Canvas 2x DPR (renderizado 1x na montagem)
- **`#02` (Lápis 2B real):** usa `PerfectFreehand.getStroke` + o mesmo padrão procedural de dente de papel do `pencil-canvas.js`, medindo a caixa exata de pixels da palavra (incluindo `g, q, p, y, b, d, t`) para cobrir 100% do erro sem deixar frestas.
- **`#03` (Errorex moldado ao que está embaixo):** rasteriza o texto antigo (`data-under`), lê a silhueta real por coluna (sobe em letras altas, desce em pernas como `g`/`q`, afina levemente nos espaços) e pinta uma pincelada acrílica fosca plana **única por palavra** cobrindo a pauta.

### Próximas páginas nos marca-páginas (`Marc. 2`, `Marc. 3`, `Marc. 4`)
- **Marc. 2 · Ênfase:** Marca-texto gasto, sublinhado à mão, circulado e caixa rabiscada.
- **Marc. 3 · Ficha & Carimbos:** Carimbo de tinta gasta, quadradinho de check interativo e campo de lápis apagável.
- **Marc. 4 · Extras:** Fita crepe/etiqueta, nota de margem, trecho censurado e novas ideias.
