# InlineMarks — Catálogo Completo de Marcações Táteis & Campos Vivos (`#01`–`#13`)

Catálogo paginado usando os **marca-páginas físicos** (`components/bookmarks/`) e organizado em **4 módulos independentes** (um par `.css/.js` por aba, plugados no núcleo `window.InlineMarksCore` / `window.registerInlineMark`).

- **100% Canvas `2x` DPR + CSS `@layer components`** — 0% WebGL/3D, 60fps, zero sprites estáticos repetidos, contraste WCAG 2.2 AA/AAA e pauta de `2rem` intacta.
- **Lazy tab measurement:** abas ocultas (`display: none`) pulam renderizações com largura zero e se desenham sob demanda quando `window.refreshInlineMarks(sheet)` dispara na troca de marca-página.

## Arquitetura modular dos arquivos

```text
components/inline-marks/
├── inline-marks.css / .js      # Núcleo (InlineMarksCore + registry) + Marc. 1 (#01, #02, #03)
├── marks-emphasis.css / .js    # Marc. 2 · Ênfase (#04, #05, #06, #07)
├── marks-sheet.css / .js       # Marc. 3 · Ficha & Carimbos (#08, #09, #10)
├── marks-extras.css / .js      # Marc. 4 · Extras (#11, #12, #13)
└── README.md                   # Este guia
```

---

## Marc. 1 · Memória & Correção (`inline-marks.{css,js}`)

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 01 | **Palimpsesto (Apagado e Reescrito)** | `<span class="mark-erased" data-old="NV. 22\|NV. 23">NV. 24</span>` | `<Reescrito antes={["NV. 22", "NV. 23"]}>NV. 24</Reescrito>` |
| 02 | **Rabisco Fechado a Lápis 2B** | `<span class="mark-strike">monolito</span>` (somente lápis 2B cobrindo 100%) | `<Rabiscado>monolito</Rabiscado>` |
| 02b | **Rabisco 2B + Correção por Cima** | `<span class="mark-fix mark-fix--red" data-wrong="2 dias">3 semanas</span>` (`--bic`, `--pencil`) | `<Corrigido de="2 dias" cor="red">3 semanas</Corrigido>` |
| 03 | **Corretivo Líquido ("Errorex")** | `<span class="mark-whiteout" data-under="bug crítico">resolvido em prod</span>` (`--thick`, `--nanquim`, `--red`) | `<Errorex antes="bug crítico">resolvido em prod</Errorex>` |

## Marc. 2 · Ênfase (`marks-emphasis.{css,js}`)

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 04 | **Marca-Texto Gasto (chanfrado)** | `<mark class="mark-hl mark-hl--verde">WCAG AA/AAA</mark>` (`--rosa`, `--azul`, `--double`) | `<Destaque cor="verde">WCAG AA/AAA</Destaque>` |
| 05 | **Sublinhado à Mão** | `<span class="mark-underline mark-underline--double mark-underline--red">prioridade 0</span>` (`--wavy`, `--pencil`, `--bic`) | `<Sublinhado tipo="double" cor="red">prioridade 0</Sublinhado>` |
| 06 | **Circulado à Mão (espiral)** | `<span class="mark-circle mark-circle--red">+4</span>` (`--double`, `--pencil`, `--bic`) | `<Circulado cor="red">+4</Circulado>` |
| 07 | **Caixa Rabiscada (quinas cruzadas)** | `<span class="mark-box mark-box--sketch mark-box--red">Em produção</span>` (`--pencil`, `--bic`) | `<Caixa tipo="sketch" cor="red">Em produção</Caixa>` |

## Marc. 3 · Ficha & Carimbos (`marks-sheet.{css,js}`)

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 08 | **Carimbo de Tinta Gasta** | `<span class="mark-stamp mark-stamp--ok">Em Produção</span>` (`--alert`, `--bic`, `--sepia`, `--round`) | `<Carimbo tipo="ok">Em Produção</Carimbo>` |
| 09 | **Quadradinho de Check Interativo** | `<span class="mark-check is-done" data-interactive>TypeScript</span>` (`is-filled`, `is-cross`, `--hand`, `--red`, `--bic`, `data-cycle="tri"`) | `<Check feito interativo>TypeScript</Check>` |
| 10 | **Campo de Lápis Apagável / Editável** | `<span class="mark-slot mark-slot--box mark-slot--worn" data-erasable data-ghost="23">24</span>` (arrastar apaga pixel-a-pixel · duplo-clique reescreve) | `<CampoLapis caixa gasto>24</CampoLapis>` |

## Marc. 4 · Extras (`marks-extras.{css,js}`)

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 11 | **Fita Crepe / Etiqueta Rasgada** | `<span class="mark-tape-label mark-tape-label--kraft">Papel pardo</span>` (`--washi`, `--red`) | `<EtiquetaFita tipo="kraft">Papel pardo</EtiquetaFita>` |
| 12 | **Nota de Margem + Seta à Mão** | `<span class="mark-note mark-note--red" data-note="sem WebGL!">60fps</span>` ou bloco `.mark-margin-wrap` + `.mark-margin-anchor[data-note-id]` + `.mark-margin-note[data-for]` | `<NotaSeta nota="sem WebGL!" cor="red">60fps</NotaSeta>` |
| 13 | **Trecho Censurado / Segredo Revelável** | `<span class="mark-redacted" data-interactive>Projeto secreto</span>` (`--pencil`, `--ink`) | `<Censurado>Projeto secreto</Censurado>` |
