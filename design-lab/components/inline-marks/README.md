# InlineMarks — Marcações Táteis & Campos Vivos

Catálogo paginado usando os **marca-páginas físicos** (`components/bookmarks/`) e construído com foco artesanal em realismo físico (60fps, 0% WebGL, contraste WCAG AA/AAA e pauta de `2rem` preservada).

## Página 1 · Memória & Correção (`#01`–`#03`) — *Em revisão*

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 01 | **Palimpsesto (Apagado e Reescrito)** | `<span class="mark-erased" data-old="NV. 22\|NV. 23">NV. 24</span>` (`data-wear="light\|medium\|heavy"`) | `<Reescrito antes={["NV. 22", "NV. 23"]}>NV. 24</Reescrito>` |
| 02 | **Rabisco Diagonal Fechado** | `<span class="mark-strike mark-strike--pencil">monolito</span>` (`--red`, `--bic`, `--nanquim`, `--light`) | `<Rabiscado cor="pencil">monolito</Rabiscado>` |
| 02b | **Rabisco + Correção por Cima** | `<span class="mark-fix mark-fix--red" data-wrong="2 dias">3 semanas</span>` (`--bic`, `--pencil`, `--inline`) | `<Corrigido de="2 dias">3 semanas</Corrigido>` |
| 03 | **Corretivo Líquido ("Errorex")** | `<span class="mark-whiteout" data-under="bug crítico">resolvido em prod</span>` (`--thick`, `--nanquim`, `--red`) | `<Errorex antes="bug crítico">resolvido em prod</Errorex>` |

### Assets fotorrealistas (`assets/`, ~27.6 KB total)
- `whiteout-short.webp`, `whiteout-med.webp`, `whiteout-thick.webp`, `whiteout-long.webp` — recortes reais de pinceladas secas de corretivo líquido (embutidos automaticamente pelo `bundle.py`).
- Camadas físicas de `#03`: palavra antiga real (`z-index: 1`) → recorte fotorrealista de Errorex cobrindo a palavra antiga e a pauta (`z-index: 2`) → palavra nova a caneta por cima (`z-index: 3`).

### Próximas páginas nos marca-páginas (`Marc. 2`, `Marc. 3`, `Marc. 4`)
- **Marc. 2 · Ênfase:** Marca-texto gasto, sublinhado à mão, circulado e caixa rabiscada.
- **Marc. 3 · Ficha & Carimbos:** Carimbo de tinta gasta, quadradinho de check interativo e campo de lápis apagável.
- **Marc. 4 · Extras:** Fita crepe/etiqueta, nota de margem, trecho censurado e novas ideias.
