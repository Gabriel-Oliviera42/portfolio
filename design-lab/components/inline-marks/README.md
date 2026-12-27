# InlineMarks — Guia Rápido das 13 Marcações Táteis & Campos Vivos

Tudo escrito com um único `<span>` ou `<mark>`, sem quebrar a pauta de `2rem` e com contraste WCAG AA/AAA garantido.

## Referência rápida (copiar e usar)

| # | Marcação | Uso no HTML | Futuro componente MDX |
| --- | --- | --- | --- |
| 1 | **Palimpsesto (Apagado e Reescrito)** | `<span class="mark-erased" data-old="NV. 21\|NV. 22\|NV. 23">NV. 24</span>` | `<Reescrito antes={["NV. 21", "NV. 22", "NV. 23"]}>NV. 24</Reescrito>` |
| 2 | **Rasurado à Mão** | `<span class="mark-strike mark-strike--red">monolito</span>` (`--double`, `--bic`, `--pencil`) | `<Rasurado cor="red">monolito</Rasurado>` |
| 2b | **Rasura + Correção (`^`)** | `<span class="mark-fix" data-wrong="2 dias">3 semanas</span>` (`--bic`, `--pencil`) | `<Corrigido de="2 dias">3 semanas</Corrigido>` |
| 3 | **Corretivo Líquido ("Errorex")** | `<span class="mark-whiteout" data-under="bug antigo">Resolvido</span>` | `<Errorex antes="bug antigo">Resolvido</Errorex>` |
| 4 | **Fita Crepe / Etiqueta** | `<span class="mark-tape-label">v2.0 · Reescrito</span>` (`--kraft`) | `<EtiquetaFita>v2.0</EtiquetaFita>` |
| 5 | **Marca-Texto Gasto** | `<mark class="mark-hl">48% mais rápido</mark>` (`--verde`, `--rosa`) | `<MarcaTexto cor="verde">48% mais rápido</MarcaTexto>` |
| 6 | **Sublinhado à Mão** | `<span class="mark-underline mark-underline--double mark-underline--red">...</span>` (`--wavy`) | `<Sublinhado tipo="double" cor="red">...</Sublinhado>` |
| 7 | **Circulado à Mão** | `<span class="mark-circle mark-circle--red">+4</span>` (`--bic`, `--pencil`) | `<Circulado cor="red">+4</Circulado>` |
| 8 | **Caixa Rabiscada à Mão** | `<span class="mark-box">Foco atual</span>` (`--red`, `--bic`) | `<CaixaMao>Foco atual</CaixaMao>` |
| 9 | **Carimbo de Tinta Gasta** | `<span class="mark-stamp mark-stamp--ok">Em Produção</span>` (`--alert`, `--ink`, `--sepia`) | `<Carimbo tipo="ok">Em Produção</Carimbo>` |
| 10 | **Quadradinho de Check** | `<span class="mark-check is-done" data-interactive>TypeScript</span>` (`is-cross`) | `<Check marcado>TypeScript</Check>` |
| 11 | **Campo de Lápis Apagável** | `<span class="mark-slot" data-erasable>NV. 24</span>` | `<CampoLapis>NV. 24</CampoLapis>` |
| 12 | **Nota de Margem** | `<span class="mark-margin-note mark-margin-note--arrow">obs: refatorei 2x!</span>` | `<NotaMargem seta>obs: refatorei 2x!</NotaMargem>` |
| 13 | **Trecho Censurado / Segredo** | `<span class="mark-redacted">projeto secreto</span>` | `<Segredo>projeto secreto</Segredo>` |

---

## Como adicionar novas marcações (#14, #15...)

1. Adicione as classes visuais em `inline-marks.css` dentro de `@layer components`.
2. Se a marcação precisar de SVG orgânico, camadas dinâmicas ou interatividade, registre-a sem tocar no núcleo:

```js
window.registerInlineMark('.mark-minha-nova', (el, { seed, sfx }) => {
  // Hidratação idempotente com semente determinística
});
```

3. Chame `window.initInlineMarks(sheetEl, { sfx })` uma única vez ao montar a folha.
